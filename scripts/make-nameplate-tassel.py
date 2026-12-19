# 윷놀이 로비 이름표 아래 술 도트 그림 → public/lobby/nameplate-tassel.png (12×15칸, 화면에는 2배)
# 원래 술 그림의 모양·색을 그대로 두고, 가장자리에 섞여 있던 보라·회색 얼룩 점만 진한 빨강 테두리로 정리했다
# (사용자 피드백 2026-12-19: "원본 술이랑 최대한 비슷하게")
# 실행: python3 scripts/make-nameplate-tassel.py public/lobby/nameplate-tassel.png
# 글자 한 칸 = 도트 한 칸. b 빨강, c 진한 빨강, h 가장 진한 색, e 밝은 금색, f 금색
from PIL import Image
import sys

C = {'b': (193, 61, 35), 'c': (108, 29, 35), 'h': (52, 6, 32), 'e': (254, 247, 172), 'f': (241, 180, 107)}
A = [
    '...cbc......',
    '...cbc......',
    '...cbc......',
    '...bebc.....',
    '...cbbc.....',
    '...bbbc.....',
    '..cefbc.....',
    '..befbbc....',
    '..bfbbbc....',
    '..bbbbbc....',
    '.cbbbbbc....',
    '.cbbbbbc....',
    '.cbbbbbc....',
    '.cbbbbcc....',
    '..hcccc.....',
]
im = Image.new('RGBA', (len(A[0]), len(A)), (0, 0, 0, 0))
for y, row in enumerate(A):
    for x, ch in enumerate(row):
        if ch in C:
            im.putpixel((x, y), C[ch] + (255,))
im.save(sys.argv[1])
