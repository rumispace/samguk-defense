#!/bin/bash
# 게임을 인터넷(GitHub Pages)에 올린다.
# 배포 번호를 올려 두면 휴대폰은 다음에 열 때 자동으로 새 버전을 받는다.
#   bash deploy.sh "바꾼 내용 한 줄"
cd "$(dirname "$0")"
# 유비야 장가가자: 게임에 필요한 파일만 yubi/ 에 모아 올린다 (작업 파일이 있는 love/ 는 올리지 않는다)
mkdir -p yubi/bgm yubi/op
cp love/index_web.html yubi/index.html; cp love/voice.js yubi/voice.js
cp love/app/* yubi/
for f in $(grep -oE '"(bgm|op)/[^"?]+' love/index_web.html | tr -d '"' | sort -u); do ffmpeg -v error -y -i "love/$f" -map_metadata -1 -c copy "yubi/$f"; done
# 액션쾌감! 삼국어택!: 조립된 게임 하나와 아이콘·음악만 attack/ 에 모아 올린다 (작업 파일이 있는 musou/ 는 올리지 않는다)
mkdir -p attack/bgm
cp musou/index.html attack/index.html; cp musou/app/* attack/
rm -f attack/bgm/*.mp3; cp musou/bgm/*.mp3 attack/bgm/ 2>/dev/null
# 좌파우파 삼국지: 조립된 게임 하나와 아이콘만 jangbi/ 에 모아 올린다. 음악은 attack/bgm 을 같이 쓴다 (작업 파일은 duel/)
mkdir -p jangbi; cp duel/index.html jangbi/index.html; cp duel/app/* jangbi/
date +'{"v":"%Y%m%d%H%M%S"}' > version.json
git add -A
git commit -q -m "${1:-게임 업데이트}" || true
git push -q origin main || { echo "  올리기 실패: gh auth status 를 확인하세요"; exit 1; }
echo ""
echo "  올렸어요: https://rumispace.github.io/samguk-defense/"
echo "  유비야 장가가자: https://rumispace.github.io/samguk-defense/yubi/"
echo "  액션쾌감! 삼국어택!: https://rumispace.github.io/samguk-defense/attack/"
echo "  좌파우파 삼국지: https://rumispace.github.io/samguk-defense/jangbi/"
echo "  (1~2분 뒤 반영돼요)"
