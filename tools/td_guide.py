# 꼬마 장수 디펜스 — 제미나이에 줄 지도 배치도(길·받침·성) 그리기 + 게임용 좌표(JSON)
# 실행: <PIL 있는 파이썬> tools/td_guide.py   → art_src/td/guide_map.png, td/layout.json
import json, math, os
from PIL import Image, ImageDraw
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, SC = 1280, 720, 1.5                      # 논리 좌표 1280×720, 그림은 1920×1080
CTRL = [(-60, 165), (120, 160), (255, 175), (330, 265), (300, 380), (215, 470), (250, 565),
        (400, 600), (560, 565), (640, 470), (630, 350), (700, 250), (830, 215), (950, 260), (1000, 350), (1080, 395)]

def catmull(pts, n=24):
    out = []
    P = [pts[0]] + pts + [pts[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
    out.append(pts[-1]); return out

PATH = catmull(CTRL)
L = sum(math.dist(PATH[i], PATH[i + 1]) for i in range(len(PATH) - 1))
def dpath(x, y): return min(math.dist((x, y), p) for p in PATH)

# 받침 자리: 길 양옆 후보 중 길에서 70~95 떨어지고, 서로 115 이상 떨어진 곳
CASTLE = (1060, 120, 1280, 560)                 # 성 영역
NOGO = [(0, 0, 1280, 92), (760, 600, 1280, 720), (0, 0, 330, 120)]  # 위 정보판·아래 장수 카드·왼쪽 위 군주판
def bad(x, y):
    if not (50 < x < 1030 and 110 < y < 660): return True
    for a, b, c, d in NOGO + [CASTLE]:
        if a - 40 < x < c + 40 and b - 40 < y < d + 40: return True
    return False
cands = []
for i in range(0, len(PATH) - 1, 3):
    (x0, y0), (x1, y1) = PATH[i], PATH[i + 1]
    dx, dy = x1 - x0, y1 - y0; m = math.hypot(dx, dy) or 1; nx, ny = -dy / m, dx / m
    for side in (-1, 1):
        x, y = x0 + nx * 85 * side, y0 + ny * 85 * side
        if not bad(x, y) and 68 < dpath(x, y) < 100: cands.append((x, y, i))
pads = []
for x, y, i in sorted(cands, key=lambda c: c[2]):
    if all(math.dist((x, y), p) > 140 for p in pads): pads.append((round(x), round(y)))

img = Image.new('RGB', (int(W * SC), int(H * SC)), (126, 168, 92))
d = ImageDraw.Draw(img)
S = lambda pts: [(x * SC, y * SC) for x, y in pts]
# 절벽(가장자리 어두운 바위) — 왼쪽 아래·오른쪽 아래 협곡
d.polygon(S([(0, 640), (180, 690), (420, 720), (0, 720)]), fill=(96, 90, 80))
d.polygon(S([(700, 680), (760, 640), (760, 720), (680, 720)]), fill=(96, 90, 80))
d.polygon(S([(430, 300), (540, 330), (560, 470), (470, 520), (400, 470)]), fill=(70, 74, 72))   # 길 안쪽 협곡(골짜기)
d.polygon(S([(720, 360), (880, 330), (920, 470), (820, 560), (700, 520)]), fill=(70, 74, 72))
# 길 (흙길, 폭 76)
for r, col in ((46, (150, 120, 80)), (38, (214, 186, 132))):
    for p in PATH: d.ellipse([(p[0] - r) * SC, (p[1] - r) * SC, (p[0] + r) * SC, (p[1] + r) * SC], fill=col)
# 성: 오른쪽 돌 성벽 + 성문
x0, y0, x1, y1 = CASTLE
d.rectangle([x0 * SC, y0 * SC, x1 * SC, y1 * SC], fill=(150, 145, 135), outline=(70, 66, 60), width=6)
d.rectangle([(x0 - 10) * SC, 330 * SC, (x0 + 50) * SC, 460 * SC], fill=(110, 80, 50))                # 성문
for tx, ty in ((x0 + 10, y0 + 10), (x0 + 10, y1 - 70), (x1 - 80, y0 + 60)):
    d.rectangle([tx * SC, ty * SC, (tx + 60) * SC, (ty + 60) * SC], fill=(60, 60, 64))                 # 망루 지붕 자리
# 받침
for x, y in pads:
    d.ellipse([(x - 38) * SC, (y - 24) * SC, (x + 38) * SC, (y + 24) * SC], fill=(190, 178, 150), outline=(110, 100, 80), width=5)
img.save(os.path.join(ROOT, 'art_src/td/guide_map.png'))
json.dump({'ctrl': CTRL, 'pads': pads, 'castle': CASTLE, 'len': round(L)}, open(os.path.join(ROOT, 'td/layout.json'), 'w'))
print('길 길이', round(L), '받침', len(pads), pads)
