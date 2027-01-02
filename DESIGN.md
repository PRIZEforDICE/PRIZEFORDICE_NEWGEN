# DESIGN.md — PRIZE FOR DICE Design System & Art Direction Brief

> **Preservation Notice:** Per the project's non-negotiable requirements, **no visual changes were made to the live UI/UX**. This document audits the existing visual identity and proposes 3 distinct art directions for future owner-approved iterations.

## 1. Brand & Audience Analysis
- **Brand:** PRIZE FOR DICE (`prizefordice.com`) — independent Thai/English fan archive and community hub dedicated to T-Pop group **DICE** (SONRAY MUSIC).
- **Audience:** Thai-first Gen-Z/young adult fans across iPhone/Android (mobile-first, high PWA usage), iPad, and Desktop checking live schedules, artist profiles, music releases, campaigns, and large GiveAway downloads.
- **Brand Personality:** Warm, archival, celebratory, trustworthy, fan-crafted (editorial warmth rather than cold SaaS minimalism).

## 2. Current Production Design System Audit (Preserved 100%)
Observed directly from `src/index.css` and `index.html`:
- **Primary Palette (Light):**
  - `--pfd-primary`: `#A52B35` (Crimson Velvet)
  - `--pfd-deep`: `#1F4234` (Deep Pine Green)
  - `--pfd-gold`: `#B49A65` (Antique Brass)
  - `--pfd-bg`: `#FBF7F0` (Warm Ivory Paper) / `--pfd-bg-secondary`: `#F3ECE0`
  - `--pfd-text-primary`: `#241C18` / `--pfd-text-secondary`: `#62544A`
  - `--pfd-border`: `#E3D7C7`
- **Primary Palette (Dark):**
  - `--pfd-primary`: `#D24B57` / `--pfd-deep`: `#DEC084` / `--pfd-gold`: `#D4B77A`
  - `--pfd-bg`: `#0A120F` / `--pfd-bg-secondary`: `#101D18`
  - `--pfd-text-primary`: `#F7F1E7` / `--pfd-text-secondary`: `#C8BDAE`
- **Seasonal Override:** `html[data-season="newyear"]` shifts tokens to Royal Thai New Year crimson/gold (`#C43D4D`, `#C9A24E`, deep night `#0B0E18`).
- **Typography:** Primary UI font `"IBM Plex Sans Thai"` (loaded via Google Fonts alongside 12 display/secondary families including `Playfair Display`, `Cormorant Garamond`, `Barlow Condensed`, `Chonburi`, `Prompt`, `Kanit`, `Sarabun`, `Noto Sans Thai`, `Manrope`, `Plus Jakarta Sans`, `JetBrains Mono`, `Srisakdi`).
- **Motion & Accessibility:** GPU-composited transforms (`translate3d`, `scale`, `opacity`), custom easing `--pfd-ease: cubic-bezier(0.22, 1, 0.36, 1)`, `--pfd-ease-spring: cubic-bezier(0.16, 1, 0.3, 1)`, and full `@media (prefers-reduced-motion: reduce)` fallbacks.
- **Performance Opportunity (Non-destructive note):** Consolidating unused Google Fonts families in a future owner-approved pass would significantly reduce font network requests and memory overhead on mobile Safari/Chrome.

## 3. Three Distinct Art Direction Proposals (For Future Approval)
1. **Editorial Vinyl Liner (Warm Print Archive):** Sharp typographic grids, generous ivory negative space, asymmetric pull-quotes, subtle hairline rules, single serif display pairing (`Playfair Display` + `IBM Plex Sans Thai`), zero heavy shadows or glass cards.
2. **Stage Program Brutalist-Minimal:** High-contrast monochrome charcoal & stark off-white surfaces punctuated strictly by `#A52B35` ticket-stub crimson, tabular monospace schedules, crisp 0–4px radii, and kinetic typographic section headers.
3. **Collector's Foil Monograph:** Deep pine (`#0E1C17`) and parchment alternating bands, photographic full-bleed artist spreads, engraved brass divider geometry, restrained spring page transitions, and tactile card-stock elevation.
