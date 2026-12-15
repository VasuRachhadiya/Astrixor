# API_AND_COST_INVENTORY.md

Verification of all hosting, platform, API, and dependency costs for **ASTRIXOR**.

## Summary
- **Current Ongoing Monetary Cost**: **$0 / month** (strictly client-side static web application + community-run Nostr WebSocket relays / peer-to-peer WebRTC).
- **Hidden Usage-Based Billing Risk**: Low on Hobby (no credit card / automatic overage billing by default unless user enables Spend Management/Pro upgrade), **HOWEVER** Hobby Tier includes strict **personal, non-commercial use restrictions** and resource caps.

## Detailed Service & Cost Breakdown

| Service | Tier / Plan | Free or Paid | Credit Card Required? | Automatic / Usage-Based Billing? | Commercial Use Permitted? | Free-Tier Limits / Restrictions | Data Processing & Deletion | Recommended Path if Scaling / Commercializing |
|---|---|---|---|---|---|---|---|---|
| **Vercel Hosting** (`astrixor.vercel.app`) | Hobby (Personal workspace `vasurachhadiya-5545`) | Free | No (unless upgraded) | Hobby does not auto-bill overages without upgrade, projects can be paused/throttled above limits | **NO.** Official Vercel Terms state Hobby is strictly for personal, non-commercial use; AI model-training clauses may apply to Hobby content | Fair Use Policy bandwidth/execution thresholds apply; no commercial/agency/monetized traffic | Account/project deletion via Vercel dashboard | Upgrade to **Vercel Pro** ($20/user/mo+) or migrate static `dist/` to a commercially permitted static host if monetized or operated as a business |
| **GitHub Repository** (`VasuRachhadiya/Astrixor`) | GitHub Free | Free | No | None for standard Git hosting | Yes (GitHub Free supports public/private personal/org repos subject to TOS) | Standard Git storage & Actions minutes | Standard repository deletion | Keep zero secrets or large binary assets committed |
| **Trystero Public Nostr Relays** (5 `wss://` relays) | Public Community Relays | Free | No | None | Dependent on relay operator discretion; **no SLA or commercial guarantee** | Relays can rate-limit, throttle, disconnect, or retire at any time | No ASTRIXOR account created | Self-host a low-cost WebSocket signaling relay (e.g., Worker/small container) if guaranteed commercial uptime is required |
| **Browser APIs** (`WebGL`, `WebAssembly`, `Web Audio`, `BroadcastChannel`, `localStorage`, `DeviceOrientationEvent`) | Native Browser Runtime | Free | No | None | Yes | Client device CPU/GPU/browser capabilities | User controls browser storage (`CLEAR ALL LOCAL DATA` added in Settings) | No backend required for single-player; P2P works client-side |
| **All npm Dependencies & Local Fontsource Fonts** | Open Source (`MIT`, `ISC`, `Apache-2.0`, `BSD-3-Clause`, `OFL-1.1`) | Free | No | None | Yes (subject to copyright notice & OFL-1.1 preservation rules) | Retain `NOTICE` & `THIRD_PARTY_LICENSES.md` | Local bundle inside `dist/` | Keep `npm audit` and `sbom.cdx.json` updated |

> **Important Note on Commercial vs. Non-Commercial Classification:** Under Vercel's Terms of Service, a free static site can still be treated as "commercial" if it promotes a business, generates ad/affiliate revenue, or serves client/agency work. Confirm billing plan status directly in the Vercel Dashboard before commercial promotion.
