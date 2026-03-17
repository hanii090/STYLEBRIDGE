# STYLEBRIDGE Production Deployment Guide

## Overview
STYLEBRIDGE is a full-stack Pakistani fashion app with AI-powered virtual try-on, personalized recommendations, and e-commerce integration.

## Architecture
- **Frontend**: Expo Router + React Native (iOS/Android)
- **Backend**: FastAPI + Supabase (PostgreSQL)
- **AI Services**: FAL.AI (try-on), Together AI (chat), Gemini API
- **Storage**: Cloudinary (images)
- **Payments**: RevenueCat (subscriptions)

## Quick Deploy

### 1. Backend Deployment
```bash
# Start backend server
cd backend
python3 -m uvicorn server:app --host 0.0.0.0 --port 8001 --workers 4

# Or use deployment script
./deploy.sh backend
```

### 2. Mobile App Build
```bash
# Build for iOS
./deploy.sh ios

# Build for Android  
./deploy.sh android

# Build both
./deploy.sh build
```

### 3. Full Deployment
```bash
# Deploy everything
./deploy.sh all
```

### 4. App Store Submission
```bash
# Submit to both app stores
./deploy.sh submit
```

## Environment Variables

### Backend (.env)
```bash
MONGO_URL=mongodb://localhost:27017
DB_NAME=zeba_fashion
TOGETHER_API_KEY=your_together_api_key
FAL_KEY=your_fal_api_key
CLOUDINARY_URL=your_cloudinary_url
```

### Frontend (.env)
```bash
EXPO_PUBLIC_SUPABASE_URL=your_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
EXPO_PUBLIC_REVENUECAT_IOS_KEY=your_revenuecat_ios_key
EXPO_PUBLIC_REVENUECAT_ANDROID_KEY=your_revenuecat_android_key
EXPO_PUBLIC_BACKEND_URL=http://your-backend-url:8001
CLOUDINARY_URL=your_cloudinary_url
```

## Key Features

### AI Virtual Try-On
- Upload outfit screenshot + user photo
- FAL.AI generates realistic try-on image
- Save to wardrobe with smooth animations

### Personalized Recommendations
- Gender-based outfit suggestions
- Color analysis with South Asian skin tones
- Pakistani brand integration (Khaadi, Sapphire, etc.)

### E-commerce Integration
- Real product data from Pakistani brands
- Gender-filtered product catalogs
- Direct shopping links

### User Experience
- 3-step onboarding with gender selection
- Daily usage limits with pro upgrade
- Photo quality tips for better results

## API Endpoints

### Core Features
- `POST /api/tryon/generate-from-image` - AI try-on generation
- `POST /api/ai/chat` - Fashion advice chatbot
- `POST /api/ai/outfit-generate` - AI outfit suggestions
- `POST /api/ai/color-analysis` - Personal color analysis

### Data & Products
- `GET /api/products/featured` - Featured products (gender-filtered)
- `POST /api/user/preferences` - Store user preferences
- `GET /api/user/preferences/{user_id}` - Retrieve preferences

### Utilities
- `GET /api/health` - Health check
- `GET /api/brands` - Brand list
- `POST /api/scraper/run` - Product scraper

## Production Considerations

### Database
- MongoDB for product catalog (optional - demo products available)
- Supabase for user data and authentication
- Fallback to demo products if MongoDB unavailable

### Performance
- Backend runs with 4 workers for production
- Image compression for uploads
- CDN for static assets (Cloudinary)

### Security
- JWT authentication via Supabase
- Environment-based configuration
- CORS protection for API endpoints

### Monitoring
- Health check endpoint available
- Error handling with fallbacks
- Logging for debugging

## Troubleshooting

### Common Issues

1. **Backend won't start**
   - Check environment variables
   - Verify Python dependencies
   - Ensure ports are available

2. **Build failures**
   - Check EAS credentials
   - Verify app.json configuration
   - Update Expo CLI if needed

3. **API errors**
   - Verify backend is running
   - Check API keys in environment
   - Test endpoints manually

### Build Status
- ✅ iOS: Production build successful
- ⚠️ Android: Gradle build failure (investigating)
- ✅ Backend: Production ready

## Support

For deployment issues:
1. Check logs in the terminal
2. Verify environment variables
3. Test individual components
4. Review Expo build dashboard

## Current Status
- **Version**: 1.0.0
- **Build**: iOS 7, Android 2
- **Backend**: Production ready
- **Features**: All core features implemented
