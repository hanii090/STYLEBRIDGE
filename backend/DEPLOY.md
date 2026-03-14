# StyleBridge Backend — Deployment Guide

## Free Deployment on Render

Render's **free tier** gives you a persistent web service at no cost.  
The service sleeps after 15 min of inactivity and cold-starts in ~30s.

---

### 1. Push your code to GitHub

```bash
git init          # if not already a git repo
git add .
git commit -m "initial commit"
gh repo create stylebridge-backend --public --source=. --push
```

### 2. Create a Render account

Go to [https://render.com](https://render.com) → Sign up with GitHub.

### 3. New Web Service

1. Click **New → Web Service**
2. Connect your GitHub repo
3. Select the **`backend/`** folder as the root directory  
   *(or the repo root if backend is at the root)*
4. Set:
   - **Runtime**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn server:app --host 0.0.0.0 --port $PORT`
   - **Instance Type**: Free

### 4. Set Environment Variables

In the Render dashboard → **Environment** tab, add:

| Key | Value |
|-----|-------|
| `GEMINI_API_KEY` | Your Google AI Studio key |
| `JWT_SECRET` | A long random string (e.g. `openssl rand -hex 32`) |
| `SUPABASE_URL` | Your Supabase project URL |
| `SUPABASE_SERVICE_KEY` | Your Supabase service_role key |
| `ALLOWED_ORIGINS` | `*` for dev, or your app's domain for production |

### 5. Deploy

Click **Create Web Service**. Render will build and deploy automatically.  
Your API will be live at: `https://stylebridge-api.onrender.com`

### 6. Update Frontend

In `frontend/.env`:
```
EXPO_PUBLIC_BACKEND_URL=https://stylebridge-api.onrender.com
```

---

## Local Development

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # fill in your keys
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

---

## Docker (optional)

```bash
cd backend
docker build -t stylebridge-api .
docker run -p 8001:8001 --env-file .env stylebridge-api
```

---

## Health Check

`GET /api/health` — returns `{ "status": "healthy" }` when the server is up.

---

## Generate a secure JWT_SECRET

```bash
openssl rand -hex 32
```

Paste the output as your `JWT_SECRET` env var.
