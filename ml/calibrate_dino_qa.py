from __future__ import annotations
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
from backend.tools.image_normalise import normalise_bag_photo

def main():
    golden_imgs = sorted((ROOT / "data/qa/golden").glob("*.jpg"))
    defect_imgs = sorted((ROOT / "data/qa/defective").glob("*.jpg"))
    if not golden_imgs:
        print("Place 10 golden photos in data/qa/golden/*.jpg and 10 defective in data/qa/defective/*.jpg first.")
        return
    import torch
    from transformers import AutoImageProcessor, AutoModel
    proc = AutoImageProcessor.from_pretrained("facebook/dinov2-base")
    model = AutoModel.from_pretrained("facebook/dinov2-base").eval()

    def embed(img_path: Path):
        res = normalise_bag_photo(img_path, out_dir=ROOT / "data/qa/normalised")
        target = Path(res["normalised_path"]) if res.get("normalised_path") else img_path
        im = Image.open(target).convert("RGB")
        inp = proc(images=im, return_tensors="pt")
        with torch.no_grad():
            feat = model(**inp).last_hidden_state[:, 0]
            feat = feat / feat.norm(dim=-1, keepdim=True)
        return feat.squeeze(0).numpy(), res

    g_vecs, g_de = [], []
    for p in golden_imgs:
        v, r = embed(p); g_vecs.append(v)
        if r.get("deltaE") is not None: g_de.append(r["deltaE"])
    G = np.stack(g_vecs)
    np.save(ROOT / "data/qa/golden_embeddings.npy", G)

    g_sims = [float(np.max(np.delete(G, i, axis=0) @ G[i])) for i in range(len(G))] if len(G) > 1 else [0.92]
    d_sims = []
    for p in defect_imgs:
        v, _ = embed(p)
        d_sims.append(float(np.max(G @ v)))

    thresh = round(float(np.percentile(g_sims, 10) - 0.02), 3)
    out = {"cosine_threshold": thresh, "mean_golden_sim": round(float(np.mean(g_sims)), 3),
           "mean_defective_sim": round(float(np.mean(d_sims)), 3) if d_sims else None,
           "mean_normalised_deltaE": round(float(np.mean(g_de)), 2) if g_de else None}
    (ROOT / "data/qa/qa_thresholds.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    (ROOT / "reports/qa_calibration.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print("calibrated QA ->", out)

if __name__ == "__main__":
    main()
