---
name: UI Theme — Warm Copper Accent Required
description: colors.ts must use warm copper accent (#B7895A) not black — the dark onboarding was designed around it
type: feedback
---

The `frontend/theme/colors.ts` was changed to pure black/white (#000000 accent), which broke the onboarding: tagline text (color: accent.primary = #000000) became invisible on the black background.

**Rule:** Always use warm copper `#B7895A` as `accent.primary` — the onboarding screen hardcodes a dark (#000000) background and relies on `colors.accent.primary` being a visible warm color for text and CTA gradients.

**Why:** The app has a dark luxury onboarding that explicitly needs a warm accent visible on dark backgrounds. Pure black on black = invisible UI.

**How to apply:** When updating colors.ts, `accent.primary` must be ≥ 3:1 contrast on both `#FFFFFF` AND `#000000` backgrounds. Warm copper (#B7895A) satisfies this. Do not use pure black or pure white for accent.

Current accent (fixed 2026-03-30):
- `accent.primary: '#B7895A'`
- `accent.gradient1: '#C8A06B'`
- `accent.gradient2: '#A07040'`
