# 윷놀이 로비 이름표 아래 매듭 술 도트 그림 → public/lobby/nameplate-tassel.png (11×32칸, 화면에는 2배)
# 위 고리(이름표 뒤에 걸림) → 동그란 매듭 → 노랑·초록 띠 → 두 가닥으로 갈라진 끈, 끝에 빨강·노랑 띠
# (사용자 피드백 2026-12-19: "술 같은 느낌이 안 들어", 보내 준 주황 매듭 끈 그림을 따라 그렸다)
# 실행: python3 scripts/make-nameplate-tassel.py public/lobby/nameplate-tassel.png
# 글자 한 칸 = 도트 한 칸. O 주황, L 밝은 주황, D 진한 주황(그늘), k 매듭 윤곽, Y 노랑, G 연두, R 빨강
from PIL import Image
import sys

C = {'O': (240, 128, 56), 'L': (255, 182, 112), 'D': (176, 72, 32), 'k': (96, 34, 20), 'Y': (250, 226, 74), 'G': (176, 210, 60), 'R': (214, 46, 40)}
A = [
"....OOD....",
"...O...D...",
"...O...D...",
"...O...D...",
"...O...D...",
"...O...D...",
"....O.D....",
"....OOD....",
"...kOOOk...",
"..kLOOODk..",
"..kOLODOk..",
"..kOODODk..",
"..kODOODk..",
"...kDDDk...",
"....ODD....",
"....YYY....",
"....GGG....",
"....YYY....",
"....ODD....",
"...OD.OD...",
"...OD.OD...",
"...OD.OD...",
"...OD..OD..",
"..OD...OD..",
"..OD...OD..",
"..OD...OD..",
"..RR...RR..",
"..YY...YY..",
"..RR...RR..",
"..OD...OD..",
"..OD...OD..",
"..D.....D..",
]
im = Image.new('RGBA', (len(A[0]), len(A)), (0, 0, 0, 0))
for y, row in enumerate(A):
    for x, ch in enumerate(row):
        if ch in C:
            im.putpixel((x, y), C[ch] + (255,))
im.save(sys.argv[1])
