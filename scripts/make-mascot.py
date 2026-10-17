"""Draws Vera, the ai-job-apply mascot, as a looping pixel-art GIF.

Vera (from "veritas") scans the resume she holds and stamps a check on it once every claim
is verified. Run: python3 scripts/make-mascot.py  (needs Pillow) → docs/images/vera.gif
"""

from pathlib import Path

from PIL import Image, ImageDraw

W, H, SCALE = 48, 40, 6
OUT = Path(__file__).resolve().parent.parent / "docs" / "images" / "vera.gif"

INK = (30, 27, 75)
BODY = (139, 92, 246)
SHADE = (109, 40, 217)
LIGHT = (196, 181, 253)
SCREEN = (15, 23, 42)
GLOW = (94, 234, 212)
PAPER = (248, 250, 252)
RULE = (148, 163, 184)
SCAN = (45, 212, 191)
CHECK = (34, 197, 94)
AMBER = (251, 191, 36)
SPARK = (253, 224, 71)


def rect(d, x0, y0, x1, y1, fill, outline=None):
    """Inclusive pixel rectangle, optionally with a 1px outline and clipped corners."""
    d.rectangle([x0, y0, x1, y1], fill=fill)
    if outline:
        d.rectangle([x0, y0, x1, y1], outline=outline)
        for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
            d.point((x, y), fill=(0, 0, 0, 0))


def frame(i):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    dy = (0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0)[i]
    verified = i >= 9
    blink = i == 4

    # antenna: amber while checking, green once verified
    rect(d, 21, 3 + dy, 22, 6 + dy, INK)
    rect(d, 19, 0 + dy, 24, 3 + dy, CHECK if verified else AMBER, INK)

    # head, ears, face screen
    rect(d, 8, 11 + dy, 11, 16 + dy, SHADE, INK)
    rect(d, 32, 11 + dy, 35, 16 + dy, SHADE, INK)
    rect(d, 10, 6 + dy, 33, 21 + dy, BODY, INK)
    d.line([(12, 8 + dy), (20, 8 + dy)], fill=LIGHT)
    rect(d, 13, 9 + dy, 30, 18 + dy, SCREEN, INK)

    # eyes look down at the paper; a blink is a single line
    for ex in (16, 25):
        if blink:
            d.line([(ex, 14 + dy), (ex + 2, 14 + dy)], fill=GLOW)
        else:
            rect(d, ex, 12 + dy, ex + 2, 15 + dy, GLOW)
            d.point((ex + 1, 15 + dy), fill=SCREEN)
    if verified:  # smile
        d.line([(19, 17 + dy), (24, 17 + dy)], fill=GLOW)
        d.point((18, 16 + dy), fill=GLOW)
        d.point((25, 16 + dy), fill=GLOW)

    # body
    rect(d, 13, 22 + dy, 30, 34 + dy, BODY, INK)
    d.line([(15, 24 + dy), (15, 32 + dy)], fill=LIGHT)

    # the resume she holds, with its lines
    px0, py0, px1, py1 = 19, 21 + dy, 39, 38 + dy
    rect(d, px0, py0, px1, py1, PAPER, INK)
    d.line([(px0 + 3, py0 + 3), (px0 + 11, py0 + 3)], fill=INK)
    for k, y in enumerate(range(py0 + 6, py1 - 2, 2)):
        d.line([(px0 + 3, y), (px1 - (4 if k % 2 else 3), y)], fill=RULE)

    # scanning beam sweeps down the page before the stamp
    if 5 <= i <= 8:
        y = py0 + 3 + (i - 5) * 4
        d.line([(px0 + 1, y), (px1 - 1, y)], fill=SCAN)
        d.line([(px0 + 1, y + 1), (px1 - 1, y + 1)], fill=(153, 246, 228))

    # hands on the paper edge
    rect(d, 16, 28 + dy, 20, 31 + dy, SHADE, INK)
    rect(d, 36, 28 + dy, 40, 31 + dy, SHADE, INK)

    # the check stamp pops in, then settles
    if verified:
        cx, cy = 28, 29 + dy
        pop = 1 if i == 9 else 0
        pts = [(cx - 5 - pop, cy), (cx - 2, cy + 3 + pop), (cx + 5 + pop, cy - 4 - pop)]
        d.line(pts[:2], fill=CHECK, width=2)
        d.line(pts[1:], fill=CHECK, width=2)
        if 9 <= i <= 11:  # sparkles
            for sx, sy in ((cx + 9, cy - 8), (cx - 9, cy - 5), (cx + 8, cy + 5)):
                s = 1 if i == 10 else 0
                d.line([(sx - 1 - s, sy), (sx + 1 + s, sy)], fill=SPARK)
                d.line([(sx, sy - 1 - s), (sx, sy + 1 + s)], fill=SPARK)
    return img.resize((W * SCALE, H * SCALE), Image.NEAREST)


def main():
    frames = [frame(i) for i in range(14)]
    durations = [140] * 9 + [120, 160, 220, 600, 900]
    # GIF transparency: map fully transparent pixels to a reserved palette index.
    out = []
    for f in frames:
        alpha = f.getchannel("A")
        p = f.convert("RGB").convert("P", palette=Image.ADAPTIVE, colors=255)
        mask = Image.eval(alpha, lambda a: 255 if a < 128 else 0)
        p.paste(255, mask)
        out.append(p)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out[0].save(OUT, save_all=True, append_images=out[1:], duration=durations, loop=0, transparency=255, disposal=2, optimize=False)
    print(f"{OUT} ({OUT.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
