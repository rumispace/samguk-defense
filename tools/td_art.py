# 꼬마 장수 디펜스 그림 손질 → td/index.html 안에 넣기
#   <PIL 있는 파이썬> tools/td_art.py            시안 잘라내기 + inbox 손질 + 넣기 전부
#   단계만: mockup | inbox | embed
# 받은 그림: art_src/td/inbox/  →  손질본: art_src/td/gen/*.webp  →  td/index.html 의 ART_SRC
import sys, os, re, json, base64, io
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INBOX, GEN = f'{ROOT}/art_src/td/inbox', f'{ROOT}/art_src/td/gen'
MOCK = f'{ROOT}/art_src/mockup/gemini_01.webp'
HTML = f'{ROOT}/td/index.html'
os.makedirs(GEN, exist_ok=True)
HEROES = ['guanyu', 'zhaoyun', 'zhuge', 'zhangfei', 'huangzhong']
# 스프라이트 저장 높이(px). 화면에서는 장수 약 100, 적 62~82, 여포 150 논리px 로 그리므로 2배 남짓
SPRITE_H = {'hero': 240, 'enemy_grunt': 160, 'enemy_rider': 190, 'enemy_shield': 160, 'boss_lubu': 340}

def save(im, name, q=82):
    im.save(f'{GEN}/{name}.webp', 'WEBP', quality=q, method=6); print('  ', name, im.size)

# ── 1) 시안(사용자 제미나이 그림)에서 카드 초상·군주 초상 잘라내기 ──
def mockup():
    im = Image.open(MOCK).convert('RGB')
    for k, x in zip(HEROES, [809, 911, 1015, 1120, 1224]):
        save(im.crop((x + 5, 614, x + 89, 690)).resize((252, 228), Image.LANCZOS), f'card_{k}')
    save(im.crop((24, 24, 118, 118)).resize((256, 256), Image.LANCZOS), 'lord_liubei')

# ── 2) 자홍(#FF00FF) 배경 지우기 ──
def keyout(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = np.minimum(r, b) - g                         # 자홍일수록 큼
    alpha = np.clip((140 - mag) / 70, 0, 1)            # mag 140 이상 = 완전 배경, 70 이하 = 완전 불투명
    spill = np.clip(mag, 0, None) * (1 - alpha) * 0.9  # 가장자리 자홍 물빠짐 줄이기
    r2, b2 = r - spill, b - spill
    out = np.dstack([np.clip(r2, 0, 255), g, np.clip(b2, 0, 255), alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def trim(im, pad=4):
    bb = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    if not bb: return im
    x0, y0, x1, y1 = bb
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))

def split2(im):
    """나란히 그린 두 자세를 나눈다: 가운데 근처의 빈 세로줄에서 자른다."""
    A = np.asarray(im.getchannel('A')) > 24
    col = A.sum(0); w = im.width
    lo, hi = int(w * 0.3), int(w * 0.7)
    cut = lo + int(np.argmin(col[lo:hi]))
    return im.crop((0, 0, cut, im.height)), im.crop((cut, 0, w, im.height))

def fit_h(im, h):
    return im.resize((max(1, round(im.width * h / im.height)), h), Image.LANCZOS)

def inbox():
    if not os.path.isdir(INBOX): return
    for fn in sorted(os.listdir(INBOX)):
        base, ext = os.path.splitext(fn)
        if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
        im = Image.open(f'{INBOX}/{fn}')
        if base == 'bg_map':
            save(im.convert('RGB').resize((1920, 1080), Image.LANCZOS), 'bg_map', 80)
        elif base.startswith('card_') or base.startswith('lord_'):
            w = 256; save(im.convert('RGB').resize((w, round(im.height * w / im.width)), Image.LANCZOS), base)
        elif base.startswith(('hero_', 'enemy_', 'boss_')):
            h = SPRITE_H['hero'] if base.startswith('hero_') else SPRITE_H.get(base, 170)
            for i, part in enumerate(split2(keyout(im))):
                save(fit_h(trim(part), h), f'{base}_{i}', 88)
        else:
            print('  (모르는 이름이라 건너뜀)', fn)

# ── 3) td/index.html 의 ART_SRC 에 넣기 ──
def embed():
    src = {}
    for fn in sorted(os.listdir(GEN)):
        if fn.endswith('.webp'):
            src[fn[:-5]] = 'data:image/webp;base64,' + base64.b64encode(open(f'{GEN}/{fn}', 'rb').read()).decode()
    html = open(HTML, encoding='utf-8').read()
    block = '/*ART-BEGIN*/\nconst ART_SRC = ' + json.dumps(src, separators=(',', ':')) + ';\n/*ART-END*/'
    html, n = re.subn(r'/\*ART-BEGIN\*/.*?/\*ART-END\*/', lambda m: block, html, flags=re.S)
    assert n == 1, 'ART 표 자리를 못 찾음'
    open(HTML, 'w', encoding='utf-8').write(html)
    print(f'  넣은 그림 {len(src)}개, index.html {os.path.getsize(HTML) // 1024}KB:', ', '.join(src))

if __name__ == '__main__':
    steps = sys.argv[1:] or ['mockup', 'inbox', 'embed']
    for s in steps: print(s); globals()[s]()
