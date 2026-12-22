# 제미나이에 첨부할 그림 만들기: 길 밑그림 4장 + 얼굴 모음 + 시안  → art_src/td3/첨부/
import os, re, json, math
from PIL import Image, ImageDraw
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O=R+'/art_src/td3/첨부'
src=open(R+'/tools/td3/maps.js',encoding='utf-8').read(); K=1.5; W,H=1920,1080
def grab(m,k):
    b=src[src.index('  '+m+': {'):]; i=b.index(k+': [')+len(k)+2; d=0
    for j,c in enumerate(b[i:]):
        d+=(c=='[')-(c==']')
        if d==0: return json.loads(b[i:i+j+1].replace("'",'"'))
def cat(P,n=30):
    P=[P[0]]+P+[P[-1]]; o=[]
    for i in range(1,len(P)-2):
        a,b,c,e=P[i-1:i+3]
        for k in range(n):
            t=k/n; o.append(tuple(.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-e[j])*t*t+(-a[j]+3*b[j]-3*c[j]+e[j])*t**3) for j in (0,1)))
    return o+[P[-1]]
S=lambda P:[(x*K,y*K) for x,y in P]
def line(d,P,r,c):
    for x,y in P: d.ellipse([(x-r)*K,(y-r)*K,(x+r)*K,(y+r)*K],fill=c)
def guide(name,m,ground,fort):
    im=Image.new('RGB',(W,H),ground); d=ImageDraw.Draw(im); dark=tuple(int(c*.86) for c in ground)
    for P in grab(m,'gorge')+grab(m,'cliff'): d.polygon(S(P),fill=(72,72,74))
    path=cat(grab(m,'ctrl')); pads=grab(m,'pads')
    for x,y,t in pads:
        if t=='hill': d.ellipse([(x-95)*K,(y-42)*K,(x+95)*K,(y+56)*K],fill=(134,118,84)); d.ellipse([(x-82)*K,(y-44)*K,(x+82)*K,(y+34)*K],fill=tuple(min(255,c+18) for c in ground))
    line(d,cat(grab(m,'stream')),15,(86,150,190))
    line(d,path,45,(140,108,70)); line(d,path,37,(216,186,132))
    b=grab(m,'stream'); br=re.search(m+r': \{.*?br: \[(\d+), (\d+)\]',src,re.S); x,y=map(int,br.groups()); i=min(range(len(path)),key=lambda q:math.dist(path[q],(x,y))); p,q=path[i-3],path[i+3]; a=math.atan2(q[1]-p[1],q[0]-p[0]); u,v=(math.cos(a),math.sin(a)),(-math.sin(a),math.cos(a))
    d.polygon(S([(x+u[0]*s*40+v[0]*w*48,y+u[1]*s*40+v[1]*w*48) for s,w in((-1,-1),(1,-1),(1,1),(-1,1))]),fill=(116,78,44))
    for x,y,t in pads:
        if t=='forest':
            for dx,dy in((-70,-6),(-52,-42),(-18,-58),(20,-58),(54,-42),(72,-6)): d.ellipse([(x+dx-22)*K,(y+dy-26)*K,(x+dx+22)*K,(y+dy+18)*K],fill=(58,92,52))
        d.ellipse([(x-46)*K,(y-27)*K,(x+46)*K,(y+27)*K],fill=(206,200,184),outline=(120,112,96),width=5)
    if fort=='castle':
        d.rectangle([1060*K,90*K,W,610*K],fill=(120,114,102)); d.rectangle([1060*K,90*K,1122*K,610*K],fill=(168,160,142))
        for y in(150,556): d.rectangle([1046*K,(y-60)*K,1136*K,(y+26)*K],fill=(70,76,90))
        for y in(210,480): d.rectangle([1150*K,(y-44)*K,1250*K,(y+34)*K],fill=(150,60,50))
    else:
        d.rectangle([1072*K,90*K,W,610*K],fill=(172,150,100)); d.rectangle([1060*K,90*K,1082*K,610*K],fill=(110,76,42))
        for y in(180,330,490): d.polygon(S([(1140,y+34),(1200,y-46),(1260,y+34)]),fill=(196,160,92) if fort=='village' else (226,214,180))
    d.rectangle([1052*K,350*K,1128*K,446*K],fill=(92,58,32))
    im.save(f'{O}/{name}.png'); print(name)
guide('밑그림_마을','village',(140,168,92),'village'); guide('밑그림_산','mountain',(168,146,88),'camp')
guide('밑그림_협곡','pass',(118,128,104),'camp'); guide('밑그림_눈성','village',(196,204,204),'castle')
g=R+'/art_src/td/gen/'; im=Image.new('RGB',(2080,560),(40,32,24))
for i,n in enumerate(['lord_liubei','card_guanyu','card_zhangfei','card_zhaoyun']):
    a=Image.open(g+n+'.webp').convert('RGB'); s=500/a.height; a=a.resize((round(a.width*s),500),Image.LANCZOS); a=a.crop(((a.width-490)//2,0,(a.width+490)//2,500)); im.paste(a,(20+i*515,30))
im.save(O+'/얼굴.png'); Image.open(R+'/art_src/mockup/gemini_01.webp').convert('RGB').save(O+'/시안.png'); print('얼굴·시안')
