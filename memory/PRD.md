# Zeba Fashion App - PRD

## Original Problem Statement
User's Zeba fashion app (React Native/Expo) had issues:
1. Try-on generating random images instead of actual outfit on user's photo
2. Explore page scraper showing nothing on frontend
3. All API calls failing
4. Onboarding screen UI not professional

## Architecture

### Frontend (React Native/Expo)
- **Stack**: Expo SDK 54, React Native 0.81, TypeScript
- **Navigation**: Expo Router
- **State**: Zustand store
- **UI**: Custom components with Tailwind-inspired styling
- **Theming**: Dark mode with gold/copper accents

### Backend (FastAPI)
- **Stack**: Python FastAPI, MongoDB
- **APIs**:
  - `/api/health` - Health check
  - `/api/products` - Pakistani fashion products
  - `/api/brands` - Pakistani brands list
  - `/api/tryon/generate` - Virtual try-on (FAL.AI + Together AI fallback)
  - `/api/scraper/run` - Trigger product scraper
  - `/api/scraper/status` - Scraper status

### AI Integration
- **Primary**: FAL.AI `fal-ai/fashn/tryon/v1.6` for real virtual try-on
- **Fallback**: Together AI `FLUX.1-schnell` for text-to-image generation

### Database
- MongoDB for product storage
- 12 Pakistani brands configured
- Demo products seeded on startup

## User Personas
- Pakistani women looking to try outfits before buying
- Social media users who screenshot outfits
- Budget-conscious shoppers comparing prices

## Core Requirements (Static)
- Virtual try-on with user photo + outfit photo
- Pakistani brand product browsing
- Professional onboarding flow

## What's Been Implemented
- [x] FAL.AI virtual try-on integration with base64 data URIs (Mar 16, 2026)
- [x] Together AI fallback for image generation (Mar 16, 2026)
- [x] Backend API for products, brands, and try-on (Mar 16, 2026)
- [x] Pakistani brand scraper (Khaadi, Maria.B, Sapphire, etc.) (Mar 16, 2026)
- [x] 25+ demo/scraped products (Mar 16, 2026)
- [x] Professional onboarding UI redesign (Mar 16, 2026)
- [x] External API access via Emergent preview URL (Mar 16, 2026)

## Prioritized Backlog

### P0 (Critical)
- [x] Fix try-on to use real virtual try-on API (DONE)
- [x] Fix explore page to show products (DONE)
- [x] Fix API connectivity (DONE)

### P1 (High)
- [ ] Improve scraper success rate (some brands have bot protection)
- [ ] Add more product images and prices
- [ ] Test with real user photos

### P2 (Medium)
- [ ] Add user authentication
- [ ] Add favorites/saved looks
- [ ] Add sharing functionality

## Next Tasks
1. Deploy Supabase Edge Functions with updated FAL.AI/Together AI keys
2. Test full try-on flow with real user photos
3. Add more Pakistani brand scraping with anti-bot measures
4. Implement user authentication

## Technical Notes
- Backend URL: `https://e16958dd-0494-4a36-a74e-22292d0f676c.preview.emergentagent.com`
- FAL.AI uses base64 data URIs for image input (not storage upload)
- Together AI FLUX.1-schnell generates styled fashion images as fallback
