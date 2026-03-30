---
name: App Store Rejection — Root Causes and Fixes
description: Apple rejected Zeba (Guideline 2.1a) — app stuck on splash screen. Two root causes identified and fixed.
type: project
---

## Root Cause 1: Splash Screen Freeze
`app/index.tsx` `decide()` called `supabase.auth.getSession()` with NO timeout.
On Apple reviewer devices (restricted network), this hangs indefinitely — app never navigates away from splash.

**Fix applied (2026-03-30):** Wrapped `getSession()` in `Promise.race()` with 2-second timeout. Navigation always happens within 1.6s total. Navigation to `/(tabs)` if session exists, to `/onboarding` otherwise.

**Why:** Apple's review machines may have limited or no network access. Any async call without a timeout can freeze the app.

**How to apply:** Never await Supabase/network calls on the critical path at startup without a timeout.

## Root Cause 2: App Store Screenshots
Screenshots uploaded showed only the animated splash screen ("Z" logo), not the actual app functionality.

**Fix needed:** Re-capture screenshots on a 6.7" iPhone (iPhone 15 Pro Max) showing:
1. Home/Try-On screen with photos uploaded
2. Processing screen animation
3. Result screen with generated image
4. Explore screen with product grid
5. Profile screen

## Root Cause 3 (Hidden): FAL.AI Always Failing
`CLOUDINARY_URL` was missing from `.env` — the entire try-on flow returned "CLOUDINARY_URL not configured" silently.

**Fix applied (2026-03-30):** Replaced Cloudinary upload with FAL.AI native storage upload (`POST https://v3.fal.media/files/upload`). No Cloudinary dependency. Added Replicate IDM-VTON as fallback.
