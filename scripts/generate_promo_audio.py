import math
import os
import struct
import wave

SAMPLE_RATE = 44100
DURATION_SEC = 24.0
NUM_SAMPLES = int(SAMPLE_RATE * DURATION_SEC)


def clamp(v: float) -> float:
    return max(-0.95, min(0.95, v))


def osc_saw(phase: float) -> float:
    return 2.0 * (phase - math.floor(phase + 0.5))


def osc_square(phase: float) -> float:
    return 1.0 if (phase - math.floor(phase)) < 0.5 else -1.0


def osc_tri(phase: float) -> float:
    return 2.0 * abs(2.0 * (phase - math.floor(phase + 0.5))) - 1.0


def osc_sine(phase: float) -> float:
    return math.sin(2.0 * math.pi * phase)


def midi_to_hz(midi: float) -> float:
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def add_tone(
    buf_l: list[float],
    buf_r: list[float],
    start_s: float,
    dur_s: float,
    freq_start: float,
    freq_end: float,
    amp: float,
    wave_fn,
    pan: float = 0.0,
):
    s0 = max(0, int(start_s * SAMPLE_RATE))
    s1 = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    gain_l = amp * math.sqrt(0.5 * (1.0 - pan))
    gain_r = amp * math.sqrt(0.5 * (1.0 + pan))
    phase = 0.0
    total = max(1, s1 - s0)
    for idx in range(s0, s1):
        u = (idx - s0) / total
        freq = freq_start + (freq_end - freq_start) * u
        phase += freq / SAMPLE_RATE
        env = (
            math.sin(math.pi * min(1.0, u * 12.0) * 0.5)
            if u < 0.083
            else math.pow(1.0 - (u - 0.083) / 0.917, 1.45)
        )
        val = wave_fn(phase) * env
        buf_l[idx] += val * gain_l
        buf_r[idx] += val * gain_r


def add_noise_burst(
    buf_l: list[float],
    buf_r: list[float],
    start_s: float,
    dur_s: float,
    amp: float,
    pan: float = 0.0,
):
    s0 = max(0, int(start_s * SAMPLE_RATE))
    s1 = min(NUM_SAMPLES, int((start_s + dur_s) * SAMPLE_RATE))
    total = max(1, s1 - s0)
    seed = 4049
    gain_l = amp * (1.0 - pan * 0.4)
    gain_r = amp * (1.0 + pan * 0.4)
    prev = 0.0
    for idx in range(s0, s1):
        u = (idx - s0) / total
        seed = (1103515245 * seed + 12345) & 0x7FFFFFFF
        white = (seed / 0x3FFFFFFF) - 1.0
        hp = white - prev * 0.6
        prev = white
        env = math.exp(-u * 6.0) * (1.0 if u > 0.02 else u / 0.02)
        buf_l[idx] += hp * env * gain_l
        buf_r[idx] += hp * env * gain_r


def generate_track(out_wav_path: str):
    buf_l = [0.0] * NUM_SAMPLES
    buf_r = [0.0] * NUM_SAMPLES

    # 0.0s - 0.25s: TV Signal Hijack Static + Emergency Pip
    add_noise_burst(buf_l, buf_r, 0.0, 0.24, 0.24, pan=0.0)
    add_tone(buf_l, buf_r, 0.05, 0.14, 1480.0, 1480.0, 0.11, osc_square, pan=0.0)
    # Massive OP slam at 0.28s
    add_tone(buf_l, buf_r, 0.28, 0.45, 130.0, 42.0, 0.28, osc_sine, pan=0.0)

    # Scene 1 (0.3s - 3.5s): Restless, off-kilter broadcast OP synth groove (160 BPM 8th notes)
    s1_notes = [64, 67, 70, 71, 70, 67, 64, 63, 64, 71, 76, 75]
    t = 0.30
    i = 0
    while t < 3.45:
        midi = s1_notes[i % len(s1_notes)]
        pan = -0.35 if i % 2 == 0 else 0.35
        add_tone(buf_l, buf_r, t, 0.14, midi_to_hz(midi), midi_to_hz(midi), 0.075, osc_square, pan=pan)
        if i % 2 == 0:
            add_tone(buf_l, buf_r, t, 0.18, midi_to_hz(40 if (i // 4) % 2 == 0 else 39), midi_to_hz(38), 0.15, osc_saw, pan=0.0)
        if i % 4 == 2:
            add_noise_burst(buf_l, buf_r, t, 0.06, 0.10, pan=0.0)
        t += 0.15
        i += 1

    # Scene 2 (3.5s - 8.5s): Frantic 1F-5F climb hops + ascending telemetry chirps
    t = 3.50
    i = 0
    climb_arp = [62, 65, 68, 72, 74, 72, 68, 65]
    while t < 8.45:
        midi = climb_arp[i % len(climb_arp)] + (2 if t > 6.5 else 0)
        pan = -0.3 if i % 2 == 0 else 0.3
        add_tone(buf_l, buf_r, t, 0.13, midi_to_hz(midi), midi_to_hz(midi), 0.08, osc_saw, pan=pan)
        if i % 2 == 0:
            add_tone(buf_l, buf_r, t, 0.16, midi_to_hz(38 if (i // 4) % 2 == 0 else 41), midi_to_hz(36), 0.14, osc_saw, pan=0.0)
            add_tone(buf_l, buf_r, t, 0.08, 120.0, 48.0, 0.16, osc_sine, pan=0.0)
        t += 0.14
        i += 1
    for idx, hop_t in enumerate([3.65, 4.70, 5.75, 6.80, 7.85]):
        add_noise_burst(buf_l, buf_r, hop_t, 0.08, 0.14, pan=0.0)
        add_tone(buf_l, buf_r, hop_t, 0.14, 680.0 + idx * 110.0, 1240.0 + idx * 140.0, 0.11, osc_square, pan=0.0)

    # Scene 3 (8.5s - 14.8s): High-Tension Alert Dossier + Card Barrage
    # Alert siren blip at 8.5s & 11.8s
    for alert_t in [8.50, 11.80]:
        add_noise_burst(buf_l, buf_r, alert_t, 0.18, 0.22, pan=0.0)
        add_tone(buf_l, buf_r, alert_t, 0.18, 920.0, 520.0, 0.13, osc_square, pan=-0.2)
        add_tone(buf_l, buf_r, alert_t + 0.12, 0.18, 520.0, 1040.0, 0.12, osc_square, pan=0.2)

    t = 8.50
    i = 0
    dossier_seq = [61, 64, 67, 70, 73, 70, 67, 64]
    while t < 14.75:
        midi = dossier_seq[i % len(dossier_seq)]
        pan = -0.35 if i % 2 == 0 else 0.35
        add_tone(buf_l, buf_r, t, 0.13, midi_to_hz(midi), midi_to_hz(midi), 0.075, osc_square, pan=pan)
        if i % 2 == 0:
            add_tone(buf_l, buf_r, t, 0.17, midi_to_hz(37 if (i // 4) % 2 == 0 else 40), midi_to_hz(35), 0.16, osc_saw, pan=0.0)
        if i % 4 == 2:
            add_noise_burst(buf_l, buf_r, t, 0.06, 0.11, pan=0.0)
        t += 0.145
        i += 1

    # Scene 4 (14.8s - 21.4s): Breakneck Industrial Duel (程序员 vs 孤睾战士)
    t = 14.80
    i = 0
    duel_seq = [60, 66, 67, 72, 71, 67, 66, 63, 60, 67, 72, 75]
    while t < 21.35:
        midi = duel_seq[i % len(duel_seq)]
        add_tone(buf_l, buf_r, t, 0.12, midi_to_hz(midi), midi_to_hz(midi), 0.085, osc_saw, pan=-0.25 if i % 2 == 0 else 0.25)
        if i % 2 == 0:
            add_tone(buf_l, buf_r, t, 0.14, midi_to_hz(36 if (i // 4) % 2 == 0 else 39), midi_to_hz(34), 0.17, osc_saw, pan=0.0)
            add_tone(buf_l, buf_r, t, 0.09, 138.0, 44.0, 0.20, osc_sine, pan=0.0)
        if i % 4 == 2:
            add_noise_burst(buf_l, buf_r, t, 0.07, 0.12, pan=0.0)
        t += 0.135
        i += 1

    # Synced Combat Impacts:
    # 15.48s: Barrage hit on Doomer Follower
    add_noise_burst(buf_l, buf_r, 15.48, 0.20, 0.25, pan=0.25)
    add_tone(buf_l, buf_r, 15.48, 0.22, 640.0, 96.0, 0.24, osc_saw, pan=0.25)
    # 17.15s: Grok + Kernel Overclock smashing Lone Warrior
    add_noise_burst(buf_l, buf_r, 17.15, 0.25, 0.28, pan=0.25)
    add_tone(buf_l, buf_r, 17.15, 0.28, 760.0, 78.0, 0.28, osc_saw, pan=0.25)
    # 18.95s: Lone Warrior Iron Curtain counter shield crack
    add_noise_burst(buf_l, buf_r, 18.95, 0.22, 0.22, pan=-0.25)
    add_tone(buf_l, buf_r, 18.95, 0.30, 980.0, 420.0, 0.16, osc_square, pan=-0.25)

    # Scene 5 (21.4s - 24.0s): Broadcast Sign-off Slam + CRT Shutoff Zzzip
    add_noise_burst(buf_l, buf_r, 21.40, 0.18, 0.20, pan=0.0)
    for note_midi in [48, 55, 60, 67, 72]:
        hz = midi_to_hz(note_midi)
        add_tone(buf_l, buf_r, 21.40, 2.2, hz, hz, 0.075, osc_tri, pan=0.0)
    add_tone(buf_l, buf_r, 21.40, 0.42, 118.0, 46.0, 0.22, osc_sine, pan=0.0)
    # CRT shutoff zap at 23.65s
    add_tone(buf_l, buf_r, 23.65, 0.28, 2200.0, 90.0, 0.16, osc_sine, pan=0.0)
    add_noise_burst(buf_l, buf_r, 23.65, 0.18, 0.16, pan=0.0)

    fade_in_samples = int(0.08 * SAMPLE_RATE)
    fade_out_samples = int(0.15 * SAMPLE_RATE)
    for idx in range(fade_in_samples):
        g = idx / max(1, fade_in_samples)
        buf_l[idx] *= g
        buf_r[idx] *= g
    for idx in range(NUM_SAMPLES - fade_out_samples, NUM_SAMPLES):
        g = (NUM_SAMPLES - idx) / max(1, fade_out_samples)
        buf_l[idx] *= g
        buf_r[idx] *= g

    os.makedirs(os.path.dirname(out_wav_path), exist_ok=True)
    with wave.open(out_wav_path, 'wb') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for l_val, r_val in zip(buf_l, buf_r):
            li = int(clamp(l_val) * 32767)
            ri = int(clamp(r_val) * 32767)
            frames.extend(struct.pack('<hh', li, ri))
        wf.writeframes(bytes(frames))


if __name__ == '__main__':
    import sys

    out_path = sys.argv[1] if len(sys.argv) > 1 else '.playwright-cli/promo_audio.wav'
    generate_track(out_path)
    print(f'Generated manic OP promo audio: {out_path} ({DURATION_SEC}s)')
