from __future__ import annotations
import argparse, torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from peft import PeftModel

ap = argparse.ArgumentParser()
ap.add_argument("--base", default="Qwen/Qwen2.5-7B-Instruct")
ap.add_argument("--adapter", default="checkpoints/sakhiflow-qwen-lora")
ap.add_argument("--out", default="checkpoints/sakhiflow-merged")
a = ap.parse_args()

m = AutoModelForCausalLM.from_pretrained(a.base, dtype=torch.bfloat16, device_map="cpu", trust_remote_code=True, use_kernels=False)
m = PeftModel.from_pretrained(m, a.adapter).merge_and_unload()
m.save_pretrained(a.out, safe_serialization=True)
AutoTokenizer.from_pretrained(a.base, trust_remote_code=True).save_pretrained(a.out)
print("merged model ->", a.out)
