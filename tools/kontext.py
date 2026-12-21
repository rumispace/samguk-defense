# 무료 Hugging Face Space(FLUX.1-Kontext-dev)로 그림을 고친다 (그림 + 지시문 → 새 그림)
#   python kontext.py 입력그림 출력이름 "영문 지시문" [seed] [steps]
import sys, shutil, pathlib
from gradio_client import Client, handle_file
src, name, prompt = sys.argv[1], sys.argv[2], sys.argv[3]
seed = int(sys.argv[4]) if len(sys.argv) > 4 else 0
steps = int(sys.argv[5]) if len(sys.argv) > 5 else 28
tok = pathlib.Path.home() / ".cache/huggingface/token"
c = Client("black-forest-labs/FLUX.1-Kontext-Dev", token=tok.read_text().strip() if tok.exists() else None)
res = c.predict(input_image=handle_file(src), prompt=prompt, seed=seed, randomize_seed=(seed == 0), guidance_scale=2.5, steps=steps, api_name="/infer")
img = res[0]["path"] if isinstance(res[0], dict) else res[0]
out = pathlib.Path(__file__).resolve().parent.parent / "art_src" / "td" / "gen" / f"{name}.webp"
out.parent.mkdir(parents=True, exist_ok=True)
shutil.copy(img, out); print(out, res[1])
