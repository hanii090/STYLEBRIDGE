---
name: Virtual Try-On — FAL.AI Fix + Replicate Fallback
description: Try-on was always silently failing due to missing Cloudinary config. Fixed to use FAL native storage.
type: project
---

## Problem
The `call_fal_virtual_tryon()` function in `backend/server.py` required `CLOUDINARY_URL` env var to upload images. This was never configured in `.env`, so every try-on returned `{"error": "CLOUDINARY_URL not configured"}`. The frontend showed an error silently.

## Fix Applied (2026-03-30)
Replaced Cloudinary with **FAL.AI native storage upload** (`POST https://v3.fal.media/files/upload`).
- Uploads `user_bytes` and `outfit_bytes` as binary to FAL storage concurrently
- Falls back to base64 data URIs if FAL storage upload fails (for smaller images)
- Then calls `fal-ai/fashn/tryon/v1.6` with the storage URLs

## Replicate Fallback Added
Added `call_replicate_virtual_tryon()` using `cuuupid/idm-vton` model.
- Activated when `REPLICATE_API_TOKEN` env var is set
- Polls for result every 3s up to 120s
- Downloads and returns base64 image

**Why:** FAL.AI is primary (already paid key), Replicate is backup if FAL fails. No external storage services needed.

**How to apply:** To enable Replicate fallback, add `REPLICATE_API_TOKEN=<token>` to `backend/.env`.
