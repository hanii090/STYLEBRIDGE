# Jhalak — Expo Build & TestFlight Deployment Guide

## Prerequisites

1. **Apple Developer Account** ($99/year) — [developer.apple.com](https://developer.apple.com)
2. **EAS CLI** installed globally
3. **Expo account** — [expo.dev](https://expo.dev)

---

## Step 1: Install EAS CLI

```bash
npm install -g eas-cli
eas login   # Log in with your Expo account
```

## Step 2: Link Your Project to Expo

```bash
cd frontend
eas init
```

This creates or links your project on expo.dev and generates a real `projectId`. Update `app.json`:

```json
"extra": {
  "eas": {
    "projectId": "YOUR_REAL_PROJECT_ID"  // ← Replace with the ID from eas init
  }
}
```

## Step 3: Update `eas.json` Submit Config

Edit `eas.json` → `submit.production.ios`:

```json
"ios": {
  "appleId": "your-actual-apple-id@email.com",
  "ascAppId": "123456789",        // App Store Connect App ID (numeric)
  "appleTeamId": "ABCDE12345"     // Apple Developer Team ID
}
```

**How to find these values:**
- **appleId**: Your Apple Developer account email
- **ascAppId**: Go to [App Store Connect](https://appstoreconnect.apple.com) → Your App → General → App Information → Apple ID (numeric)
- **appleTeamId**: Go to [Apple Developer Portal](https://developer.apple.com/account) → Membership → Team ID

## Step 4: Create Your App in App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Click **My Apps** → **+** → **New App**
3. Fill in:
   - **Platform**: iOS
   - **Name**: Jhalak
   - **Primary Language**: English
   - **Bundle ID**: `com.jhalak.app` (register this first in Apple Developer → Identifiers)
   - **SKU**: `jhalak-ios`

## Step 5: Build for iOS

```bash
cd frontend

# Production build (for TestFlight / App Store)
eas build --platform ios --profile production
```

This will:
- Build your app in the cloud on Expo's servers
- Generate an `.ipa` file
- Take 15-30 minutes

**First time only:** EAS will ask to generate iOS credentials (provisioning profile + distribution certificate). Choose **"Let Expo handle it"** — easiest option.

## Step 6: Submit to TestFlight

After the build completes:

```bash
eas submit --platform ios --profile production
```

Or combine build + submit in one command:

```bash
eas build --platform ios --profile production --auto-submit
```

**First time:** You'll be prompted for your Apple ID password and may need an app-specific password:
1. Go to [appleid.apple.com](https://appleid.apple.com) → Security → App-Specific Passwords
2. Generate one and use it when prompted

## Step 7: TestFlight Setup

1. After submission, go to **App Store Connect** → **TestFlight**
2. The build will appear under **iOS Builds** (may take 5-15 min for processing)
3. You'll need to answer the **Export Compliance** question (select "No" if you don't use custom encryption beyond HTTPS)
4. **Add testers:**
   - **Internal Testing**: Add up to 100 team members (available immediately)
   - **External Testing**: Create a test group, add emails, submit for Beta App Review (takes 1-2 days first time)

---

## Quick Reference Commands

| Action | Command |
|--------|---------|
| Development build (simulator) | `eas build --platform ios --profile development` |
| Preview build (device) | `eas build --platform ios --profile preview` |
| Production build | `eas build --platform ios --profile production` |
| Submit to TestFlight | `eas submit --platform ios` |
| Build + auto-submit | `eas build --platform ios --profile production --auto-submit` |
| Check build status | `eas build:list` |
| Update OTA (JS-only changes) | `eas update --branch production` |

---

## Environment Variables for EAS Build

Set secrets for your production build (API keys etc.):

```bash
eas secret:create --name EXPO_PUBLIC_BACKEND_URL --value "https://your-production-api.com"
eas secret:create --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value "appl_your_key_here"
```

Or set them in `eas.json` under the build profile:

```json
"production": {
  "env": {
    "EXPO_PUBLIC_BACKEND_URL": "https://your-production-api.com"
  }
}
```

---

## Supabase Migration

Before going live, run the SQL migration in your Supabase dashboard:

1. Go to Supabase Dashboard → SQL Editor
2. Paste and run `backend/migrations/001_subscriptions_table.sql`
3. Also enable **Email Confirmation** in Supabase → Authentication → Settings → Email Auth → "Confirm email"

---

## Checklist Before Submitting

- [ ] Replace `"your-eas-project-id-here"` in `app.json` with real project ID
- [ ] Update `eas.json` with real Apple credentials
- [ ] Set production `EXPO_PUBLIC_BACKEND_URL` to your deployed backend
- [ ] Set `EXPO_PUBLIC_REVENUECAT_IOS_KEY` for in-app purchases
- [ ] Run Supabase migration for subscriptions table
- [ ] Enable email confirmation in Supabase Auth settings
- [ ] Add app icon (`assets/images/icon.png` — 1024×1024)
- [ ] Add splash screen (`assets/images/splash-icon.png`)
- [ ] Test on a real device via development build before submitting
