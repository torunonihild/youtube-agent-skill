"""Entry point: python3 run.py <episode>.

Wraps render.py with (a) caption phrases that never end on a weak word or leave a one-word
orphan, and (b) a headline size that keeps long episode names inside the frame."""
import re
import sys

import render

WEAK = {"a", "an", "the", "of", "to", "and", "or", "in", "on", "at", "for", "with", "that", "it", "he", "was", "were", "is", "by", "as"}


def phrases(timings):
    out = []
    for t in timings:
        chunks, cur = [], []
        for w in t["text"].split():
            cur.append(w)
            weak = w.lower().strip(",.:;!?") in WEAK
            if (len(cur) >= 4 and not weak) or len(cur) >= 6 or re.search(r"[,:;.!?]$", w):
                chunks.append(cur)
                cur = []
        if cur:
            chunks.append(cur)
        if len(chunks) > 1 and len(chunks[-1]) == 1 and len(chunks[-2]) < 6:
            orphan = chunks.pop()
            chunks[-1] = chunks[-1] + orphan
        chunks = [" ".join(c) for c in chunks]
        total = sum(len(c) for c in chunks)
        a = t["start"]
        for c in chunks:
            d = (t["end"] - t["start"]) * len(c) / total
            out.append((a, a + d, c))
            a += d
    return out


_truetype = render.ImageFont.truetype


def truetype(path, size, *a, **k):
    return _truetype(path, 80 if size == 96 else size, *a, **k)


if __name__ == "__main__":
    render.phrases = phrases
    render.ImageFont.truetype = truetype
    render.main(sys.argv[1])
