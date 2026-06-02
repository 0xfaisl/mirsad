# PRODUCT.md — MIRSAD Screening Console

**Register:** product (the design serves the task; the tool disappears into the work).

## Product purpose
MIRSAD screens a person-name against open sanctions/PEP lists (OFAC SDN + UN) across Arabic and Latin scripts, and returns ranked candidate matches — each with a calibrated score and a human-readable reason. The console is the analyst's surface: type a name, read the ranked hits, open a match's dossier, see *why* it matched, and accept or dismiss.

## Users
A **financial-crime / compliance analyst**. Sits at a wide monitor in a dim operations room, screening names under time pressure, deciding fast whether a hit is a real sanctioned party or a false positive. They value speed, density, trust, and *explanation* — every decision may be audited by a regulator.

## Brand & tone
**The Watchtower.** Operational, serious, exact. The feeling is a calm command surface, not a thrill ride. Reference frame: **Palantir Gotham/Foundry** — restrained, austere, data-forward, power expressed through fluidity and density, never through effects. Confident and quiet.

## Anti-references (what this must NOT look like)
- Movie-hacker neon-green terminal / Matrix rain / sci-fi spectacle.
- SaaS-cream rounded-card dashboard (the generic Stripe-clone look).
- Glassmorphism, gradient text, decorative 3D, particle systems.
- A hero "big number" metric template.
- Anything that reads "AI made this" or "crypto landing page."

## Strategic principles
- **Explanation is first-class.** The "why it matched" (SHAP signals + which rules fired) is a primary surface, not a tooltip. This mirrors the regulator-grade explainability the whole project is built on.
- **Honesty on screen.** Show the calibrated score and confidence honestly; don't dress a 0.62 as a 0.99.
- **The tool disappears.** Earned familiarity. No invented affordances for standard tasks (search, list, detail, accept/dismiss).
- **Density with calm.** Data-dense where the analyst needs it; generous negative space everywhere else.
