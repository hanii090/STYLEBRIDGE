# Zeba Fashion App - PRD

## Original Problem Statement
User's Zeba fashion app (React Native/Expo) had issues:
1. Try-on generating random images instead of actual outfit on user's photo
2. Explore page scraper showing nothing on frontend
3. All API calls failing (Edge Function 401 errors)
4. Onboarding screen UI not professional
5. RevenueCat errors in Expo Go

## Architecture

### Frontend (React Native/Expo)
- **Stack**: Expo SDK 54, React Native 0.81, TypeScript
- **Platform**: iOS/Android (mobile-first)
- **Navigation**: Expo Router
- **State**: Zustand store
- **UI**: Custom components with Tailwind-inspired styling
- **Theming**: Dark mode with gold/copper accents

### Backend (FastAPI)
- **Stack**: Python FastAPI, MongoDB
- **Base URL**: `https://e16958dd-0494-4a36-a74e-22292d0f676c.preview.emergentagent.com`
- **APIs**:
  - `GET /api/health` - Health check
  - `GET /api/products` - 25+ Pakistani fashion products with real PKR prices
  - `GET /api/brands` - 12 Pakistani brands
  - `POST /api/tryon/generate` - Virtual try-on (FAL.AI only, no fallback)
  - `POST /api/ai/chat` - Fashion styling AI chat
  - `GET /api/ai/explore-translations` - Featured outfit translations
  - `POST /api/ai/outfit-generate` - AI outfit suggestions

### AI Integration
- **Virtual Try-On**: FAL.AI `fal-ai/fashn/tryon/v1.6` (no fallback)
- **Chat/Styling**: Together AI `Llama-3.3-70B-Instruct-Turbo`

### Database
- MongoDB for product storage
- 12 Pakistani brands configured
- 25+ products seeded with real prices

## User Personas
- Pakistani women looking to try outfits before buying
- Social media users who screenshot outfits
- Budget-conscious shoppers comparing prices

## Core Requirements (Static)
- Virtual try-on with user photo + outfit photo
- Pakistani brand product browsing
- Professional onboarding flow

## What's Been Implemented
- [x] FAL.AI virtual try-on integration (no fallback) (Mar 16, 2026)
- [x] Backend API for products, brands, try-on, AI chat (Mar 16, 2026)
- [x] 25+ products with real PKR prices from 12 brands (Mar 16, 2026)
- [x] Professional onboarding UI redesign (Mar 16, 2026)
- [x] Fixed RevenueCat to skip in Expo Go (Mar 16, 2026)
- [x] Moved all AI calls from Supabase Edge Functions to backend (Mar 16, 2026)
- [x] SSR-safe storage wrapper for services (Mar 16, 2026)

## Known Limitations
- RevenueCat disabled in Expo Go (works in production builds)
- App is mobile-first (iOS/Android via Expo Go)
- Camera features require real device

## Prioritized Backlog

### P0 (Critical) - DONE
- [x] Fix try-on to use FAL.AI only
- [x] Fix explore page to show products
- [x] Fix API connectivity (moved to backend)
- [x] Fix RevenueCat errors

### P1 (High)
- [ ] Test full try-on flow with real person photos
- [ ] Add user authentication flow
- [ ] Improve product images quality

### P2 (Medium)
- [ ] Add favorites/saved looks
- [ ] Add WhatsApp/Instagram sharing
- [ ] Add product search by color

## Next Tasks
1. Test on real device via Expo Go
2. Test try-on with clear full-body person photos
3. Add social sharing features

## Technical Notes
- Backend URL: `https://e16958dd-0494-4a36-a74e-22292d0f676c.preview.emergentagent.com`
- FAL.AI requires clear full-body photos for try-on
- Together AI handles all chat/styling features
- Mobile app runs via `expo start` on port 8081
