"""Russian case-file cut of the Loch Ness Short. Piper voice (ru_RU-dmitri-medium) per sentence.
Captions keep digits; the spoken text spells numbers out. Run from toru-shorts/build:
  python3 ../anim3d/gen_audio_ru.py
Writes audio/loch_ru.wav, audio/loch_ru_timings.json, audio/loch_ru_cues.json, audio/loch_ru_mix.wav"""
import json
import subprocess
import tempfile
import numpy as np
import soundfile as sf

LEAD = 0.3
# (caption text, spoken text)
S = [
    ("Почти пятнадцать веков люди клянутся, что в Лох-Нессе кто-то живёт.", None),
    ("Житие VII века утверждает: святой Колумба прогнал водяного зверя из реки Несс.", "Житие седьмого века утверждает: святой Колумба прогнал водяного зверя из реки Несс."),
    ("В 1933 году местная газета сообщила о странном зрелище, и родилась легенда.", "В тысяча девятьсот тридцать третьем году местная газета сообщила о странном зрелище, и родилась легенда."),
    ("А потом появилось знаменитое фото 1934 года: длинная шея над водой.", "А потом появилось знаменитое фото тысяча девятьсот тридцать четвёртого года: длинная шея над водой."),
    ("Спустя шестьдесят лет один человек признался: это была игрушечная подводная лодка.", None),
    ("В 2018 году учёные проверили воду озера на ДНК.", "В две тысячи восемнадцатом году учёные проверили воду озера на дэ эн ка."),
    ("Никаких рептилий. Никаких акул. Никаких осетров.", None),
    ("Зато ДНК угрей нашлась почти везде.", "Зато дэ эн ка угрей нашлась почти везде."),
    ("Гигантский угорь? Никто не знает.", None),
    ("Хочешь больше таких загадок?", None),
    ("Переходи на канал, подписывайся, ставь лайк и не забывай про колокольчик.", None),
]
PAUSE = {4: 0.35, 8: 0.5, 9: 0.2}
MODEL = "tts_ru/ru_RU-dmitri-medium.onnx"

parts, T, cur, sr = [], [], 0.0, None
for i, (cap, spoken) in enumerate(S):
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        subprocess.run(["piper", "--model", MODEL, "--length_scale", "0.92", "--output_file", f.name], input=(spoken or cap).encode(), check=True, capture_output=True)
        a, sr = sf.read(f.name, dtype="float32")
    d = len(a) / sr; T.append({"text": cap, "spoken": spoken or cap, "start": round(cur, 3), "end": round(cur + d, 3)})
    p = PAUSE.get(i, 0.22); parts += [a, np.zeros(int(sr * p), dtype=np.float32)]; cur += d + p
voice = np.concatenate(parts)
sf.write("audio/loch_ru.wav", voice, sr)
json.dump({"loch": T}, open("audio/loch_ru_timings.json", "w"), ensure_ascii=False, indent=1)
TOTAL = cur + LEAD + 1.2
st = [x["start"] + LEAD for x in T]; en = [x["end"] + LEAD for x in T]


def word_time(i, word):
    words = T[i]["spoken"].split(); tot = sum(len(w) for w in words); c = 0
    for w in words:
        if w.strip(",.:?!").lower() == word: return st[i] + (en[i] - st[i]) * c / tot
        c += len(w)
    raise KeyError(word)


cues = {"hoax": word_time(4, "игрушечная"), "reptiles": word_time(6, "рептилий"), "sharks": word_time(6, "акул"), "sturgeon": word_time(6, "осетров"),
        "eel": word_time(7, "угрей"), "subscribe": word_time(10, "подписывайся"), "like": word_time(10, "лайк"), "bell": word_time(10, "колокольчик")}
json.dump(cues, open("audio/loch_ru_cues.json", "w"), indent=1)
print("voice", round(cur, 1), "s; total", round(TOTAL, 1), {k: round(v, 2) for k, v in cues.items()})

rs = np.random.RandomState(9); N = int(TOTAL * sr); t = np.arange(N) / sr


def bp(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))


def place(sig, at, g=1.0):
    o = np.zeros(N); i = int(at * sr); n = min(len(sig), N - i)
    if n > 0 and i >= 0: o[i:i + n] = sig[:n] * g
    return o


def tone(fs, amps, dur, rate):
    tt = np.arange(int(dur * sr)) / sr
    return sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt * rate / (1 + 0.15 * j)) for j, (f, a) in enumerate(zip(fs, amps)))


def noise_burst(dur, lo, hi, shape):
    n = int(dur * sr); x = bp(rs.randn(n), lo, hi); x /= np.abs(x).max() + 1e-9; return x * shape(np.linspace(0, 1, n))


drone = sum(np.sin(2 * np.pi * f * t + p) * a for f, a, p in [(49, 0.5, 0), (73.4, 0.3, 1), (98, 0.18, 2), (146.8, 0.08, 0.4)]) * (0.65 + 0.35 * np.sin(2 * np.pi * 0.08 * t))
wind = bp(rs.randn(N), 200, 1200); wind /= np.abs(wind).max(); wind *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t + 1)
pulse = np.zeros(N)
for b in np.arange(0.8, TOTAL - 1.5, 0.6): pulse += place(tone([55], [1], 0.25, 14), b, 1.0)
bed = 0.08 * drone + 0.06 * wind + 0.05 * pulse * np.clip((t - 1) / 2, 0, 1)
sfx = np.zeros(N)
for s0 in st[1:9]: sfx += place(noise_burst(0.45, 600, 6000, lambda u: np.sin(np.pi * u) ** 2), s0 - 0.25, 0.09)
for s0 in (st[2], st[3], st[5]):
    for j in range(9): sfx += place(noise_burst(0.03, 1500, 7000, lambda u: np.exp(-u * 6)), s0 + 0.15 + j * 0.085 + rs.uniform(0, 0.02), 0.14)
sfx += place(tone([45, 90, 180], [1, 0.5, 0.25], 1.2, 5), cues["hoax"], 0.55) + place(noise_burst(0.2, 900, 6000, lambda u: np.exp(-u * 8)), cues["hoax"], 0.25)
for j, d in enumerate([0, 0.5, 1.0]): sfx += place(tone([1480, 2960], [1, 0.25], 1.4, 3.5), st[5] + 0.3 + d, 0.13 / (1 + j))
for kx in ("reptiles", "sharks", "sturgeon"): sfx += place(tone([110, 220], [1, 0.3], 0.35, 12), cues[kx], 0.35)
sfx += place(tone([880, 1318, 1760], [1, 0.6, 0.35], 1.6, 2.5), cues["eel"], 0.16)
sfx += place(tone([40, 60], [1, 0.5], 2.0, 1.6), st[8], 0.5)
for kx, f0 in (("subscribe", 620), ("like", 700)):
    sfx += place(noise_burst(0.04, 2000, 8000, lambda u: np.exp(-u * 10)), cues[kx] - 0.05, 0.3) + place(tone([f0, 2 * f0], [1, 0.4], 0.25, 22), cues[kx], 0.2)
bell = tone([1318, 2217, 2637, 3520], [1, 0.55, 0.4, 0.2], 2.4, 2.4)
for j, d in enumerate([0, 0.4, 0.8]): sfx += place(bell, cues["bell"] + d, 0.18 / (1 + 0.4 * j))
vo = place(voice, LEAD, 1.0); w = int(0.12 * sr); e = np.convolve(np.abs(vo), np.ones(w) / w, mode="same"); e = np.clip(e / (np.percentile(e, 95) + 1e-6), 0, 1)
mix = vo + (bed + sfx) * (1 - 0.45 * e); mix = bp(mix, 25, min(11000, sr / 2 - 100)); mix /= np.abs(mix).max() * 1.05
sf.write("audio/loch_ru_mix.wav", mix.astype(np.float32), sr); print("mix ok", round(TOTAL, 2), "sr", sr)
