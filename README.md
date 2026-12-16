# SAKHIFLOW Backend

FastAPI + PostgreSQL 16 backend with deterministic integer-paise financial engines, OpenCV CIELAB/CLAHE image normalization, and dual-mode LLM routing (local Ollama sakhiflow with OpenRouter nvidia/nemotron-3.5-super-vl:free fallback).

## Quick Start

1. Copy .env.example to .env and add your OPENROUTER_API_KEY.
2. Run: docker compose up -d
3. Seed demo data: docker compose exec -e PYTHONPATH=/app api python scripts/seed_demo.py
4. Open http://localhost:8000/health and http://localhost:8000/docs
