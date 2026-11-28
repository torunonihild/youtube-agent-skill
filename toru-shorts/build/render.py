"""Render one Short: python3 render.py <cyclops|unicorn|mermaids>
Reads audio/<n>.wav, audio/timings.json, img/*.jpg. Writes out/<n>.mp4 (1080x1920, 30 fps)."""
import json, os, subprocess, sys, re
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H, FPS = 1080, 1920, 30
LEAD, TAIL, XFADE = 0.4, 1.0, 0.6
SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"
SANS = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

# image key -> index of the sentence where it takes over
EPISODES = {
    "cyclops":  {"ep": 1, "title": "CYCLOPS",  "imgs": [("cy1", 0), ("cy3", 2), ("cy2", 6)]},
    "unicorn":  {"ep": 2, "title": "UNICORN",  "imgs": [("un3", 0), ("un4", 2), ("un1", 4), ("un2", 5)]},
    "mermaids": {"ep": 3, "title": "MERMAIDS", "imgs": [("mm1", 0), ("mm2", 2), ("mm3", 3), ("mm4", 6)]},
}


def load_imgs(spec):
    out = []
    for key, s in spec:
        p = f"img/{key}.jpg"
        if os.path.exists(p) and os.path.getsize(p) > 0:
            out.append((key, s, Image.open(p).convert("RGB")))
        else:
            print("skip missing", key)
    return out


def background(im):
    r = max(W / im.width, H / im.height)
    b = im.resize((int(im.width * r) + 1, int(im.height * r) + 1), Image.BICUBIC)
    x, y = (b.width - W) // 2, (b.height - H) // 2
    b = b.crop((x, y, x + W, y + H)).filter(ImageFilter.GaussianBlur(45))
    return ImageEnhance.Brightness(b).enhance(0.38)


def prep(im):
    s = min(1000 / im.width, 1040 / im.height)
    return im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)


def phrases(timings):
    out = []
    for t in timings:
        words = t["text"].split()
        chunks, cur = [], []
        for w in words:
            cur.append(w)
            if len(cur) >= 4 or re.search(r"[,:;.!?]$", w):
                chunks.append(" ".join(cur)); cur = []
        if cur:
            chunks.append(" ".join(cur))
        total = sum(len(c) for c in chunks)
        a = t["start"]
        for c in chunks:
            d = (t["end"] - t["start"]) * len(c) / total
            out.append((a, a + d, c)); a += d
    return out


def main(name):
    cfg = EPISODES[name]
    T = json.load(open("audio/timings.json"))[name]
    imgs = load_imgs(cfg["imgs"])
    bgs = [background(i) for _, _, i in imgs]
    fgs = [prep(i) for _, _, i in imgs]
    starts = [T[min(s, len(T) - 1)]["start"] + LEAD for _, s, _ in imgs]
    starts[0] = 0.0
    dur_audio = T[-1]["end"] + LEAD
    total = dur_audio + TAIL
    ph = [(a + LEAD, b + LEAD, c) for a, b, c in phrases(T)]
    f_title = ImageFont.truetype(SERIF, 46)
    f_big = ImageFont.truetype(SERIF, 96)
    f_cap = ImageFont.truetype(SANS, 78)

    def scene(i, t):
        end = starts[i + 1] if i + 1 < len(imgs) else total
        p = min(max((t - starts[i]) / max(end - starts[i], 0.1), 0), 1)
        z = 1.0 + 0.10 * p
        fg = fgs[i]
        im = fg.resize((int(fg.width * z), int(fg.height * z)), Image.BICUBIC)
        c = bgs[i].copy()
        x, y = (W - im.width) // 2, 760 - im.height // 2 + 90
        ImageDraw.Draw(c).rectangle((x - 6, y - 6, x + im.width + 5, y + im.height + 5), fill=(212, 175, 95))
        c.paste(im, (x, y))
        return c

    def frame(t):
        idx = max(k for k in range(len(imgs)) if starts[k] <= t)
        c = scene(idx, t)
        if idx + 1 < len(imgs) and starts[idx + 1] - t < XFADE:
            pass
        if idx > 0 and t - starts[idx] < XFADE:
            c = Image.blend(scene(idx - 1, t), c, (t - starts[idx]) / XFADE)
        d = ImageDraw.Draw(c)
        d.text((W // 2, 120), "THE REAL MONSTER", font=f_title, fill=(212, 175, 95), anchor="mm")
        d.text((W // 2, 215), f"EP. {cfg['ep']}  ·  {cfg['title']}", font=f_big if len(cfg['title']) < 9 else f_title, fill=(255, 255, 255), anchor="mm", stroke_width=2, stroke_fill=(0, 0, 0))
        for a, b, txt in ph:
            if a <= t < b + 0.05:
                words, lines, cur = txt.split(), [], ""
                for w in words:
                    trial = (cur + " " + w).strip()
                    if d.textlength(trial, font=f_cap) > 960 and cur:
                        lines.append(cur); cur = w
                    else:
                        cur = trial
                lines.append(cur)
                y0 = 1500 - 50 * (len(lines) - 1)
                for n, ln in enumerate(lines):
                    d.text((W // 2, y0 + n * 100), ln, font=f_cap, fill=(255, 255, 255), anchor="mm", stroke_width=7, stroke_fill=(0, 0, 0))
                break
        return c

    os.makedirs("out", exist_ok=True)
    out = f"out/{name}.mp4"
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-i", f"audio/{name}.wav", "-af", f"adelay={int(LEAD*1000)}|{int(LEAD*1000)},apad=pad_dur={TAIL},loudnorm=I=-14:TP=-1.5:LRA=11",
           "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-t", f"{total:.2f}", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(total * FPS)
    for k in range(n):
        p.stdin.write(frame(k / FPS).tobytes())
    p.stdin.close(); p.wait()
    print("wrote", out, f"{total:.1f}s")


if __name__ == "__main__":
    main(sys.argv[1])
