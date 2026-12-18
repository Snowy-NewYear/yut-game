# 로비 "빠른 대전" 버튼 그림 만들기: 크림색 버튼 그림(public/lobby/button.png)을 그대로 두고 판 안쪽 색만 주황으로 바꾼다
# (사용자 피드백 2026-12-18: "빠른 대전 버튼 배경 수정". 예전에는 코드로 그린 납작한 주황 판이라 다른 버튼과 그림체가 달랐다)
# 실행: python3 scripts/make-main-button.py → public/lobby/button-main.png
from PIL import Image

src = Image.open('public/lobby/button.png').convert('RGBA')
px = src.load()
# 크림색 판(밝은 것 → 어두운 것) → 주황색 판 (윷 던지기 버튼 색 #d9542b 둘레)
FILL = {
    (253, 244, 220): (241, 122, 74),
    (251, 238, 211): (236, 112, 64),
    (250, 234, 199): (229, 101, 55),
    (246, 227, 189): (221, 90, 46),
    (243, 221, 178): (211, 79, 38),
}
CLOUD = (246, 150, 100)  # 판 안 구름 무늬: 주황 판 위에서 연하게
w, h = src.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        if (r, g, b) in FILL and a:
            px[x, y] = (*FILL[(r, g, b)], a)
        # 구름 무늬 선은 테두리와 같은 색이라, 판 안쪽에 있는 것만 바꾼다
        elif (r, g, b) == (235, 190, 111) and 16 <= x < w - 16 and 18 <= y < h - 16:
            px[x, y] = (*CLOUD, a)
src.save('public/lobby/button-main.png')
