# AnnaSetu • Vibe-A-Thon PS 08

A single-batch Amravati surplus food planning demo. All eight recipient centres are fictional. No dispatch or live capacity reservation takes place.

## Quick start
Use Node 24. Run `npm ci`, `npm test`, then `npm run dev`. Open the local URL printed by Vite. Run `npm run build` for a production build. Vite alone uses the local explanation.

## Judge walkthrough
Reset demo, click Find Best Match and inspect the three highest individual scores in Recipient network. Cancel Aadhar Shelter. Watch the plan and map change. Push delay to 90 minutes to see the infeasible state. Reset or create a donation with a deadline a minute away to test automatic locking.

## Signature feature • Smart Split and automatic replanning
Kitchen coordinators can lose part of a batch when the closest centre lacks space or cancels. We compare all eligible sets of one to three independent pickups, maximising assigned quantity and breaking ties by combined straight-line distance. No split exceeds remaining capacity. Cancel a recipient before pickup to release its share and recompute. Unassigned quantity stays visible.

## Assumptions
Individual score out of 100 = 30/(1+km/4) + 35 × min(1,capacity/quantity) + 35 × time fraction left after handover. ETA in minutes = ceil(10 + 5 × direct km) + simulated delay. Estimated handover must precede the deadline. Urgency is elapsed percentage from preparation to deadline. Hours use IST. Capacities represent remaining daily availability for one independent simulation. Storage is recorded only. Deadlines are donor supplied. No food safety, traffic, routing or delivery verification. Map tiles require internet. Local storage holds the last simulation on this device. Use fictional inputs only.

## Deployment
Publish the extracted project root including api/ to your public GitHub repository. Import it in Vercel with the Vite preset and dist output. For optional live explanations add GROQ_API_KEY as a server environment variable and optionally GROQ_MODEL for an available chat model. Redeploy and check for the Groq label. Never commit keys. Only numeric centre IDs, quantities and time estimates go to the model. Local calculation remains available if the API fails. Set provider usage limits and rate-limit /api/explain before public use.

## Vibe Log
- ChatGPT / Codex used the PS 08 PDF and team discussion to scaffold React, TypeScript, Vite and Leaflet, implement matching and generate tests.
- Design direction from the conversation included a 300-serving cancellation demo, visible eligibility reasons and a comparison with single-centre approaches.
- The optimiser owns feasibility. AI summarises an existing allocation. The browser discards stale responses after plan changes.
- Automated tests cover cancellation, expiry, delays, capacity and best possible coverage for varying quantities.
- Before submission, record your team's own modifications, model verification, deployment URL and test results here. Review and adapt the generated code to meet the event's original-work requirement.

## Frontend v2
Select a centre to inspect its score. Cancel Aadhar to see the change summary. History saves replaced plans locally and can be cleared. Direct links animate unless reduced motion is enabled. Manrope font licence included. Codex added these interactions and tested them in headless Chromium with map tile requests disabled.

## Frontend v3
Polyground-inspired landing and feature navigation by Codex with original AnnaSetu content, Fontsource typography, Lucide, CSS motion and IntersectionObserver. Use Open desk to skip the introduction. Tested Chromium feature navigation, cancellation and history with tiles disabled.

## V4
Codex added the card/table switch, score meters, local snapshot saving and expandable history. Tested the standalone version in Chromium with simulated centres and offline map mode.
