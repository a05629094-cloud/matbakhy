# يحوّل icon-source.jpg لكل مقاسات الأيقونة.
# لو صاحب البرنامج بعت أيقونة جديدة: بدّل icon-source.jpg وشغّل: python3 make-icons.py
from PIL import Image

SRC = "icon-source.jpg"
im = Image.open(SRC).convert("RGB")
W, H = im.size
px = im.load()

# 1) حدود المربع المدوّر (خلفيته كريمي دافي، والخلفية برّه رمادي محايد)
minx, miny, maxx, maxy = W, H, 0, 0
for y in range(H):
    for x in range(W):
        r, g, b = px[x, y]
        if r - b >= 8 and r >= 200:
            if x < minx: minx = x
            if x > maxx: maxx = x
            if y < miny: miny = y
            if y > maxy: maxy = y
side = min(maxx - minx, maxy - miny) + 1
inset = int(side * 0.03)   # نقطع حرف المدوّر
tile = im.crop((minx + inset, miny + inset, minx + inset + side - 2*inset, miny + inset + side - 2*inset))
tile = tile.resize((900, 900), Image.LANCZOS)

# 2) لون الكريم من داخل المربع
tp = tile.load()
strip = [tp[x, 4] for x in range(300, 600)]
cream = tuple(sorted(c[i] for c in strip)[len(strip)//2] for i in range(3))

# 3) املأ الأركان اللي بره المدوّر بالكريم، فالأيقونة تطلع مليانة
size = 900
r = int(size * 0.17)
out = tile.copy()
op = out.load()
for y in range(size):
    cy = min(max(y, r), size - 1 - r)
    for x in range(size):
        cx = min(max(x, r), size - 1 - r)
        if (x - cx) ** 2 + (y - cy) ** 2 > r * r:
            op[x, y] = cream

def save(img, name, s):
    img.resize((s, s), Image.LANCZOS).save(name, optimize=True)
    print("wrote", name, s)

save(out, "icon-512.png", 512)
save(out, "icon-192.png", 192)
save(out, "apple-touch-icon.png", 180)
save(out, "favicon-32.png", 32)
save(out, "favicon-16.png", 16)

# maskable: الرسم في 80% من الكانفس وهامش كريم
canvas = Image.new("RGB", (512, 512), cream)
canvas.paste(out.resize((410, 410), Image.LANCZOS), (51, 51))
canvas.save("icon-maskable-512.png", optimize=True)
print("wrote icon-maskable-512.png 512")
print("bbox:", (minx, miny, maxx, maxy), "cream:", cream)
