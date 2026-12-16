from __future__ import annotations
import argparse, json, random
import torch
from transformers import (AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig, Trainer, TrainingArguments)
from peft import LoraConfig, get_peft_model, prepare_model_for_kbit_training

ap = argparse.ArgumentParser()
ap.add_argument("--model", default="Qwen/Qwen2.5-7B-Instruct")
ap.add_argument("--train", default="data/tool_sft/train.jsonl")
ap.add_argument("--val", default="data/tool_sft/val.jsonl")
ap.add_argument("--out", default="checkpoints/sakhiflow-qwen-lora")
ap.add_argument("--epochs", type=float, default=1.0)
ap.add_argument("--lr", type=float, default=2e-4)
ap.add_argument("--bsz", type=int, default=1)
ap.add_argument("--grad_accum", type=int, default=16)
ap.add_argument("--max_len", type=int, default=1024)
ap.add_argument("--rank", type=int, default=16)
ap.add_argument("--max_steps", type=int, default=-1)
ap.add_argument("--seed", type=int, default=42)
args = ap.parse_args()
random.seed(args.seed)

tok = AutoTokenizer.from_pretrained(args.model, trust_remote_code=True)
tok.pad_token = tok.pad_token or tok.eos_token

def _ids(x) -> list[int]:
    return list(x["input_ids"]) if (isinstance(x, dict) or hasattr(x, "keys")) else list(x)

def load(path: str) -> list[dict]:
    return [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]

def encode(rec: dict) -> dict | None:
    msgs, tools = rec["messages"], rec["tools"]
    full_ids = _ids(tok.apply_chat_template(msgs, tools=tools, tokenize=True))
    if len(full_ids) > args.max_len:
        return None
    labels = [-100] * len(full_ids)
    matched = False
    for i, m in enumerate(msgs):
        if m["role"] != "assistant":
            continue
        pre_ids = _ids(tok.apply_chat_template(msgs[:i], tools=tools, tokenize=True, add_generation_prompt=True))
        upto_ids = _ids(tok.apply_chat_template(msgs[: i + 1], tools=tools, tokenize=True))
        if full_ids[:len(upto_ids)] == upto_ids and upto_ids[:len(pre_ids)] == pre_ids:
            for k in range(len(pre_ids), len(upto_ids)):
                labels[k] = full_ids[k]
                matched = True
    return {"input_ids": full_ids, "labels": labels} if matched else None

def build(path: str) -> list[dict]:
    out, skipped = [], 0
    for r in load(path):
        e = encode(r)
        if e:
            out.append(e)
        else:
            skipped += 1
    print(f"{path}: kept {len(out)}, skipped {skipped}")
    return out

class DS(torch.utils.data.Dataset):
    def __init__(self, rows): self.rows = rows
    def __len__(self): return len(self.rows)
    def __getitem__(self, i): return self.rows[i]

def collate(batch):
    n = max(len(b["input_ids"]) for b in batch)
    pad = tok.pad_token_id
    return {
        "input_ids": torch.tensor([b["input_ids"] + [pad] * (n - len(b["input_ids"])) for b in batch]),
        "attention_mask": torch.tensor([[1] * len(b["input_ids"]) + [0] * (n - len(b["input_ids"])) for b in batch]),
        "labels": torch.tensor([b["labels"] + [-100] * (n - len(b["labels"])) for b in batch]),
    }

train_rows, val_rows = build(args.train), build(args.val)
assert train_rows, "no training rows encoded"

bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_use_double_quant=True, bnb_4bit_compute_dtype=torch.bfloat16)
model = AutoModelForCausalLM.from_pretrained(args.model, quantization_config=bnb, dtype=torch.bfloat16, device_map={"": 0}, trust_remote_code=True, use_kernels=False)
model.config.use_cache = False
model = prepare_model_for_kbit_training(model, use_gradient_checkpointing=True)
model = get_peft_model(model, LoraConfig(r=args.rank, lora_alpha=2 * args.rank, lora_dropout=0.05, task_type="CAUSAL_LM",
                                         target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"]))
model.print_trainable_parameters()

targs = TrainingArguments(
    output_dir=args.out, num_train_epochs=args.epochs, max_steps=args.max_steps,
    per_device_train_batch_size=args.bsz, per_device_eval_batch_size=args.bsz, gradient_accumulation_steps=args.grad_accum,
    learning_rate=args.lr, lr_scheduler_type="cosine", warmup_steps=20, bf16=True, logging_steps=25,
    eval_strategy="steps", eval_steps=100, save_strategy="steps", save_steps=100, save_total_limit=2,
    load_best_model_at_end=True, metric_for_best_model="eval_loss", greater_is_better=False,
    gradient_checkpointing=True, gradient_checkpointing_kwargs={"use_reentrant": False},
    report_to="none", seed=args.seed, remove_unused_columns=False,
)
Trainer(model=model, args=targs, train_dataset=DS(train_rows), eval_dataset=DS(val_rows), data_collator=collate).train()
model.save_pretrained(args.out)
tok.save_pretrained(args.out)
print("adapter saved to", args.out)
