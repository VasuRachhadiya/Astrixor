# MANUAL_REVIEW_REQUIRED.md

Items that require human decision, legal counsel, or dashboard verification and **cannot** be resolved automatically by code changes:

1. **Vercel Plan Commercial Eligibility Confirmation (CRITICAL BEFORE COMMERCIAL USE)**:
   - Confirm in the Vercel Dashboard (`team_zrGWaRCJJ0eda9fNxYLsNMfU` / `vasurachhadiya-5545`) whether the account is on the free **Hobby** plan or **Pro**.
   - Vercel's Terms of Service prohibit **any commercial use** on the Hobby plan (including business promotion, monetized projects, ad-supported games, or client sites). Upgrade to Vercel Pro or migrate to a commercially permitted static host before any monetization or commercial promotion.
2. **Project First-Party License Selection (`LICENSE` file)**:
   - No `LICENSE` file exists in the repository root. Decide whether first-party ASTRIXOR code is open-source (e.g., MIT/Apache-2.0) or proprietary ("All Rights Reserved") and publish an explicit `LICENSE` file if sharing source code publicly.
3. **Trademark & Brand Clearance (`ASTRIXOR`, `UNLEASH THE ROAD`)**:
   - Conduct formal trademark clearance searches in target jurisdictions (e.g., IP India Trade Marks Registry, EUIPO, USPTO) prior to commercial franchise release or trademark registration.
4. **Published Privacy Policy & Security Contact Email**:
   - Finalize `[OWNER NAME]` and `[VERIFIED CONTACT EMAIL]` in `docs/compliance/PRIVACY_POLICY_DRAFT.md`, host an accessible `/privacy` route or link if expanding to commercial/EEA/UK/Indian commercial operations (mandatory prior to DPDP Rules 2025 Phase 3 enforcement on **May 13, 2027**).
   - Enable GitHub Private Vulnerability Reporting & security contact in repository settings.
5. **Production Vercel Deployment Header Verification**:
   - After pushing `vercel.json` changes to `main`, run `curl -I https://astrixor.vercel.app` (or inspect Chrome DevTools Network Headers) on the live Vercel URL to verify all 6 security headers are emitted by Vercel's edge proxy.
6. **Manual Accessibility & Real-Device Testing (WCAG 2.2 / Physical Devices)**:
   - Automated Playwright checks do not substitute for manual testing with screen readers (NVDA/VoiceOver), keyboard-only focus traversal across menus/settings, browser zoom at 200%, and real mobile hardware WebGL/WebRTC cross-network testing.
