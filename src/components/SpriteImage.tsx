import React, { useEffect, useState } from 'react';

const processedSpriteCache = new Map<string, string>();
const inFlightCutoutCache = new Map<string, Promise<string>>();
const MAX_CUTOUT_DIM = 560;

function rgbDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
}

/**
 * 4-stage precision solid-background cutout:
 * 1. Samples perimeter edges to identify exact background RGB (light vs dark).
 * 2. Performs 8-connected perimeter BFS flood-fill + safe enclosed-pocket detection.
 * 3. Decontaminates & defringes 1-2px anti-aliased boundary pixels to eliminate white/dark halos.
 * 4. Removes stray isolated 1-2px background dust speckles.
 */
async function stripSolidBackground(src: string): Promise<string> {
  const cached = processedSpriteCache.get(src);
  if (cached) return cached;

  const pending = inFlightCutoutCache.get(src);
  if (pending) return pending;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;
        if (!nw || !nh) {
          resolve(src);
          return;
        }
        const scale = Math.min(1, MAX_CUTOUT_DIM / Math.max(nw, nh));
        const w = Math.max(1, Math.round(nw * scale));
        const h = Math.max(1, Math.round(nh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Check if image already has real transparency on border corners
        const cornerIndices = [
          0,
          (w - 1) * 4,
          (h - 1) * w * 4,
          ((h - 1) * w + (w - 1)) * 4,
        ];
        if (cornerIndices.some((idx) => data[idx + 3] < 200)) {
          processedSpriteCache.set(src, src);
          resolve(src);
          return;
        }

        // Stage 1: Sample perimeter (top, left, right edges + corners) for robust bgRGB
        const sampleR: number[] = [];
        const sampleG: number[] = [];
        const sampleB: number[] = [];
        const sampleStep = Math.max(1, Math.floor(Math.min(w, h) / 24));
        for (let x = 0; x < w; x += sampleStep) {
          const i = x * 4;
          sampleR.push(data[i]);
          sampleG.push(data[i + 1]);
          sampleB.push(data[i + 2]);
        }
        for (let y = 0; y < h * 0.75; y += sampleStep) {
          const l = y * w * 4;
          const r = (y * w + (w - 1)) * 4;
          sampleR.push(data[l], data[r]);
          sampleG.push(data[l + 1], data[r + 1]);
          sampleB.push(data[l + 2], data[r + 2]);
        }
        sampleR.sort((a, b) => a - b);
        sampleG.sort((a, b) => a - b);
        sampleB.sort((a, b) => a - b);
        const mid = Math.floor(sampleR.length / 2);
        const bgR = sampleR[mid];
        const bgG = sampleG[mid];
        const bgB = sampleB[mid];

        // Verify background uniformity across at least 3 of 4 corners
        const matchingCorners = cornerIndices.filter(
          (idx) => rgbDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB) < 70
        ).length;
        if (matchingCorners < 3) {
          processedSpriteCache.set(src, src);
          resolve(src);
          return;
        }

        const bgLum = (bgR + bgG + bgB) / 3;
        const bgSat = Math.max(bgR, bgG, bgB) - Math.min(bgR, bgG, bgB);
        const isLightBg = bgLum > 145;
        const isPureWhiteBg = bgLum >= 235;
        const isMidGrayBg = isLightBg && bgLum < 235;
        const isPureBlackBg = bgLum < 16;
        const isNeutralBg = bgSat < 26;

        // Stage 2: 8-connected perimeter BFS flood fill
        const total = w * h;
        const bgMask = new Uint8Array(total);
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const seedTol = isLightBg ? 68 : 48;
        const fillTol = isLightBg ? (isNeutralBg ? 78 : 58) : isPureBlackBg ? 36 : 54;

        const trySeed = (x: number, y: number) => {
          const p = y * w + x;
          if (bgMask[p]) return;
          const idx = p * 4;
          const d = rgbDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
          if (d <= seedTol) {
            bgMask[p] = 1;
            queue[tail++] = p;
          }
        };

        for (let x = 0; x < w; x++) {
          trySeed(x, 0);
          trySeed(x, h - 1);
        }
        for (let y = 0; y < h; y++) {
          trySeed(0, y);
          trySeed(w - 1, y);
        }

        const dx8 = [-1, 0, 1, -1, 1, -1, 0, 1];
        const dy8 = [-1, -1, -1, 0, 0, 1, 1, 1];

        while (head < tail) {
          const p = queue[head++];
          const x = p % w;
          const y = (p - x) / w;
          for (let k = 0; k < 8; k++) {
            const nx = x + dx8[k];
            const ny = y + dy8[k];
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const np = ny * w + nx;
            if (bgMask[np]) continue;
            const nIdx = np * 4;
            const r = data[nIdx];
            const g = data[nIdx + 1];
            const b = data[nIdx + 2];
            const d = rgbDist(r, g, b, bgR, bgG, bgB);
            const sat = Math.max(r, g, b) - Math.min(r, g, b);
            // Guard against leaking into colored interiors
            if (d <= fillTol && (!isNeutralBg || sat < 34)) {
              bgMask[np] = 1;
              queue[tail++] = np;
            }
          }
        }

        // Stage 2b: Detect trapped enclosed background pockets across all 4 background classes
        if (isNeutralBg) {
          const visitedPocket = new Uint8Array(total);
          const pocketQueue = new Int32Array(total);
          const pocketTol = isPureBlackBg ? 22 : isMidGrayBg ? 30 : 28;

          for (let p = 0; p < total; p++) {
            if (bgMask[p] || visitedPocket[p]) continue;
            const idx = p * 4;
            const d0 = rgbDist(data[idx], data[idx + 1], data[idx + 2], bgR, bgG, bgB);
            if (d0 > pocketTol - 4) continue;

            let qh = 0;
            let qt = 0;
            pocketQueue[qt++] = p;
            visitedPocket[p] = 1;
            let minX = w;
            let maxX = 0;
            let minY = h;
            let maxY = 0;
            let sumDist = 0;
            let maxChan = 0;

            while (qh < qt) {
              const cp = pocketQueue[qh++];
              const cx = cp % w;
              const cy = (cp - cx) / w;
              const cIdx = cp * 4;
              const cr = data[cIdx];
              const cg = data[cIdx + 1];
              const cb = data[cIdx + 2];
              sumDist += rgbDist(cr, cg, cb, bgR, bgG, bgB);
              if (cr > maxChan) maxChan = cr;
              if (cg > maxChan) maxChan = cg;
              if (cb > maxChan) maxChan = cb;

              if (cx < minX) minX = cx;
              if (cx > maxX) maxX = cx;
              if (cy < minY) minY = cy;
              if (cy > maxY) maxY = cy;

              for (let k = 0; k < 4; k++) {
                const ox = k === 0 ? cx - 1 : k === 1 ? cx + 1 : cx;
                const oy = k === 2 ? cy - 1 : k === 3 ? cy + 1 : cy;
                if (ox < 0 || ox >= w || oy < 0 || oy >= h) continue;
                const np = oy * w + ox;
                if (bgMask[np] || visitedPocket[np]) continue;
                const nIdx = np * 4;
                const nd = rgbDist(data[nIdx], data[nIdx + 1], data[nIdx + 2], bgR, bgG, bgB);
                const nSat =
                  Math.max(data[nIdx], data[nIdx + 1], data[nIdx + 2]) -
                  Math.min(data[nIdx], data[nIdx + 1], data[nIdx + 2]);
                if (nd <= pocketTol && nSat <= 22) {
                  visitedPocket[np] = 1;
                  pocketQueue[qt++] = np;
                }
              }
            }

            if (qt >= 14 && qt < total * 0.14) {
              const meanDist = sumDist / qt;
              const aspectSpan = (maxX - minX + 1) * (maxY - minY + 1);
              if (aspectSpan <= 16) continue;

              let highContrastHits = 0;
              let boundaryCount = 0;
              for (let i = 0; i < qt; i++) {
                const cp = pocketQueue[i];
                const cx = cp % w;
                const cy = (cp - cx) / w;
                const neighbors = [
                  cx > 0 ? cp - 1 : -1,
                  cx < w - 1 ? cp + 1 : -1,
                  cy > 0 ? cp - w : -1,
                  cy < h - 1 ? cp + w : -1,
                ];
                for (const np of neighbors) {
                  if (np < 0 || visitedPocket[np] || bgMask[np]) continue;
                  boundaryCount++;
                  const bIdx = np * 4;
                  const bLum = (data[bIdx] + data[bIdx + 1] + data[bIdx + 2]) / 3;
                  if (isLightBg ? bLum < bgLum - 52 : bLum > bgLum + 22) {
                    highContrastHits++;
                  }
                }
              }

              const crRatio = boundaryCount > 0 ? highContrastHits / boundaryCount : 0;
              let removePocket = false;

              if (isPureBlackBg) {
                // Chibi sprites: pure black pockets between hair/neck/limbs are <14 dist; dark hair/clothes are >=24 lum
                removePocket = meanDist <= 14 && maxChan <= 20;
              } else if (isMidGrayBg) {
                // Mid-gray bg (e.g. lone-warrior): #CCC pockets don't collide with white sclera or dark hoodie
                removePocket = meanDist <= 18;
              } else if (isPureWhiteBg) {
                // White bg: protect shaded chest shirts (low contrastRatio ~0.12-0.17) while clearing ankle/arm/leg gaps
                removePocket =
                  meanDist <= 12 &&
                  (crRatio >= 0.34 ||
                    (minY > h * 0.6 && crRatio >= 0.21) ||
                    (maxY < h * 0.42 && crRatio >= 0.3));
              } else {
                // Dark slate bg: clear halo interiors and leg gaps (meanDist < 8) while keeping dark metallic panels intact
                removePocket = meanDist <= 8.2 && crRatio >= 0.16;
              }

              if (removePocket) {
                for (let i = 0; i < qt; i++) {
                  bgMask[pocketQueue[i]] = 1;
                }
              }
            }
          }
        }

        // Apply bgMask to alpha
        for (let p = 0; p < total; p++) {
          if (bgMask[p]) {
            data[p * 4 + 3] = 0;
          }
        }

        // Stage 3: 2-pass anti-aliased edge alpha-matting & RGB decontamination
        for (let pass = 0; pass < 2; pass++) {
          const toFade: number[] = [];
          for (let y = 1; y < h - 1; y++) {
            for (let x = 1; x < w - 1; x++) {
              const p = y * w + x;
              const idx = p * 4;
              if (data[idx + 3] === 0) continue;

              let adjTransparent = false;
              let hasDarkNeighbor = false;
              for (let k = 0; k < 8; k++) {
                const np = (y + dy8[k]) * w + (x + dx8[k]);
                const nIdx = np * 4;
                if (data[nIdx + 3] === 0) {
                  adjTransparent = true;
                } else {
                  const nLum = (data[nIdx] + data[nIdx + 1] + data[nIdx + 2]) / 3;
                  if (nLum < 90) hasDarkNeighbor = true;
                }
              }
              if (!adjTransparent) continue;

              const r = data[idx];
              const g = data[idx + 1];
              const b = data[idx + 2];
              const d = rgbDist(r, g, b, bgR, bgG, bgB);
              const lum = (r + g + b) / 3;
              const sat = Math.max(r, g, b) - Math.min(r, g, b);

              if (isLightBg) {
                if (pass === 0) {
                  if (d < 85 && sat < 36 && lum > bgLum - 48) {
                    toFade.push(p);
                  } else if (sat < 42 && lum > 68) {
                    // Exact matte estimation against light bg
                    const af = Math.max(0, Math.min(1, (bgLum - lum) / Math.max(20, bgLum - 45)));
                    if (af < 0.16) {
                      toFade.push(p);
                    } else {
                      data[idx + 3] = Math.round(data[idx + 3] * af);
                      data[idx] = Math.max(0, Math.min(255, Math.round((r - (1 - af) * bgR) / af)));
                      data[idx + 1] = Math.max(
                        0,
                        Math.min(255, Math.round((g - (1 - af) * bgG) / af))
                      );
                      data[idx + 2] = Math.max(
                        0,
                        Math.min(255, Math.round((b - (1 - af) * bgB) / af))
                      );
                    }
                  } else if (sat >= 42 && (lum > bgLum - 42 || (isMidGrayBg && Math.min(r, g, b) > 120))) {
                    const minRatio = Math.min(
                      r / Math.max(1, bgR),
                      g / Math.max(1, bgG),
                      b / Math.max(1, bgB)
                    );
                    const af = Math.max(0.28, Math.min(1, 1 - minRatio * 0.72));
                    data[idx + 3] = Math.round(data[idx + 3] * af);
                    data[idx] = Math.max(0, Math.min(255, Math.round((r - (1 - af) * bgR) / af)));
                    data[idx + 1] = Math.max(
                      0,
                      Math.min(255, Math.round((g - (1 - af) * bgG) / af))
                    );
                    data[idx + 2] = Math.max(
                      0,
                      Math.min(255, Math.round((b - (1 - af) * bgB) / af))
                    );
                  }
                } else {
                  // Pass 2: strip lingering 2nd-pixel gray JPEG ringing outside dark outlines
                  if (sat < 30 && lum > 96 && lum < bgLum - 8 && (hasDarkNeighbor || lum > bgLum - 65)) {
                    const af = Math.max(0, Math.min(1, (bgLum - lum) / Math.max(20, bgLum - 65)));
                    if (af < 0.15) {
                      toFade.push(p);
                    } else {
                      data[idx + 3] = Math.round(data[idx + 3] * af);
                      data[idx] = Math.max(0, Math.min(255, Math.round((r - (1 - af) * bgR) / af)));
                      data[idx + 1] = Math.max(
                        0,
                        Math.min(255, Math.round((g - (1 - af) * bgG) / af))
                      );
                      data[idx + 2] = Math.max(
                        0,
                        Math.min(255, Math.round((b - (1 - af) * bgB) / af))
                      );
                    }
                  }
                }
              } else if (isPureBlackBg) {
                if (pass === 0 && lum < 26 && sat < 18) {
                  const af = Math.max(0, Math.min(1, (lum - bgLum) / 24));
                  if (af < 0.15) {
                    toFade.push(p);
                  } else {
                    data[idx + 3] = Math.round(data[idx + 3] * af);
                  }
                }
              } else {
                // Dark slate background defringing
                if (d < 78 && sat < 32 && lum < bgLum + 38) {
                  toFade.push(p);
                } else if (pass === 0 && d < 118 && sat < 36 && lum < bgLum + 55) {
                  const af = Math.max(0.25, Math.min(1, (d - 42) / 76));
                  data[idx + 3] = Math.round(data[idx + 3] * af);
                }
              }
            }
          }
          for (const p of toFade) {
            data[p * 4 + 3] = 0;
          }
        }

        // Stage 4: Remove isolated 1-2px dust speckles
        const clearDust: number[] = [];
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const p = y * w + x;
            if (data[p * 4 + 3] === 0) continue;
            let solidNeighbors = 0;
            for (let k = 0; k < 8; k++) {
              const np = (y + dy8[k]) * w + (x + dx8[k]);
              if (data[np * 4 + 3] > 20) solidNeighbors++;
            }
            if (solidNeighbors <= 2) {
              clearDust.push(p);
            }
          }
        }
        for (const p of clearDust) {
          data[p * 4 + 3] = 0;
        }

        ctx.putImageData(imageData, 0, 0);
        const finishWithUrl = (outUrl: string) => {
          processedSpriteCache.set(src, outUrl);
          resolve(outUrl);
        };
        if (typeof canvas.toBlob === 'function') {
          canvas.toBlob((blob) => {
            if (blob) {
              finishWithUrl(URL.createObjectURL(blob));
            } else {
              finishWithUrl(canvas.toDataURL('image/png'));
            }
          }, 'image/png');
        } else {
          finishWithUrl(canvas.toDataURL('image/png'));
        }
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  }).finally(() => {
    inFlightCutoutCache.delete(src);
  });

  inFlightCutoutCache.set(src, promise);
  return promise;
}

export async function preloadCutoutSprites(urls: string[]): Promise<void> {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  for (const u of unique) {
    if (processedSpriteCache.has(u)) continue;
    await stripSolidBackground(u);
    await new Promise<void>((r) => window.setTimeout(r, 10));
  }
}

interface SpriteImageProps {
  src: string;
  alt: string;
  flipX?: boolean;
  removeSolidBg?: boolean;
  className?: string;
  fallbackLabel?: string;
}

export const SpriteImage: React.FC<SpriteImageProps> = ({
  src,
  alt,
  flipX = false,
  removeSolidBg = true,
  className = '',
  fallbackLabel,
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    () => (removeSolidBg ? processedSpriteCache.get(src) : undefined) ?? src
  );
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);
    if (!removeSolidBg) {
      setResolvedSrc(src);
      return;
    }
    const immediate = processedSpriteCache.get(src);
    if (immediate) {
      setResolvedSrc(immediate);
      return;
    }
    stripSolidBackground(src).then((out) => {
      if (active) setResolvedSrc(out);
    });
    return () => {
      active = false;
    };
  }, [src, removeSolidBg]);

  const effectiveSrc = removeSolidBg ? (processedSpriteCache.get(src) ?? resolvedSrc) : src;

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-lg border border-slate-700/60 bg-slate-900/80 text-xs text-slate-300 ${className}`}
      >
        {fallbackLabel ?? alt}
      </div>
    );
  }

  return (
    <img
      src={effectiveSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`select-none object-contain ${className}`}
      style={flipX ? { transform: 'scaleX(-1)' } : undefined}
      draggable={false}
    />
  );
};
