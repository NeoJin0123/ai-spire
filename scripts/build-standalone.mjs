import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const OUT_DIR = path.join(ROOT, 'standalone');

function collectImageAssets(dir, urlPrefix, outMap) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectImageAssets(full, `${urlPrefix}/${entry.name}`, outMap);
    } else if (/\.(webp|png|jpe?g|svg)$/i.test(entry.name)) {
      const ext = path.extname(entry.name).toLowerCase();
      const mime =
        ext === '.webp'
          ? 'image/webp'
          : ext === '.png'
            ? 'image/png'
            : ext === '.svg'
              ? 'image/svg+xml'
              : 'image/jpeg';
      const b64 = fs.readFileSync(full).toString('base64');
      outMap[`${urlPrefix}/${entry.name}`] = `data:${mime};base64,${b64}`;
    }
  }
}

function getCompiledCss() {
  if (!fs.existsSync(path.join(DIST_DIR, 'assets'))) {
    execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
  }
  const assetFiles = fs.readdirSync(path.join(DIST_DIR, 'assets'));
  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));
  if (cssFiles.length === 0) {
    throw new Error('No CSS output found in dist/assets');
  }
  return cssFiles
    .map((f) => fs.readFileSync(path.join(DIST_DIR, 'assets', f), 'utf8'))
    .join('\n');
}

async function buildIifeBundle(entryRelative) {
  const result = await build({
    entryPoints: [path.join(ROOT, entryRelative)],
    bundle: true,
    minify: true,
    write: false,
    format: 'iife',
    platform: 'browser',
    target: ['es2020'],
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    plugins: [
      {
        name: 'ignore-css',
        setup(build) {
          build.onResolve({ filter: /\.css$/ }, (args) => ({
            path: args.path,
            namespace: 'ignore-css',
          }));
          build.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
            contents: '',
            loader: 'js',
          }));
        },
      },
    ],
  });
  return result.outputFiles[0].text;
}

function inlineAssetsInJs(jsCode, assetMap) {
  const usedPaths = [];
  let rewritten = jsCode;
  for (const assetUrl of Object.keys(assetMap)) {
    const doubleQuoted = JSON.stringify(assetUrl);
    const singleQuoted = `'${assetUrl}'`;
    if (rewritten.includes(doubleQuoted) || rewritten.includes(singleQuoted)) {
      usedPaths.push(assetUrl);
      rewritten = rewritten.split(doubleQuoted).join(`__AI_ASSETS[${doubleQuoted}]`);
      rewritten = rewritten.split(singleQuoted).join(`__AI_ASSETS[${doubleQuoted}]`);
    }
  }

  const usedMap = {};
  for (const p of usedPaths) {
    usedMap[p] = assetMap[p];
  }
  return {
    assetsHeader: `var __AI_ASSETS=${JSON.stringify(usedMap)};`,
    appCode: rewritten,
    count: usedPaths.length,
  };
}

function createHtmlDocument({ title, description, css, js }) {
  const safeCss = css.replace(/<\/style/gi, '<\\/style');
  const safeJs = js.replace(/<\/script/gi, '<\\/script');
  return `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;
}

// 1. Ensure production CSS exists from Vite build
execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
const css = getCompiledCss();

// 2. Load all local images into base64 data URI map
const allAssets = {};
collectImageAssets(path.join(ROOT, 'public/assets/game'), '/assets/game', allAssets);
collectImageAssets(path.join(ROOT, 'src/assets/images'), '/src/assets/images', allAssets);

fs.mkdirSync(OUT_DIR, { recursive: true });

// 3. Build Player standalone single-file HTML (strictly zero author code!)
const playerRawJs = await buildIifeBundle('src/main.tsx');
if (
  playerRawJs.includes('作者测试版本') ||
  playerRawJs.includes('buildFullAuthorProgress') ||
  playerRawJs.includes('AuthorApp')
) {
  throw new Error('ISOLATION BREACH: Author symbols detected inside player bundle!');
}
const playerInlined = inlineAssetsInJs(playerRawJs, allAssets);
const playerHtml = createHtmlDocument({
  title: 'AI 尖塔 · Protocol Ascent（离线独立版）',
  description: 'AI 尖塔单人爬塔卡牌游戏 - 独立离线单文件版',
  css,
  js: `${playerInlined.assetsHeader}\n${playerInlined.appCode}`,
});
const playerOutPath = path.join(OUT_DIR, 'AI尖塔-玩家正式版.html');
fs.writeFileSync(playerOutPath, playerHtml, 'utf8');

// 4. Build Author Test standalone single-file HTML
const authorRawJs = await buildIifeBundle('src/authorMain.tsx');
const authorInlined = inlineAssetsInJs(authorRawJs, allAssets);
const authorHtml = createHtmlDocument({
  title: 'AI 尖塔 · 作者测试台（离线独立版）',
  description: 'AI 尖塔作者专用测试控制台 - 全图鉴全CG与关卡事件结局预览',
  css,
  js: `${authorInlined.assetsHeader}\n${authorInlined.appCode}`,
});
const authorOutPath = path.join(OUT_DIR, 'AI尖塔-作者测试版.html');
fs.writeFileSync(authorOutPath, authorHtml, 'utf8');

console.log(
  `Built standalone offline HTML files:\n` +
    `  - ${path.relative(ROOT, playerOutPath)} (${(fs.statSync(playerOutPath).size / 1024 / 1024).toFixed(2)} MB, ${playerInlined.count} embedded images)\n` +
    `  - ${path.relative(ROOT, authorOutPath)} (${(fs.statSync(authorOutPath).size / 1024 / 1024).toFixed(2)} MB, ${authorInlined.count} embedded images)`
);
