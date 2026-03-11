# STYLEBRIDGE — Setup Guide

## Prerequisites
- Python 3.11+
- Node.js 18+ and Yarn
- Expo Go app on your phone (for quick testing) or a simulator

---

## 1. Get a Gemini API Key

1. Go to [https://aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Sign in with your Google account
3. Click **Create API Key** → Select or create a project
4. Copy the generated key (starts with `AIza...`)

---

## 2. Set up MongoDB

### Option A — Local (quick start)
Install MongoDB Community: https://www.mongodb.com/try/download/community  
Default connection: `mongodb://localhost:27017`

### Option B — MongoDB Atlas (recommended, free tier)
1. Go to [https://cloud.mongodb.com](https://cloud.mongodb.com) and sign up
2. Create a free **M0** cluster (512MB, free forever)
3. **Database Access** → Add Database User (save username + password)
4. **Network Access** → Add IP Address → `0.0.0.0/0` (allow all, for dev)
5. **Cluster** → **Connect** → **Drivers** → copy the connection string
6. Replace `<username>`, `<password>` in the string with your actual credentials

---

## 3. Backend Setup

```bash
cd backend

# Copy env file
cp env.example .env

# Edit .env with your values
nano .env   # or open in your editor
```

Fill in your `.env`:
```
GEMINI_API_KEY=AIza...your_key...
MONGO_URL=mongodb+srv://user:pass@cluster.mongodb.net/
DB_NAME=stylebridge
JWT_SECRET=paste-output-of-openssl-rand-hex-32
```

Generate JWT secret:
```bash
openssl rand -hex 32
```

Install Python dependencies:
```bash
pip install -r requirements.txt
```

Start the backend:
```bash
python3 -m uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

Verify it's running: [http://localhost:8001/api/health](http://localhost:8001/api/health)  
Should return `{"status": "healthy", "db": "connected", "gemini_key": "configured", ...}`

### (Optional) Populate product catalogue
```bash
python3 scraper.py
```
This scrapes Pakistani brand websites and fills the `products` collection. Takes ~5–10 minutes.

---

## 4. Frontend Setup

```bash
cd frontend

# Copy env file
cp env.example .env

# Edit .env
nano .env
```

Fill in your `.env`:
```
EXPO_PUBLIC_BACKEND_URL=http://localhost:8001
```

> **On physical device**: Use your machine's local IP instead of `localhost`  
> Find it: macOS → System Settings → Wi-Fi → Details → IP Address  
> Example: `EXPO_PUBLIC_BACKEND_URL=http://192.168.1.42:8001`

Install dependencies:
```bash
yarn install
```

Start the app:
```bash
npx expo start --port 8081
```

Scan the QR code with Expo Go (iOS/Android) or press `i` for iOS simulator / `a` for Android.

---

## 5. Verify End-to-End

1. Register an account in the app
2. Upload an outfit photo
3. Wait for analysis (~10–30 seconds)
4. You should see the translated look with product matches

If products are empty, run the scraper first.

---

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `GEMINI_API_KEY missing` | Check backend `.env`, restart uvicorn |
| `MongoDB unavailable` | Check Atlas IP whitelist or local MongoDB running |
| `Network request failed` on device | Use machine IP in `EXPO_PUBLIC_BACKEND_URL` |
| `JWT decode error` | Make sure `JWT_SECRET` is the same in `.env` as when tokens were issued |
| Port 8001 already in use | `lsof -i :8001` then `kill -9 <PID>` |
