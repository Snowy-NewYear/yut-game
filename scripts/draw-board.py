# 윷판 그림(public/game/board.png)을 처음부터 새로 그린다. 실행: python3 scripts/draw-board.py (Pillow 필요)
# 크기 431x226, 원근과 칸 자리는 src/ui/boardLayout.js의 좌표를 그대로 따른다. 가운데 칸은 빨강, 바깥 모서리 4칸은 초록.
import re, sys, math, os
from PIL import Image, ImageDraw
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'public/game')
W,H=431,226
js=open(os.path.join(ROOT,'src/ui/boardLayout.js')).read()
P={int(k):(round(int(x)/2),round(int(y)/2)) for k,x,y in re.findall(r'(\d+): \{ x: (\d+), y: (\d+) \}',js)}
depth=lambda y:(0.82+0.3*min(1,max(0,(y*2-53)/300)))/1.12

# ── 판 모양: 위가 좁은 사다리꼴, 모서리는 둥글게 ──
TOP,BOT=9,205           # 윗면의 위·아래 끝
TL,TR=101,330+15        # 위쪽 왼·오른 끝 x
BL,BR=1,430             # 아래쪽 왼·오른 끝 x
R=12                    # 모서리 둥글기
def edges(poly):
    return [(poly[i],poly[(i+1)%len(poly)]) for i in range(len(poly))]
def seg_dist(p,a,b):
    ax,ay=a; bx,by=b; dx,dy=bx-ax,by-ay
    t=max(0,min(1,((p[0]-ax)*dx+(p[1]-ay)*dy)/(dx*dx+dy*dy)))
    return math.hypot(p[0]-ax-t*dx,p[1]-ay-t*dy)
def inside(p,poly):
    # 볼록 다각형(시계 방향) 안쪽인지
    for a,b in edges(poly):
        if (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])<0: return False
    return True
def shrink(poly,r):
    # 각 변을 안쪽으로 r만큼 민 다각형
    lines=[]
    for a,b in edges(poly):
        dx,dy=b[0]-a[0],b[1]-a[1]; L=math.hypot(dx,dy); nx,ny=-dy/L,dx/L
        lines.append(((a[0]+nx*r,a[1]+ny*r),(dx,dy)))
    out=[]
    for i in range(len(lines)):
        (p1,d1),(p2,d2)=lines[i-1],lines[i]
        den=d1[0]*d2[1]-d1[1]*d2[0]
        t=((p2[0]-p1[0])*d2[1]-(p2[1]-p1[1])*d2[0])/den
        out.append((p1[0]+d1[0]*t,p1[1]+d1[1]*t))
    return out
OUTER=[(TL,TOP),(TR,TOP),(BR,BOT),(BL,BOT)]
CORE=shrink(OUTER,R)
def sdf(p,dy=0):
    q=(p[0],p[1]-dy)
    d=min(seg_dist(q,a,b) for a,b in edges(CORE))
    return (-d if inside(q,CORE) else d)-R   # 0 = 판 가장자리, 음수 = 안쪽

img=Image.new('RGBA',(W,H)); px=img.load()
C=dict(out=(40,10,8),face=(84,38,39),faceDark=(62,26,28),faceLine=(36,9,12),
       rim=(222,114,70),rimHi=(240,140,90),rimLight=(255,185,125),rimIn=(66,22,12),
       surf=(254,214,180),surfHi=(255,238,206))
DEPTH=16  # 판 두께(앞면 높이)
for y in range(H):
    for x in range(W):
        p=(x+.5,y+.5)
        d=sdf(p)
        k=0.62+0.38*min(1,max(0,(y-TOP)/(BOT-TOP)))   # 원근: 뒤쪽 테두리는 얇게
        d=d/k if d<0 else d
        if d<=0:
            if d>-1.2: c=C['out']
            elif d>-2.4: c=C['rimLight']
            elif d>-4.5: c=C['rimHi']
            elif d>-10: c=C['rim']
            elif d>-12.2: c=C['rimIn']
            elif d>-14: c=C['surfHi']
            else: c=C['surf']
            px[x,y]=c+(255,)
        else:
            # 앞면(두께): 판을 아래로 밀어낸 자리
            dd=sdf(p,DEPTH)
            if dd<=0 and y>TOP+20:
                if dd>-1.2 or y>=BOT+DEPTH-1: c=C['faceLine']
                elif y>BOT+DEPTH-5: c=C['faceDark']
                else: c=C['face']
                px[x,y]=c+(255,)
# 윗면과 앞면 사이 경계선
for y in range(H):
    for x in range(W):
        if px[x,y][3] and px[x,y][:3] in (C['face'],C['faceDark']) and y>0 and px[x,y-1][:3] not in (C['face'],C['faceDark'],C['faceLine']):
            px[x,y]=C['faceLine']+(255,)

d=ImageDraw.Draw(img)
# ── 선 ──
segs=[(i,i+1) for i in range(19)]+[(19,0),(5,20),(20,21),(21,22),(22,23),(23,24),(24,15),(10,25),(25,26),(26,22),(22,27),(27,28),(28,0)]
for a,b in segs: d.line([P[a],P[b]],fill=(96,40,26),width=5)
for a,b in segs: d.line([P[a],P[b]],fill=(38,6,2),width=3)

# ── 칸 ──
CREAM=((255,250,230),(254,222,190),(236,152,128))
GREEN=((150,212,120),(76,156,68),(40,100,44))
RED=((250,140,112),(206,52,44),(132,24,24))
def spot(cx,cy,rx,ry,ramp):
    hi,main,sh=ramp; o=1.6
    box=lambda r1,r2,dy=0:[round(cx-r1),round(cy-r2+dy),round(cx+r1),round(cy+r2+dy)]
    d.ellipse(box(rx+o,ry+o,0.6),fill=(25,2,0))       # 테두리 (아래쪽이 살짝 두껍게)
    d.ellipse(box(rx,ry),fill=sh)                       # 아래쪽 그림자
    d.ellipse(box(rx,ry-1.5,-1.5),fill=hi)              # 위쪽 밝은 테
    d.ellipse(box(rx-1.2,ry-2.6,-0.9),fill=main)        # 본색
for k,(cx,cy) in P.items():
    s=depth(cy)
    big=k in (0,5,10,15,22)
    rx,ry=(13.5*s,10.5*s) if big else (10.5*s,8.2*s)
    spot(cx,cy,rx,ry,RED if k==22 else GREEN if big else CREAM)

# ── 눈: 뒤쪽 테두리 위와 앞 양 모서리 ──
for x in range(W):
    for y in range(H):
        if not px[x,y][3]: continue
        dd=sdf((x+.5,y+.5))
        top=TOP+3.5+1.6*math.sin(x/7.3)+1.2*math.sin(x/3.1)
        if y<top and dd>-7:
            px[x,y]=((255,253,254) if y<top-1.6 else (214,176,236))+(255,)
# 앞 양 모서리에 쌓인 눈 더미 (둥근 언덕 모양, 아래쪽은 보라빛 그늘)
for cx,cy,rx,ry in [(12,203,15,9),(419,203,15,9)]:
    for y in range(int(cy-ry)-1,int(cy)+3):
        for x in range(int(cx-rx)-1,int(cx+rx)+2):
            if not(0<=x<W and 0<=y<H): continue
            e=((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2
            if e<=1 and (px[x,y][3] or (y<cy and px[x,min(H-1,int(cy)+3)][3])):
                if e>0.78: c=(40,10,8)
                elif y>cy-1.5: c=(214,176,236)
                else: c=(255,253,254)
                px[x,y]=c+(255,)

img.save(f'{OUT}/board.png')
