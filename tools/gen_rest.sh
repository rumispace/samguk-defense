#!/bin/bash
# portrait_prompts.md 표에 있는 장수 중 아직 art_src 에 없는 것만 만든다 (무료 한도: 하루 몇 장)
cd "$(dirname "$0")"
PY=/Users/hyunjookang/Downloads/subpipe/out_bacchus/ai_test/.venv/bin/python
grep '^| [a-z]*_a ' portrait_prompts.md | while IFS='|' read -r _ key who prompt _; do
  key=$(echo $key); prompt=$(echo "$prompt" | sed 's/^ *//;s/ *$//')
  ls ../art_src/${key}.* >/dev/null 2>&1 && continue
  echo "▶ $who ($key)"; $PY gen_portrait.py "$key" "$prompt" 2>&1 | tail -1
done
