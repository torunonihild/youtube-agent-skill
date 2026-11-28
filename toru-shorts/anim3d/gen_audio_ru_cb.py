"""Russian Loch Ness voice-over with Chatterbox Multilingual V3 (MIT), cloned from a synthetic deep male
reference (Piper ru_RU-ruslan), with hand-placed stress marks. Same captions, cues and sound design as
gen_audio_ru.py. Run with the Chatterbox venv from toru-shorts/build:
  /home/user/cb-venv/bin/python ../anim3d/gen_audio_ru_cb.py
Writes audio/loch_ru.wav, audio/loch_ru_timings.json, audio/loch_ru_cues.json, audio/loch_ru_mix.wav"""
import json
import os
import subprocess
import numpy as np
import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

LEAD = 0.3
A = "́"
S = [
    ("Почти пятнадцать веков люди клянутся, что в Лох-Нессе кто-то живёт.", f"Почти{A} пятна{A}дцать веко{A}в лю{A}ди кляну{A}тся, что в Лох-Не{A}ссе кто{A}-то живёт."),
    ("Житие VII века утверждает: святой Колумба прогнал водяного зверя из реки Несс.", f"Жити{A}е седьмо{A}го ве{A}ка утвержда{A}ет: свято{A}й Колу{A}мба прогна{A}л водяно{A}го зве{A}ря из реки{A} Несс."),
    ("В 1933 году местная газета сообщила о странном зрелище, и родилась легенда.", f"В ты{A}сяча девятьсо{A}т тридца{A}ть тре{A}тьем году{A} ме{A}стная газе{A}та сообщи{A}ла о стра{A}нном зре{A}лище, и родила{A}сь леге{A}нда."),
    ("А потом появилось знаменитое фото 1934 года: длинная шея над водой.", f"А пото{A}м появи{A}лось знамени{A}тое фо{A}то ты{A}сяча девятьсо{A}т тридца{A}ть четвёртого го{A}да: дли{A}нная ше{A}я над водо{A}й."),
    ("Спустя шестьдесят лет один человек признался: это была игрушечная подводная лодка.", f"Спустя{A} шестьдеся{A}т лет оди{A}н челове{A}к призна{A}лся: э{A}то была{A} игру{A}шечная подво{A}дная ло{A}дка."),
    ("В 2018 году учёные проверили воду озера на ДНК.", f"В две ты{A}сячи восемна{A}дцатом году{A} учёные прове{A}рили во{A}ду о{A}зера на дэ эн ка{A}."),
    ("Никаких рептилий. Никаких акул. Никаких осетров.", f"Никаки{A}х репти{A}лий. Никаки{A}х аку{A}л. Никаки{A}х осетро{A}в."),
    ("Зато ДНК угрей нашлась почти везде.", f"Зато{A} дэ эн ка{A} угре{A}й нашла{A}сь почти{A} везде{A}."),
    ("Гигантский угорь? Никто не знает.", f"Гига{A}нтский у{A}горь? Никто{A} не зна{A}ет."),
    ("Хочешь больше таких загадок?", f"Хо{A}чешь бо{A}льше таки{A}х зага{A}док?"),
    ("Переходи на канал, подписывайся, ставь лайк и не забывай про колокольчик.", f"Переходи{A} на кана{A}л, подпи{A}сывайся, ставь лайк и не забыва{A}й про колоко{A}льчик."),
]
PAUSE = {4: 0.35, 8: 0.5, 9: 0.2}
# Voice prompt: ref_yeti.wav is the narration isolated (Demucs) from the owner's yeti-dna-short-ru-v4.mp4.
REF = os.environ.get("CB_REF", "tts_ru/ref_yeti.wav")
EXAG = float(os.environ.get("CB_EXAG", "1.1")); CFG = float(os.environ.get("CB_CFG", "0.25"))
TEMPO = float(os.environ.get("CB_TEMPO", "1.15"))  # pitch-preserving speed-up (ffmpeg atempo) toward the reference pace
SEEDS = json.loads(os.environ.get("CB_SEEDS", "{}"))

torch.manual_seed(7); torch.set_num_threads(4)
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu", t3_model="v3"); sr = model.sr
parts, T, cur = [], [], 0.0
for i, (cap, spoken) in enumerate(S):
    torch.manual_seed(int(SEEDS.get(str(i), 100 + i)))  # per-line seeds are picked by the Whisper check
    a = model.generate(spoken, language_id="ru", audio_prompt_path=REF, exaggeration=EXAG, cfg_weight=CFG).squeeze().numpy().astype(np.float32)
    if TEMPO != 1.0:
        a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(sr), "-ac", "1", "-i", "-", "-af", f"atempo={TEMPO}", "-f", "f32le", "-"],
                                         input=a.tobytes(), capture_output=True, check=True).stdout, dtype=np.float32).copy()
    nz = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, nz[0] - int(0.03 * sr)):nz[-1] + int(0.08 * sr)] if len(nz) else a
    d = len(a) / sr; T.append({"text": cap, "spoken": spoken, "start": round(cur, 3), "end": round(cur + d, 3)})
    p = PAUSE.get(i, 0.22); parts += [a, np.zeros(int(sr * p), dtype=np.float32)]; cur += d + p
    print(i, round(d, 2), "s", flush=True)
voice = np.concatenate(parts)
sf.write("audio/loch_ru.wav", voice, sr)
json.dump({"loch": T}, open("audio/loch_ru_timings.json", "w"), ensure_ascii=False, indent=1)
TOTAL = cur + LEAD + 1.2
st = [x["start"] + LEAD for x in T]; en = [x["end"] + LEAD for x in T]


def word_time(i, word):
    words = T[i]["spoken"].replace(A, "").split(); tot = sum(len(w) for w in words); c = 0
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
mix = vo + (bed + sfx) * (1 - 0.45 * e); mix = bp(mix, 25, 11500); mix /= np.abs(mix).max() * 1.05
sf.write("audio/loch_ru_mix.wav", mix.astype(np.float32), sr); print("mix ok", round(TOTAL, 2), "sr", sr)
