# Zeba — Pakistani Fashion AI Try-On App

Virtual try-on app for Pakistani fashion. Upload a screenshot of any outfit and your photo — AI generates you wearing it in seconds.

---

## Stack

| Layer | Tech |
| ----- | ---- |
| Frontend | React Native / Expo SDK 54, TypeScript, Expo Router |
| Backend | FastAPI (Python), MongoDB Atlas |
| AI Try-On | FAL.AI FASHN v1.6 (primary), Replicate IDM-VTON (opt-in fallback) |
| Auth | Supabase |
| Payments | RevenueCat |
| Storage | FAL.AI native storage (no Cloudinary dependency) |

---

## Project Structure

```text
STYLEBRIDGE/
├── frontend/                      # Expo React Native app
│   ├── app/
│   │   ├── index.tsx              # Splash (guaranteed nav ≤2.5s)
│   │   ├── onboarding/            # Dark luxury welcome screen
│   │   ├── (tabs)/
│   │   │   ├── index.tsx          # Try-On home
│   │   │   ├── explore.tsx        # Fashion grid + search
│   │   │   ├── wardrobe.tsx       # Saved looks
│   │   │   └── profile.tsx        # User profile
│   │   ├── tryon/
│   │   │   ├── processing.tsx     # AI generation screen
│   │   │   └── result.tsx         # Result + shop links
│   │   └── paywall.tsx            # RevenueCat paywall
│   ├── services/
│   │   ├── api.ts                 # Backend API client
│   │   ├── revenuecat.ts          # Purchases wrapper
│   │   └── supabase.ts            # Auth client
│   ├── store/useStore.ts          # Zustand global state
│   ├── theme/                     # Colors, typography, spacing
│   └── .env                       # Environment variables (not committed)
└── backend/
    ├── server.py                  # FastAPI + MongoDB + FAL.AI
    ├── requirements.txt
    └── .env                       # Backend secrets (not committed)
```

---

## Quick Start

### 1. Backend

```bash
cd backend

# Install Python dependencies
pip3 install -r requirements.txt

# Edit .env with your secrets (see Environment Variables below)

# Start with auto-reload
python3 -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

**Verify:** `curl http://localhost:8001/api/health` should return `{"status":"healthy",...}`

### 2. Frontend

```bash
cd frontend

# Install JS dependencies
npm install --legacy-peer-deps

# Set your machine's local IP in .env:
# EXPO_PUBLIC_BACKEND_URL=http://192.168.x.x:8001
# Find your IP on Mac: ipconfig getifaddr en0

# Start Expo dev server
npx expo start

# Or with tunnel (works across networks, slower):
npx expo start --tunnel
```

Scan the QR code with **Expo Go** (iOS/Android) or press `i` for iOS Simulator.

---

## Environment Variables

### `backend/.env`

```env
# MongoDB Atlas connection string
# Get from: https://cloud.mongodb.com → Connect → Drivers
MONGO_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/

# Database name
DB_NAME=zeba_fashion

# FAL.AI key — https://fal.ai/dashboard/keys
FAL_KEY=<your_fal_key>

# Optional: enables Replicate IDM-VTON as fallback when FAL.AI fails
# REPLICATE_API_TOKEN=<your_replicate_token>
```

### `frontend/.env`

```env
# Supabase — Project Settings → API
EXPO_PUBLIC_SUPABASE_URL=https://<project-id>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon_key>

# RevenueCat — MUST be a real key, not "test_key"
# Get from: https://app.revenuecat.com → Project → API Keys
EXPO_PUBLIC_REVENUECAT_IOS_KEY=appl_<your_ios_key>
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=goog_<your_android_key>

# Backend URL
# Local dev: your machine's LAN IP (phone and laptop must be on same WiFi)
# Production: your deployed backend URL
EXPO_PUBLIC_BACKEND_URL=http://192.168.x.x:8001
```

---

## Deploying the Backend

### Railway (easiest — free tier works)

```bash
npm install -g @railway/cli
railway login

cd backend
railway init
railway up

# Set secrets:
railway variables set MONGO_URL="mongodb+srv://..."
railway variables set FAL_KEY="eb3d65b6-..."
railway variables set DB_NAME="zeba_fashion"
```

Set the **start command** in the Railway dashboard to:

```text
python3 -m uvicorn server:app --host 0.0.0.0 --port $PORT
```

Then update your frontend `.env`:

```env
EXPO_PUBLIC_BACKEND_URL=https://your-app.up.railway.app
```

---

### Render

1. New Web Service → connect GitHub repo
2. Root directory: `backend`
3. Build command: `pip install -r requirements.txt`
4. Start command: `python3 -m uvicorn server:app --host 0.0.0.0 --port $PORT`
5. Add environment variables in the dashboard

---

### Fly.io

```bash
cd backend
flyctl launch --name zeba-backend
flyctl secrets set MONGO_URL="..." FAL_KEY="..."
flyctl deploy
```

---

### Docker (VPS / any host)

Create `backend/Dockerfile`:

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python3", "-m", "uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8001"]
```

```bash
docker build -t zeba-backend ./backend
docker run -d -p 8001:8001 \
  -e MONGO_URL="mongodb+srv://..." \
  -e FAL_KEY="..." \
  -e DB_NAME="zeba_fashion" \
  zeba-backend
```

---

## Building for App Store (EAS)

```bash
npm install -g eas-cli
eas login

cd frontend

# Configure EAS (first time only)
eas build:configure

# iOS production build (requires Apple Developer account — $99/year)
eas build --platform ios --profile production

# Submit directly to App Store
eas submit --platform ios --latest
```

**Before production build**, set your deployed backend URL:

```env
# frontend/.env
EXPO_PUBLIC_BACKEND_URL=https://your-app.railway.app
```

---

## RevenueCat Setup (Required for Purchases)

> RevenueCat does **not** work in Expo Go. Test purchases require a native development build.

### Step-by-step

1. Create account at [app.revenuecat.com](https://app.revenuecat.com)
2. Create a new **Project** → **App** (iOS)
3. Connect to **App Store Connect** via an API key from App Store Connect → Users & Access → Keys
4. Create **Products** in App Store Connect:

| Identifier | Type | Price |
| ---------- | ---- | ----- |
| `zeba_pro_monthly` | Auto-Renewable Subscription | £3.99/mo |
| `zeba_pro_yearly` | Auto-Renewable Subscription | £24.99/yr |
| `zeba_credits_20` | Consumable | £1.99 |

5. In RevenueCat, create an **Entitlement** named exactly `pro`
6. Create an **Offering** (`default`) with packages for monthly + yearly
7. Attach the `pro` entitlement to monthly and yearly products
8. Copy the **iOS SDK key** → paste as `EXPO_PUBLIC_REVENUECAT_IOS_KEY` in `.env`

### Development build with purchases

```bash
# Build a dev client (installs on your physical device)
eas build --platform ios --profile development
eas build:run --platform ios
```

---

## API Reference

| Method | Path | Description |
| ------ | ---- | ----------- |
| GET | `/api/health` | Health check |
| GET | `/api/products` | Products list. Params: `gender`, `brand_id`, `q`, `page`, `limit` |
| GET | `/api/brands` | All brands with product counts |
| POST | `/api/tryon/generate` | Virtual try-on. Body: `user_photo_base64`, `outfit_image_base64` |
| POST | `/api/scraper/run` | Trigger scraper (runs in background) |
| GET | `/api/scraper/status` | Scraper status + product counts per brand |

### Try-On Request/Response

```json
POST /api/tryon/generate
{
  "user_photo_base64": "<base64 jpeg>",
  "outfit_image_base64": "<base64 jpeg>"
}

→ {
  "success": true,
  "generated_image_base64": "<base64 jpeg>",
  "match_assessment": "Here's how you'd look in that outfit!"
}
```

---

## Try-On Flow

```text
User Photo + Outfit Screenshot (base64)
              ↓
   POST /api/tryon/generate
              ↓
   ① FAL.AI FASHN v1.6 (primary)
     - Upload both images to FAL storage concurrently
     - Call fal-ai/fashn/tryon/v1.6
     - Download result → return base64
              ↓ (only if FAL fails AND REPLICATE_API_TOKEN is set)
   ② Replicate IDM-VTON (fallback)
     - POST as data URIs to cuuupid/idm-vton
     - Poll every 3s, timeout at 120s
     - Download result → return base64
              ↓
   Return generated image + assessment text
```

---

## Brand Scraper

Scrapes products from 12 Pakistani fashion brands. Runs on startup if DB is empty (seeds 37 demo products). Trigger a full scrape:

```bash
curl -X POST http://localhost:8001/api/scraper/run
curl http://localhost:8001/api/scraper/status
```

Supported brands: Khaadi, Sapphire, Gul Ahmed, Alkaram, Limelight, Bonanza Satrangi, Nishat Linen, Sana Safinaz, Maria.B, Zellbury, Edenrobe, Outfitters.

---

## App Store Screenshots Required

Apple rejected the previous submission because screenshots showed only the splash screen. Required screenshots (6.7" iPhone 15 Pro Max):

1. **Home screen** — with outfit screenshot and user photo both uploaded
2. **Processing screen** — AI generation in progress
3. **Result screen** — generated try-on image visible
4. **Explore screen** — fashion grid with products
5. **Profile screen** — user profile page

---

## Known Limitations

| Issue | Details |
| ----- | ------- |
| RevenueCat + Expo Go | Native IAP unavailable in Expo Go. Use a dev build. |
| FAL.AI data URI fallback | Works for images under ~2MB. Larger images need FAL storage upload to succeed. |
| MongoDB Atlas free tier | 512MB storage, 100 connections. Sufficient for launch. |
| Scraper reliability | Depends on each brand's website structure. Some may block bots. |
