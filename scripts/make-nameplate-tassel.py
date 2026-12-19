# 윷놀이 로비 이름표 아래 장식: 복주머니 도트 그림 → public/lobby/nameplate-tassel.png (24×48칸, 도트 1칸 = 1px)
# 금 끈 → 빨간 복주머니(가운데 금 꽃무늬) → 짧은 빨간 술. 이름표 테두리 뒤에 끈 끝이 걸린다
# (사용자 피드백 2026-12-19: 장식술 시안 4개 중 "4 복주머니"로 결정)
# 실행: python3 scripts/make-nameplate-tassel.py public/lobby/nameplate-tassel.png
import sys
from PIL import Image
import math, random

def new(w, h): return Image.new('RGBA', (w, h), (0, 0, 0, 0))
def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), tuple(c) + (255,))
def filled(im, x, y): return 0 <= x < im.width and 0 <= y < im.height and im.getpixel((x, y))[3] > 0
def outline(im, col):
    src = im.copy()
    for y in range(im.height):
        for x in range(im.width):
            if src.getpixel((x, y))[3]: continue
            if any(filled(src, x+dx, y+dy) for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))): px(im, x, y, col)
def disc(im, cx, cy, r, shade):
    for y in range(int(cy-r)-1, int(cy+r)+2):
        for x in range(int(cx-r)-1, int(cx+r)+2):
            d = math.hypot(x+0.5-cx, y+0.5-cy)
            if d <= r: px(im, x, y, shade(x+0.5-cx, y+0.5-cy, d/r))

G, GL, GD = (241,180,107), (254,247,172), (176,110,52)

def v4():
    W, H = 24, 48; im = new(W, H); cx = 12
    P, PL, PD = (214,52,58), (244,110,110), (140,24,44)
    for y in range(0, 10):  # 금 끈
        px(im, cx-1, y, GL if y % 3 == 0 else G); px(im, cx, y, GD)
    for x in range(cx-5, cx+5):  # 주머니 입구 주름 (위로 벌어진 천)
        for y in range(10, 14):
            if abs(x+0.5-cx) <= 2 + (13-y)*1.1:
                px(im, x, y, PL if (x+y) % 3 == 0 else P if x < cx+2 else PD)
    for x in range(cx-4, cx+4):  # 금 매듭 끈 (졸라맨 곳)
        px(im, x, 14, GL if x < cx-1 else G); px(im, x, 15, G if x < cx+2 else GD)
    disc(im, cx+3, 15, 1.6, lambda dx, dy, t: GL if dx < 0 and dy < 0 else G)  # 매듭 고리
    def pouch(dx, dy, t):  # 둥근 몸통
        c = P
        if dx < -3 and dy < 1: c = PL
        if dx > 3.4 or dy > 5.6: c = PD
        return c
    for y in range(16, 32):
        t = (y-16)/15
        hw = 3.2 + 5.2*math.sin(min(1, t*1.6)*math.pi/2)
        if t > 0.7: hw -= (t-0.7)/0.3*3.2
        for x in range(cx-10, cx+10):
            dx = x+0.5-cx
            if abs(dx) <= hw: px(im, x, y, pouch(dx, y-24, 0))
    for (x, y) in ((cx-1,21),(cx,21),(cx-2,22),(cx+1,22),(cx-1,23),(cx,23),(cx-1,24),(cx,24),(cx-2,25),(cx+1,25)):
        px(im, x, y, G)  # 가운데 금 무늬 (작은 꽃)
    px(im, cx-1, 22, GL); px(im, cx, 22, GL)
    for (x, y) in ((cx-5,26),(cx+4,26),(cx-4,19),(cx+3,19)): px(im, x, y, (250,214,120))
    for y in range(32, 35):  # 아래 짧은 금 고리 + 술
        px(im, cx-1, y, G); px(im, cx, y, GD)
    for x in range(cx-2, cx+2): px(im, x, 35, G if x < cx else GD)
    for x in range(cx-3, cx+3):
        for y in range(36, 44 + (x % 2)):
            px(im, x, y, PL if x == cx-2 else PD if x >= cx+1 else P)
    outline(im, (60,14,30)); return im

v4().save(sys.argv[1])
