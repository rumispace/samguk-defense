# 받은 그림(art_src/td3/inbox) → 배경 지우고 한 명씩 잘라 art_src/td3/gen → 그다음 build.py 가 게임에 넣는다
import os, sys, json, unicodedata
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from td_art import keyout
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); B=os.environ.get('ART3', R+'/art_src/td3'); IN,GEN=B+'/inbox',B+'/gen'
# 이름: (가로 칸, 세로 칸, 게임 이름들, 기준 키 px). 세로 2칸이면 윗줄=서기/걷기1, 아랫줄=공격/걷기2
SHEET={'아군1':(4,2,['hero_liubei','hero_guanyu','hero_zhangfei','hero_sol'],340),'아군2':(2,2,['hero_zhaoyun','hero_sol'],360),
 '마을사람':(3,1,['hero_merchant','hero_teacher','hero_officer'],360),
 '적1':(4,2,['enemy_grunt','enemy_shield','enemy_archer','enemy_taoist'],220),'적2':(4,2,['enemy_rider','boss_bandit','boss_zhangbao','boss_lubu'],360)}
MAP={'마을':'map_village','산':'map_mountain','협곡':'map_pass','눈성':'map_castle','빈마을':'scene_road','복숭아밭':'scene_peach','폐허':'scene_ruin','산길':'scene_mount','성앞':'scene_castle','모닥불':'scene_camp'}
def face(im,k):
    """전신 그림에서 머리만 잘라 대사창 초상을 만든다"""
    a=np.asarray(im); h=int(a.shape[0]*(.44 if k=='lubu' else .56)); hx=int(np.median(np.nonzero(a[int(h*.3):int(h*.75),:,3]>60)[1])); yy,xx=np.mgrid[0:256,0:256]; t=np.clip(np.hypot(xx-128,yy-110)/190,0,1)[...,None]
    bg=Image.fromarray((np.array([206,164,104])*(1-t)+np.array([96,62,36])*t).astype(np.uint8)).convert('RGBA'); bg.alpha_composite(im.crop((hx-h//2,-int(h*.05),hx-h//2+h,h-int(h*.05))).resize((256,256),Image.LANCZOS)); save(bg.convert('RGB'),'card_'+k)
def label(m):
    L=np.zeros(m.shape,int); n=0
    for y,x in zip(*np.nonzero(m)):
        if L[y,x]: continue
        n+=1; st=[(y,x)]; L[y,x]=n
        while st:
            a,b=st.pop()
            for c,d in((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                if 0<=c<m.shape[0] and 0<=d<m.shape[1] and m[c,d] and not L[c,d]: L[c,d]=n; st.append((c,d))
    return L,n
def cells(im,cx,cy):
    """덩어리째 잘라 칸에 나눈다. 무기가 옆 칸으로 조금 넘어가도 잘리지 않는다"""
    A=np.asarray(im.getchannel('A')); f=max(1,im.width//200); s=(A[::f,::f]>40); L,n=label(s); own=np.zeros(n+1,int)-1; h,w=s.shape
    for i in range(1,n+1):
        ys,xs=np.nonzero(L==i)
        if len(ys)<6: continue
        if xs.max()-xs.min()>w/cx*1.7 or ys.max()-ys.min()>h/cy*1.55: print('   ! 두 명이 붙어 있어 칸 선에서 자름'); own[i]=-2; continue
        own[i]=min(cy-1,int(ys.mean()/h*cy))*cx+min(cx-1,int(xs.mean()/w*cx))
    yy,xx=np.mgrid[0:h,0:w]; grid=np.minimum(cy-1,yy*cy//h)*cx+np.minimum(cx-1,xx*cx//w); C=own[L]; C=np.where(C==-2,grid,C); C[L==0]=-1
    big=np.asarray(Image.fromarray((C+2).astype(np.uint8)).resize((w*f,h*f),0)); big=np.pad(big,((0,max(0,im.height-h*f)),(0,max(0,im.width-w*f))),mode='edge')[:im.height,:im.width]
    out=[]
    for c in range(cx*cy):
        m=(big==c+2); m=m|np.roll(m,f,0)|np.roll(m,-f,0)|np.roll(m,f,1)|np.roll(m,-f,1); m&=(big==c+2)|(big==1)
        a=np.asarray(im).copy(); a[...,3]=np.where(m,a[...,3],0); ys,xs=np.nonzero(a[...,3]>40)
        if len(ys)<50: print('   ! 빈 칸',c+1); out.append(None); continue
        a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]; lo=a[int(a.shape[0]*.78):,:,3]>40; ax=int(np.nonzero(lo)[1].mean()); r=max(ax,a.shape[1]-ax)
        p=Image.new('RGBA',(2*r,a.shape[0])); p.paste(Image.fromarray(a),(r-ax,0)); out.append(p)      # 발이 가운데 오도록
    return out
def save(im,n,q=86): im.save(f'{GEN}/{n}.webp','WEBP',quality=q,method=4)
def main():
    os.makedirs(GEN,exist_ok=True); mp=GEN+'/meta.json'; meta=json.load(open(mp)) if os.path.exists(mp) else {}
    for fn in sorted(os.listdir(IN)):
        b,e=os.path.splitext(unicodedata.normalize('NFC',fn)); b=b.replace(' ','')
        if e.lower() not in('.png','.jpg','.jpeg','.webp'): continue
        im=Image.open(f'{IN}/{fn}')
        if b in MAP: s=max(1600/im.width,900/im.height); t=im.convert('RGB').resize((round(im.width*s),round(im.height*s)),Image.LANCZOS); x,y=(t.width-1600)//2,(t.height-900)//2; save(t.crop((x,y,x+1600,y+900)),MAP[b],80); print(b,'→ 배경')
        elif b in SHEET:
            cx,cy,ks,H=SHEET[b]; one=b=='마을사람'; cs=cells(keyout(im),cx,cy); print(b,'→',len(ks),'명')
            for i,k in enumerate(ks):
                pair=[cs[i]] if one else [cs[i],cs[i+cx]]
                if pair[0] is None: continue
                base=pair[0].height
                if k!='enemy_rider': face(pair[0],k.split('_')[1])
                for j,p in enumerate(pair):
                    if p is None: continue
                    z=H/base; q=p.resize((max(1,round(p.width*z)),max(1,round(p.height*z))),Image.LANCZOS); save(q,f'{k}_{j}'); meta[f'{k}_{j}']=round(p.height/base,3)
                    if k=='enemy_grunt':   # 종이 병사 = 졸개를 하얗게
                        a=np.asarray(q).astype(float); g=a[...,:3].mean(2,keepdims=True); a[...,:3]=np.clip(120+g*.62,0,250)*np.array([1,.985,.94]); save(Image.fromarray(a.astype(np.uint8)),f'enemy_paper_{j}'); meta[f'enemy_paper_{j}']=meta[f'{k}_{j}']
        else: print('   (모르는 이름이라 건너뜀)',fn)
    json.dump(meta,open(mp,'w'))
if __name__=='__main__': main()
