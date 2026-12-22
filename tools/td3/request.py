# 제미나이 요청서(복사 단추 달린 한 장짜리) 만들기 → art_src/td3/그림_요청서.html
import base64, html, io, os
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); A=R+'/art_src/td3/첨부/'
Image.open(R+'/art_src/mockup/story_01.webp').convert('RGB').save(A+'이야기초안.png')
def th(n): im=Image.open(A+n+'.png').convert('RGB'); im.thumbnail((420,240)); b=io.BytesIO(); im.save(b,'JPEG',quality=80); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
KEY='배경은 단색 자홍색(#FF00FF) 하나로 칠하고, 그림자·바닥·글자·칸 선은 넣지 마세요. 인물끼리 겹치지 않게 사이를 넉넉히 띄우고, 머리부터 발끝과 무기 끝까지 모두 화면 안에 들어오게 하세요.'
STY='첨부한 이야기 화면의 인물들과 똑같은 그림체(굵은 갈색 외곽선, 큰 머리의 2.5등신, 부드러운 채색)로 그려 주세요.'
FIELD='첫 번째 그림은 게임 지도의 길 밑그림이고, 두 번째 그림은 원하는 그림체입니다. 밑그림을 두 번째 그림체의 디펜스 게임 전장으로 다시 그려 주세요. 위에서 비스듬히 내려다본 모습입니다. 흙길의 위치·굽은 모양·굵기, 나무 다리, 냇물, 오른쪽 문의 자리는 밑그림과 정확히 똑같이 지켜 주세요. 회색 타원은 장수가 설 자리이니 같은 자리에 납작한 돌 발판으로 그리고, 그 위에는 아무것도 두지 마세요. 발판을 둘러싼 초록 동그라미들은 나무이고, 불룩한 곳은 낮은 언덕입니다. {x} 사람·말·글자·단추는 넣지 마세요. 가로 16:9.'
L=[('먼저 두 장','이 두 장만 주셔도 전투 화면이 크게 달라집니다.',[
 ('마을 전장','마을',['밑그림_마을','이야기초안'],FIELD.format(x='봄날의 마을 어귀입니다. 풀밭과 분홍 꽃나무, 오른쪽에는 나무 울타리와 초가집들이 있습니다.')),
 ('적 네 종류','적1',['이야기초안'],STY+' 머리에 누런 수건을 두른 황건적 네 명을 그립니다. 가로 4칸, 세로 2줄입니다. 윗줄은 왼쪽부터 ①창을 든 졸개 ②큰 나무 방패를 든 병사 ③활을 든 궁병 ④누런 두건에 보라색 도포를 입고 지팡이를 든 도사. 아랫줄은 같은 네 명이 같은 순서와 같은 크기로, 반대쪽 발을 내디딘 걷는 모습입니다. 모두 오른쪽을 보고 걷습니다. '+KEY)]),
('그다음 여섯 장','순서는 상관없습니다. 되는 만큼만 주셔도 들어온 것부터 바뀝니다.',[
 ('기병과 적장','적2',['이야기초안'],STY+' 가로 4칸, 세로 2줄입니다. 윗줄은 왼쪽부터 ①누런 수건을 두르고 말을 탄 황건적 기병 ②덩치 크고 사나운 황건적 두목(큰 칼) ③누런 관에 보라색 도포를 입은 술법사 두목(지팡이) ④꿩 깃털 관과 붉은 망토, 방천화극을 들고 붉은 말을 탄 여포. 아랫줄은 같은 네 명이 같은 순서와 같은 크기로, 다음 걸음을 내디딘 모습입니다. 모두 오른쪽을 봅니다. '+KEY),
 ('조운과 자란 솔이','아군2',['이야기초안','얼굴'],STY+' 가로 2칸, 세로 2줄입니다. 왼쪽 칸은 두 번째 첨부 그림의 맨 오른쪽 인물인 은빛 갑옷의 젊은 장수 조운(긴 창), 오른쪽 칸은 이야기 화면의 아이가 열세 살쯤으로 자라 활을 든 모습입니다. 윗줄은 서 있는 자세, 아랫줄은 힘껏 공격하는 자세입니다. 모두 오른쪽을 봅니다. '+KEY),
 ('산 전장','산',['밑그림_산','이야기초안'],FIELD.format(x='가을 산입니다. 누런 풀과 단풍나무, 바위 절벽이 있고 오른쪽에는 나무 울타리와 군대 천막들이 있습니다.')),
 ('협곡 전장','협곡',['밑그림_협곡','이야기초안'],FIELD.format(x='비 오는 어두운 협곡입니다. 짙은 소나무와 바위가 있고 오른쪽에는 나무 울타리와 군대 천막들이 있습니다.')),
 ('눈 덮인 성','눈성',['밑그림_눈성','이야기초안'],FIELD.format(x='눈 덮인 겨울입니다. 하얀 나무들이 있고 오른쪽에는 오래된 돌 성벽과 망루, 성문이 있습니다.')),
 ('사람 없는 마을','빈마을',['이야기초안'],'이 그림에서 사람을 모두 지우고(망루 위의 사람도), 위쪽 제목 띠와 단추, 왼쪽 목표 띠, 아래 대사창과 모든 글자도 지워 주세요. 빈 자리는 주변의 집·울타리·풀밭·흙길로 자연스럽게 이어 주세요. 마을 문 간판의 글자는 「누상촌」으로 바꿔 주세요. 나머지 그림과 구도는 그대로 둡니다.')]),
('시간 되실 때','이야기 화면의 배경과 조연입니다.',[
 ('조연 세 명','마을사람',['이야기초안'],STY+' 가로로 세 명을 나란히 한 줄로 그립니다. 왼쪽부터 ①파란 두건을 쓴 인자한 말 장수(중년) ②흰 수염의 단정한 노학자 ③붉은 관복을 입은 거만한 관리. 모두 오른쪽을 봅니다. '+KEY)]
 +[(t,n,['이야기초안'],f'이 그림과 같은 그림체와 같은 눈높이로, 사람과 글자 없는 배경만 그려 주세요. {x} 아래쪽 절반은 인물이 설 수 있는 평평한 땅으로 비워 두세요. 가로 16:9.') for t,n,x in [('복숭아밭','복숭아밭','복숭아꽃이 활짝 핀 뒤뜰, 꽃잎이 흩날리는 봄날입니다.'),('불탄 집터','폐허','해 질 녘, 불에 타 기둥만 남은 초가집 몇 채가 있는 마을입니다. 연기가 옅게 오릅니다.'),('본영의 밤','모닥불','별이 뜬 밤, 군대 천막 사이의 빈터입니다. 모닥불은 그리지 마세요.')]])]
out=''; k=0
for t,d,items in L:
    out+=f'<h2>{t}</h2><p class=d>{d}</p>'
    for n,f,att,pr in items:
        k+=1; out+=f'<section><h3>{k}. {n}</h3><p class=a>제미나이에 첨부할 그림</p><div class=i>'+''.join(f'<figure><img src="{th(a)}" alt=""><figcaption>{a}.png</figcaption></figure>' for a in att)+f'</div><p class=t id=p{k}>{html.escape(pr)}</p><button onclick="cp({k},this)">문구 복사</button><span class=n>받은 그림 이름: <b>{f}</b></span></section>'
open(R+'/art_src/td3/그림_요청서.html','w',encoding='utf-8').write(f'''<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>천하수성 그림 요청서</title><style>
body{{font:18px/1.65 "Apple SD Gothic Neo",sans-serif;max-width:900px;margin:0 auto;padding:32px 20px 80px;background:#f6efe0;color:#33241a}}h1{{font-size:32px;margin:0 0 8px}}h2{{font-size:25px;margin:48px 0 4px}}h3{{margin:0 0 8px;font-size:21px}}.d{{margin:0 0 16px;color:#6b5540}}ol{{padding-left:24px}}code{{background:#e8dcc3;padding:2px 6px;border-radius:4px;word-break:break-all}}
section{{background:#fffaf0;border-radius:12px;padding:20px 22px;margin:0 0 18px}}.i{{display:flex;gap:14px;flex-wrap:wrap}}figure{{margin:0}}img{{height:150px;border-radius:6px;display:block}}figcaption,.a{{font-size:15px;color:#6b5540;margin:4px 0}}.t{{background:#f3e8d0;border-radius:8px;padding:14px 16px}}button{{font:700 17px "Apple SD Gothic Neo",sans-serif;background:#a8402c;color:#fff;border:0;border-radius:8px;padding:12px 22px;cursor:pointer}}button:focus-visible{{outline:3px solid #33241a}}.n{{margin-left:16px}}</style>
<h1>천하수성 그림 요청서</h1><ol><li>아래 폴더의 그림을 제미나이에 첨부합니다.<br><code>{A}</code></li><li>「문구 복사」를 눌러 제미나이에 붙여 넣습니다.</li><li>받은 그림을 채팅창에 올리거나, 적힌 이름으로 아래 폴더에 넣습니다.<br><code>{R}/art_src/td3/inbox/</code></li></ol>{out}
<script>function cp(k,b){{const s=document.getElementById('p'+k).textContent,ok=()=>{{b.textContent='복사했습니다';setTimeout(()=>b.textContent='문구 복사',1800)}},old=()=>{{const t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();document.execCommand('copy');t.remove();ok()}};navigator.clipboard?navigator.clipboard.writeText(s).then(ok,old):old()}}</script></html>'''); print('요청',k,'장')
