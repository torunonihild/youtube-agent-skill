"""Loch Ness episode audio: Kokoro voice-over per sentence, timings.json, synthesized ambience + SFX, ducked mix.
Run from toru-shorts/anim3d:  python3 gen_audio.py
Writes ../build/audio/loch.wav (voice only), ../build/audio/loch_timings.json, ../build/audio/loch_mix.wav"""
import json
import re
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

LEAD = 0.4
SENTENCES = [
    "For nearly fifteen hundred years, people have whispered about something in this lake.",
    "A seventh-century biography says that in 565, Saint Columba ordered a water beast to leave the River Ness.",
    "In 1933, a local newspaper reported a monster in the loch, and the legend exploded.",
    "In 1934, one photograph shocked the world: a long neck rising from the water.",
    "It fooled people for sixty years, until a confession: a toy submarine with a sculpted head.",
    "But the loch itself is real.",
    "More than seven hundred feet deep.",
    "In 2018, scientists tested its water for DNA.",
    "The result? No reptile at all, but eel DNA almost everywhere.",
    "A giant eel? Nobody knows.",
    "So what is down there?",
    "Want more mysteries like this?",
    "Head over to the channel, subscribe, hit like, and don't forget the bell.",
]
PAUSE = {4: 0.55, 6: 0.5, 10: 0.8, 11: 0.3}  # pause after sentence i (default 0.45)

k = Kokoro("tts/kokoro-v1.0.onnx", "tts/voices-v1.0.bin")
parts, timings, cur = [], [], 0.0
for i, s in enumerate(SENTENCES):
    a, sr = k.create(s, voice="bm_george", speed=1.0, lang="en-gb")
    d = len(a) / sr
    timings.append({"text": s, "start": round(cur, 2), "end": round(cur + d, 2)})
    p = PAUSE.get(i, 0.38)
    parts += [a, np.zeros(int(sr * p), dtype=a.dtype)]
    cur += d + p
voice = np.concatenate(parts)
sf.write("../build/audio/loch.wav", voice, sr)
json.dump({"loch": timings}, open("../build/audio/loch_timings.json", "w"), indent=1)
TOTAL = cur + LEAD + 1.0
print("voice", round(cur, 1), "s; total", round(TOTAL, 1), "s")

# ---------------- sound design ----------------
rs = np.random.RandomState(5)
N = int(TOTAL * sr); t = np.arange(N) / sr
st = [x["start"] + LEAD for x in timings]; en = [x["end"] + LEAD for x in timings]


def fft_filter(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))


def env(a, b, fade=0.4):
    return np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)


def place(sig, at, gain=1.0):
    out = np.zeros(N); i = int(at * sr); n = min(len(sig), N - i)
    if n > 0 and i >= 0: out[i:i + n] = sig[:n] * gain
    return out


def decay(freqs, amps, dur, rate):
    tt = np.arange(int(dur * sr)) / sr
    return sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * rate / (1 + 0.15 * j)) for j, (f, a) in enumerate(zip(freqs, amps)))


# drone bed: low fifth + minor third swell
drone = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in [(55, 0.5, 0), (82.4, 0.32, 1), (110.3, 0.2, 2), (130.8, 0.12, 0.5), (164.8, 0.07, 3)])
drone *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.06 * t + 1) + 0.15 * np.sin(2 * np.pi * 0.17 * t)
# wind and water
wind = fft_filter(rs.randn(N), 180, 1100) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.11 * t + 2)); wind /= np.abs(wind).max()
water = fft_filter(rs.randn(N), 40, 450) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.45 * t)); water /= np.abs(water).max()
bed = 0.085 * drone + 0.07 * wind + 0.06 * water
# underwater segment: heavy low rumble + bubbles
uw_a, uw_b = st[6] + 0.2, st[10] - 0.2
rumble = fft_filter(rs.randn(N), 20, 220); rumble /= np.abs(rumble).max()
bed *= 1 - 0.55 * env(uw_a, uw_b, 0.8)
bed += 0.16 * rumble * env(uw_a, uw_b, 0.8)
for _ in range(60):
    at = rs.uniform(uw_a, uw_b); f0 = rs.uniform(300, 900); tt = np.arange(int(0.12 * sr)) / sr
    bed += place(np.sin(2 * np.pi * (f0 + 2500 * tt) * tt) * np.exp(-tt * 28), at, 0.05)

sfx = np.zeros(N)
# a low swell before the neck rises, and a splash
def riser(at, dur, gain):
    n = int(dur * sr); x = fft_filter(rs.randn(n), 150, 3500) * np.linspace(0, 1, n) ** 2.2; return place(x / np.abs(x).max(), at, gain)
sfx += riser(st[3] - 1.3, 1.3, 0.22)
sfx += place(fft_filter(rs.randn(int(1.1 * sr)), 100, 1800) * np.exp(-np.arange(int(1.1 * sr)) / sr * 3.2), st[3], 0.18)
# 'hoax' stamp hit
hx = st[4] + (en[4] - st[4]) * 0.62
sfx += place(decay([48, 96, 190], [1, 0.5, 0.25], 1.4, 5), hx, 0.55) + place(fft_filter(rs.randn(int(0.25 * sr)), 800, 6000) * np.exp(-np.arange(int(0.25 * sr)) / sr * 22), hx, 0.25)
# descent whoosh + sonar-like ping and echoes at the DNA scan
sfx += riser(st[6] - 0.2, 1.2, 0.2)
for j, dl in enumerate([0, 0.55, 1.1]):
    sfx += place(decay([1480, 2960], [1, 0.25], 1.6, 3.2), st[7] + 0.35 + dl, 0.16 / (1 + j))
# eel shimmer
for at in [st[8] + 0.1, st[8] + 1.9, st[9] + 0.2]:
    n = int(1.2 * sr); x = fft_filter(rs.randn(n), 1200, 7000) * np.sin(np.linspace(0, np.pi, n)) ** 2; sfx += place(x / np.abs(x).max(), at, 0.08)
# heartbeat while the eyes open
for b in [st[10] + 0.5, st[10] + 0.95, st[10] + 1.9, st[10] + 2.35]:
    sfx += place(decay([55, 85], [1, 0.4], 0.6, 9), b, 0.5)
# CTA: pops on 'subscribe' and 'like', bell on 'bell'
words = timings[12]["text"].split(); tot = sum(len(w) for w in words); a0 = st[12]; wt = {}
cum = 0
for w in words:
    wt[w.strip(",.").lower()] = a0 + (en[12] - st[12]) * cum / tot; cum += len(w) + 0.5
sub_t, like_t, bell_t = wt["subscribe"], wt["like"], wt["bell"]
for at in (sub_t, like_t):
    sfx += place(decay([620, 1240], [1, 0.4], 0.25, 22), at, 0.22)
bell = decay([1318, 2217, 2637, 3520], [1, 0.55, 0.4, 0.2], 2.6, 2.4)
for j, dl in enumerate([0, 0.42, 0.84]):
    sfx += place(bell, bell_t + dl, 0.2 / (1 + 0.4 * j))
json.dump({"subscribe": sub_t, "like": like_t, "bell": bell_t}, open("../build/audio/loch_cta.json", "w"))

# mix with ducking
vo = np.zeros(N); vo += place(voice, LEAD, 1.0)
e = np.abs(vo); w = int(0.12 * sr); e = np.convolve(e, np.ones(w) / w, mode="same"); e = np.clip(e / (np.percentile(e, 95) + 1e-6), 0, 1)
duck = 1 - 0.5 * e
mix = vo * 1.0 + (bed + sfx) * duck
mix = fft_filter(mix, 25, 11500)
mix /= np.abs(mix).max() * 1.05
sf.write("../build/audio/loch_mix.wav", mix.astype(np.float32), sr)
print("cta times", round(sub_t, 2), round(like_t, 2), round(bell_t, 2), "mix ok")
