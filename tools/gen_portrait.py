# 무료 Hugging Face Space(FLUX.1-schnell)로 장수 초상 시안을 만든다.
#   python gen_portrait.py 이름 "영문 프롬프트" [seed]
import sys, shutil, pathlib
from gradio_client import Client
name, prompt = sys.argv[1], sys.argv[2]
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 0
STYLE = (", half-body portrait facing slightly left, centered, classical oil painting, painterly brushwork, "
         "dramatic chiaroscuro lighting, dark smoky brown background, rich detail, dignified heroic mood, "
         "no text, no watermark")
c = Client("black-forest-labs/FLUX.1-schnell")
res = c.predict(prompt=prompt + STYLE, seed=seed, randomize_seed=(seed == 0), width=768, height=1024,
                num_inference_steps=4, api_name="/infer")
img = res[0] if isinstance(res, (list, tuple)) else res
out = pathlib.Path(__file__).resolve().parent.parent / "art_src" / f"{name}.webp"
shutil.copy(img, out); print(out, res[1] if isinstance(res, (list, tuple)) else "")
