# INCIDENT_RESPONSE_PLAN.md

Practical security, privacy, dependency, and availability incident response procedure tailored to **ASTRIXOR**'s static client-side + P2P WebRTC architecture.

## Scope Assessment
ASTRIXOR stores **zero centralized user databases, credentials, or payment data**. Realistic incident scenarios are therefore:
1. **Supply-Chain / Compromised npm Dependency or Build Pipeline** (e.g., malicious code injected into `dist/`).
2. **Malicious P2P Client / Abuse in Public Multiplayer Rooms** (DoS spam, malformed telemetry, spoofed race commands).
3. **DNS / Hosting Account Compromise (Vercel / GitHub)**.
4. **Unexpected Third-Party Relay Outage or Abuse**.

## Response Phases

### 1. Detection & Triage
- Monitor `npm audit`, GitHub Dependabot alerts, Vercel deployment logs, and browser console/CSP violation reports.
- Verify blast radius: inspect whether malicious code was deployed to `main` / `astrixor.vercel.app`.

### 2. Immediate Containment
- **Hosting / Code Incident**: In Vercel Dashboard, immediately **Rollback** production to the last known verified deployment or **Pause** the project; revert the suspect commit or restore `backup/pre-compliance-audit` / clean git tag, and revoke/rotate GitHub & Vercel tokens/sessions.
- **P2P Relay Incident**: Remove compromised relay URLs from `src/multiplayer/multiplayerClient.ts` and `vercel.json` `connect-src`, rebuild, and deploy.
- **Vulnerable Dependency**: Pin safe version or remove dependency, rebuild (`npm run build`), re-run `npm audit`, and deploy.

### 3. Eradication & Verification
- Re-verify clean build, zero CSP violations, and exact bundle integrity (`dist/`).
- Confirm all `localStorage` keys only hold client-side settings/records (zero server PII impact).

### 4. Regulatory / Breach Notification Check
- **India (CERT-In Directions, 2022 & DPDP Rules, 2025)**: Because ASTRIXOR does not centrally host, collect, or retain user personal data on an owned backend server, a typical client-only game bug does not expose a centralized PII database. However, if hosting infrastructure compromise (e.g., XSS/malicious script served on the domain or Vercel account breach) occurs:
  - Organizations covered by CERT-In Directions (including service providers/intermediaries/body corporates operating in India) may face a **6-hour reporting window** (`incident@cert-in.org.in`) for covered cyber incidents; legal counsel should verify applicability immediately upon any confirmed hosting/domain compromise.
  - Under **DPDP Act 2023 / DPDP Rules 2025 Rule 7** (effective **May 13, 2027**), Data Fiduciaries must notify the Data Protection Board of India and affected Data Principals upon personal data breaches. Confirm with Indian counsel if any commercial/data-collection expansion changes ASTRIXOR's status.
- **EU/UK (GDPR / UK GDPR)**: 72-hour supervisory authority notification applies only where a personal data breach creating risk to rights/freedoms occurs under controller responsibility.

### 5. Post-Incident Review
- Record root cause, affected commit SHA, remediation steps, and update `docs/compliance/REMEDIATION_CHANGELOG.md`.
