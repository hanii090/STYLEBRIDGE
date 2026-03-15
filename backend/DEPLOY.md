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

## Docker (Local)

```bash
# Option A: docker-compose (recommended — from project root)
docker compose up --build

# Option B: standalone
cd backend
docker build -t stylebridge-api .
docker run -p 8001:8001 --env-file .env stylebridge-api
```

The API will be at `http://localhost:8001`.

---

## Free Cloud Hosting with Docker

### Option 1: Fly.io (recommended — free tier: 3 shared VMs)

**1. Install the CLI**
```bash
# macOS
brew install flyctl

# Linux / WSL
curl -L https://fly.io/install.sh | sh
```

**2. Sign up & login**
```bash
fly auth signup   # or: fly auth login
```

**3. Launch from the backend folder**
```bash
cd backend
fly launch --name stylebridge-api --region lhr --no-deploy
```
- Pick **Yes** when asked to copy the Dockerfile
- Pick **No** for Postgres (we use Supabase)
- This creates a `fly.toml` config file

**4. Set environment variables (secrets)**
```bash
fly secrets set \
  GEMINI_API_KEY="your_key" \
  JWT_SECRET="$(openssl rand -hex 32)" \
  SUPABASE_URL="https://xxxxx.supabase.co" \
  SUPABASE_SERVICE_KEY="your_service_key" \
  ALLOWED_ORIGINS="*"
```

**5. Deploy**
```bash
fly deploy
```

**6. Your API is live at:**
```
https://stylebridge-api.fly.dev
```

**7. Update frontend `.env`:**
```
EXPO_PUBLIC_BACKEND_URL=https://stylebridge-api.fly.dev
```

> **Fly.io free tier:** 3 shared-cpu-1x VMs, 256 MB RAM each, 3 GB persistent storage.
> The app auto-stops after idle and cold-starts in ~5s (much faster than Render).

---

### Option 2: Railway (free trial: $5 credit/month)

**1. Install CLI**
```bash
npm install -g @railway/cli
railway login
```

**2. Init & deploy**
```bash
cd backend
railway init
railway up
```

**3. Set env vars in Railway dashboard**
Go to [railway.app](https://railway.app) → your project → Variables tab. Add the same env vars as above.

**4. Get your URL**
```bash
railway domain
```
This gives you a `*.up.railway.app` URL.

---

### Option 3: Google Cloud Run (free tier: 2M requests/month)

**1. Install gcloud CLI**
```bash
brew install google-cloud-sdk
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

**2. Build & push to Artifact Registry**
```bash
cd backend
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/stylebridge-api
```

**3. Deploy**
```bash
gcloud run deploy stylebridge-api \
  --image gcr.io/YOUR_PROJECT_ID/stylebridge-api \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars "GEMINI_API_KEY=xxx,JWT_SECRET=xxx,SUPABASE_URL=xxx,SUPABASE_SERVICE_KEY=xxx,ALLOWED_ORIGINS=*" \
  --port 8001 \
  --memory 512Mi \
  --max-instances 1
```

> **Cloud Run free tier:** 2M requests, 360k vCPU-seconds, 180k GiB-seconds per month.

---

### Quick Comparison

| Platform | Free Tier | Cold Start | Setup Difficulty |
|----------|-----------|------------|------------------|
| **Fly.io** | 3 VMs, 256MB each | ~5s | Easy (CLI) |
| **Railway** | $5/mo credit | ~3s | Very Easy |
| **Cloud Run** | 2M req/mo | ~8s | Medium (gcloud) |
| **Render** | 1 service | ~30s | Very Easy (GUI) |

**Recommendation:** Use **Fly.io** for the best free-tier experience. It has the fastest cold starts and the most generous free resources.

---

## Health Check

`GET /api/health` — returns `{ "status": "healthy" }` when the server is up.

---

## Generate a secure JWT_SECRET

```bash
openssl rand -hex 32
```

Paste the output as your `JWT_SECRET` env var.
