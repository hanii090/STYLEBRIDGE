# Local Development Setup for Zeba Fashion App

## Prerequisites
- Node.js 18+
- Python 3.10+
- MongoDB installed locally
- Expo Go app on your phone

## Backend Setup

1. **Create backend/.env file:**
```
MONGO_URL=mongodb://localhost:27017
DB_NAME=zeba_fashion
TOGETHER_API_KEY=your_together_ai_key_here
FAL_KEY=your_fal_ai_key_here
```

2. **Get API Keys:**
- Together AI: https://api.together.ai/settings/api-keys
- FAL.AI: https://fal.ai/dashboard/keys

3. **Install dependencies and run:**
```bash
cd backend
pip install -r requirements.txt
python server.py
```

Backend runs at: http://localhost:8001

## Frontend Setup

1. **Create frontend/.env file:**
```
EXPO_PUBLIC_SUPABASE_URL=https://ouytvqzudeirybmhgqon.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_REVENUECAT_IOS_KEY=test_key
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=test_key
EXPO_PUBLIC_BACKEND_URL=http://your_local_ip:8001
```

**IMPORTANT:** Replace `your_local_ip` with your computer's local IP (e.g., 192.168.1.100)
- Mac: `ifconfig | grep "inet " | grep -v 127.0.0.1`
- Windows: `ipconfig`

2. **Install dependencies and run:**
```bash
cd frontend
yarn install
yarn start
```

3. **Open on your phone:**
- Scan QR code with Expo Go app
- Make sure phone and computer are on same WiFi network

## API Endpoints (Backend)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/health` | GET | Health check |
| `/api/products` | GET | Get products (query: q, brand_id, category, limit) |
| `/api/brands` | GET | Get all brands |
| `/api/tryon/generate` | POST | Virtual try-on (body: user_photo_base64, outfit_image_base64) |
| `/api/ai/chat` | POST | AI chat (body: messages, context) |
| `/api/ai/explore-translations` | GET | Featured outfits |

## Troubleshooting

### "Network request failed"
- Check backend is running: `curl http://localhost:8001/api/health`
- Ensure EXPO_PUBLIC_BACKEND_URL uses your local IP, not localhost
- Phone and computer must be on same WiFi network

### "RevenueCat error"
- This is expected in Expo Go - RevenueCat only works in production builds

### "Camera not available"
- Camera requires a real device, not simulator

### API Keys
- Together AI key is required for chat features
- FAL.AI key is required for virtual try-on
- Both can be obtained from their respective dashboards
