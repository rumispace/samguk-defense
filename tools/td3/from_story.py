# 사용자 시나리오 초안(art_src/mockup/story_01.webp)에서 오린 인물(art_src/td3/cut) → 게임 그림(gen)
import os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); C,G=R+'/art_src/td3/cut/',R+'/art_src/td3/gen/'
CUT={'guanyu':[[(628,300),(795,40),(795,556),(772,548),(724,520),(692,490),(678,452),(640,405)],[(796,575),(786,602),(750,606),(728,640),(728,815),(796,815)]],
     'zhangfei':[[(0,412),(48,416),(78,438),(84,478),(120,508),(150,524),(168,535),(172,572),(150,577),(0,660)]],'neighbor':[[(0,0),(170,0),(125,66),(0,90)]]}
FLIP={'elder','sol','militia','neighbor'}; NAME={'sol':['solkid','sol']}
mp=G+'meta.json'; meta=json.load(open(mp)) if os.path.exists(mp) else {}
def clean(n):
    im=Image.open(C+n+'.png').convert('RGBA'); a=im.getchannel('A'); d=ImageDraw.Draw(a)
    for p in CUT.get(n,[]): d.polygon(p,fill=0)
    im.putalpha(a); return im
if __name__=='__main__':
    for n in('liubei','guanyu','zhangfei','elder','sol','militia','neighbor'):
        im=clean(n); im=im.transpose(Image.FLIP_LEFT_RIGHT) if n in FLIP else im; a=np.asarray(im); ys,xs=np.nonzero(a[...,3]>60); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
        lo=a[int(a.shape[0]*.86):,:,3]>60; ax=int(np.median(np.nonzero(lo)[1])); 
        if n=='zhangfei': ax=int(a.shape[1]*.41)
        r=max(ax,a.shape[1]-ax); p=Image.new('RGBA',(2*r,a.shape[0])); p.paste(Image.fromarray(a),(r-ax,0)); s=360/p.height; q=p.resize((round(p.width*s),360),Image.LANCZOS)
        # 초상: 머리 부분을 따뜻한 바탕 위에
        h=int(a.shape[0]*.56); hx=int({'guanyu':.5,'zhangfei':.45,'militia':.42}.get(n,.5)*a.shape[1]) if n in('guanyu','zhangfei','militia') else int(np.median(np.nonzero(a[int(h*.3):int(h*.75),:,3]>60)[1]))
        yy,xx=np.mgrid[0:256,0:256]; t=np.clip(np.hypot(xx-128,yy-110)/190,0,1)[...,None]; bg=Image.fromarray((np.array([206,164,104])*(1-t)+np.array([96,62,36])*t).astype(np.uint8)).convert('RGBA')
        f=Image.fromarray(a).crop((hx-h//2,-int(h*.05),hx-h//2+h,h-int(h*.05))).resize((256,256),Image.LANCZOS); bg.alpha_composite(f)
        for k in NAME.get(n,[n]):
            q.save(f'{G}hero_{k}_0.webp','WEBP',quality=88,method=4); meta[f'hero_{k}_0']=1; bg.convert('RGB').save(f'{G}card_{k}.webp','WEBP',quality=88,method=4)
    json.dump(meta,open(mp,'w'))
    # 배경: 인물·글자판 자리를 양옆 색으로 메우고 살짝 흐리게 (앞의 인물이 또렷해 보인다)
    im=Image.open(R+'/art_src/mockup/story_01.webp').convert('RGB'); M=Image.new('L',im.size,0); d=ImageDraw.Draw(M)
    for b in((0,12,612,114),(1056,10,1344,98),(0,208,272,268),(148,578,1200,756),(1196,604,1256,664)): d.rectangle(b,fill=255)
    for n,(x0,y0,z) in {'liubei':(130,280,3),'guanyu':(235,255,3),'zhangfei':(435,265,3),'elder':(880,300,3),'sol':(1040,365,3),'militia':(670,262,5),'neighbor':(788,278,5)}.items():
        a=Image.open(C+n+'.png').getchannel('A'); a=a.resize((a.width//z,a.height//z)).point(lambda v:255 if v>20 else 0); M.paste(255,(x0,y0),a)
    for b in((850,350,910,410),(585,268,625,312),(150,555,1150,592)): d.rectangle(b,fill=255)
    m=np.asarray(M.filter(ImageFilter.MaxFilter(13)))>0; a=np.asarray(im).astype(float); o=a.copy(); rng=np.random.default_rng(3); H,W=m.shape
    for y in range(H):
        x=0
        while x<W:
            if not m[y,x]: x+=1; continue
            e=x
            while e<W and m[y,e]: e+=1
            n=e-x; L=a[y,max(0,x-24):x]; Rr=a[y,e:e+24]; l=L.mean(0) if len(L) else Rr.mean(0); r=Rr.mean(0) if len(Rr) else l; t=np.linspace(0,1,n)[:,None]; t=t*t*(3-2*t); o[y,x:e]=l*(1-t)+r*t; x=e
    fill=Image.fromarray(np.clip(o,0,255).astype(np.uint8)); soft=fill.filter(ImageFilter.GaussianBlur(9)); mm=Image.fromarray((m*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5)); out=Image.composite(soft,fill,mm).filter(ImageFilter.GaussianBlur(1.1))
    # 지운 자리의 땅을 풀밭과 흙길로 다시 칠한다
    b=np.asarray(out).astype(float); yy,xx=np.mgrid[0:H,0:W]; e1=452+12*np.sin(xx/67)+7*np.sin(xx/23); e2=566+9*np.sin(xx/51); top=322
    noise=np.asarray(Image.fromarray((rng.random((H//6,W//6))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC)).astype(float)[...,None]/255-.5
    grass=np.array([150,172,86])+(yy[...,None]-top)/130*np.array([14,4,2])+noise*20; dirt=np.array([214,180,124])+noise*16; ga=np.where((yy<e1)[...,None],grass,np.where((yy<e2)[...,None],dirt,np.array([132,152,74])+noise*18))
    g=Image.fromarray(np.clip(ga,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6)); d=ImageDraw.Draw(g)
    for _ in range(330):
        x,y=rng.integers(120,1150),rng.integers(330,470)
        if y<452+12*np.sin(x/67)+7*np.sin(x/23)-6:
            for k in(-3,0,3): d.line([(x+k,y),(x+k*2,y-rng.integers(5,10))],fill=(116,142,64),width=2)
    for _ in range(26): x,y=rng.integers(140,1140),rng.integers(475,555); r=rng.integers(3,9); d.ellipse([x-r,y-r*.45,x+r,y+r*.45],fill=(176,142,96))
    w=Image.fromarray(((m&(yy>top)&(yy<760)&(xx>105)&(xx<1185))*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(7)); out=Image.composite(g,out,w)
    d=ImageDraw.Draw(out); from PIL import ImageFont
    d.rounded_rectangle([1031,172,1114,206],4,fill=(150,104,62)); d.text((1072,189),'누상촌',font=ImageFont.truetype('/System/Library/Fonts/AppleSDGothicNeo.ttc',24,index=6),fill=(62,36,18),anchor='mm')
    out.resize((1280,720),Image.LANCZOS).save(G+'scene_road.webp','WEBP',quality=84,method=4); print('인물 8, 배경 1')
