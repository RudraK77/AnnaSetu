# AnnaSetu

**Vibe-A-Thon 2026 / Round 1 / PS 08 — Perishable Surplus Food Matching & Redistribution**

Open the live demo · Public repository

A wedding hall has 300 surplus servings and 90 minutes left. The highest-ranked centre can collect only 120 servings. AnnaSetu helps a coordinator split the batch across nearby centres and revise the plan if a pickup falls through.

## Target Users

- **Food Donors:** Restaurants, hotels, wedding halls and caterers managing surplus food.
- **Recipient Organisations:** NGOs, shelters and community kitchens accepting food donations within their available capacity.
- **Food Rescue Coordinators:** Individuals responsible for matching donations, coordinating pickups and managing last-minute cancellations.
  
## Signature feature — Smart Split and automatic replanning

A ranked list tells a donor whom to call first. Coordinators also need to know how much each centre can take. Smart Split compares groups of up to three independent pickups, maximises assigned quantity and breaks ties using the shortest combined direct distance. If a centre cancels, the planner recomputes the split and shows any shortfall.

### Try the demo in 90 seconds

1. Choose **Open desk**, then **Reset demo** to start with a fresh deadline.
2. Click **Find Best Match**. Inspect the Groq explanation or the clearly labelled local fallback. Open a recipient card for the individual score breakdown.
3. Under **Donation history**, click **Save plan**. Return to the allocation plan and cancel **Aadhar Shelter**.
4. Compare the new plan with the saved snapshot. Under **Simulator**, increase the added delay to 90 minutes. Every candidate now misses the deadline.
5. Reset the demo. To test expiry, create a donation with a deadline one minute ahead. Watch the countdown lock the batch.

| Fictional centre | Initial servings | After Aadhar cancels |
| --- | --- | --- |
| Jeevan Foundation | 120 | 120 |
| Aadhar Shelter | 100 | 0 |
| Seva Kitchen | 80 | 80 |
| Udaan Trust | 0 | 100 |
| **Total proposed** | **300** | **300** |

These figures describe one simulated plan. The application does not confirm deliveries or certify food safety.

## How the planner works

- Donors enter food category, quantity in servings or kg, preparation time, storage condition, coordinates and a consumption deadline.
- The urgency index measures the percentage of the preparation-to-deadline window that has elapsed. Storage is recorded only.
- The engine checks eight fictional Amravati centres. It excludes cancelled, closed, incompatible and late candidates. Asha operates from 10 am to 5 pm IST. Nirmal accepts produce only.
- Estimated minutes equal `ceil(10 + 5 × direct distance in km) + simulated delay`. Each handover must precede the donor’s deadline. The Leaflet map shows straight lines. It uses OpenStreetMap tiles when online.
- Individual scores use 30 points for proximity, 35 for capacity fit and 35 for remaining time after handover. The three highest individual scores can differ from the best group.
- With eight centres, there are at most 92 distinct nonempty groups of size one to three. The current implementation scans 255 bit masks. This approach suits the small demo roster.

## AI action and architecture

React and TypeScript run the planner in the browser. **Find Best Match** sends a proposed allocation to the Vercel function at `/api/explain`. Groq explains the quantities and estimated collection times. The model cannot modify the plan. If the request fails, the browser can still calculate the allocation.

The server keeps the API key private. The explanation needs centre IDs, quantities and estimated pickup times. Plan history stays in local browser storage, with up to 20 snapshots. Use fictional inputs.

## Technology stack

| Component | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling and motion | CSS, CSS keyframes, Intersection Observer, Lucide |
| Maps | Leaflet and OpenStreetMap |
| Matching engine | TypeScript weighted scoring and bitmask enumeration |
| AI backend | Node.js, Vercel Functions, Groq GPT-OSS-20B |
| Persistence | Browser LocalStorage |
| Testing and hosting | Node.js Test Runner, GitHub and Vercel |

## Run locally

Use Node.js 24 and npm in the repository root.

```bash
npm ci
npm test
npm run dev
```

Open the URL printed by Vite. Plain Vite runs the local fallback. Run `npm run build` to produce `dist`.

## Deploy on Vercel

Import the repository root, including the api directory. Select Vite and use the production build above. Set these server-side variables in the production environment and redeploy.

| Variable | Purpose |
| --- | --- |
| GROQ_API_KEY | Create a private key in the Groq console. Never commit it or use a VITE_ prefix. |
| GROQ_MODEL | Set to `openai/gpt-oss-20b`. The published source needs this override. |

Verify that **Find Best Match** displays a complete explanation after the Groq label. An HTTP 200 with empty text is insufficient. Before wider use, add request throttling and provider spending limits.

## Vibe Log

The team used ChatGPT and Codex for planning, code generation, interface revisions, tests and debugging. Groq supplies explanations at runtime. The prompts below summarise the working conversations.

| Stage | Prompt or decision | What changed and how we checked it |
| --- | --- | --- |
| Scope | Compare all ten briefs and choose a demo with technical depth. | We chose PS 08 and used cancellation to test whether a ranking alone was enough. |
| Matching | Split 300 servings across eligible centres and reassign cancelled pickups. | Codex implemented the TypeScript search. Tests check expiry, delays, capacity limits and cancellation. |
| Frontend v1–v2 | Build a working rescue desk, add score details and a cancellation demo. | Created the donation form, map, matching console, live countdown and local history. Tested donation creation and cancellation in Chromium. |
| Frontend v3 | Use bold typography, smooth scrolling and a coherent landing page. | Added original AnnaSetu content, animated backgrounds, feature navigation and scroll transitions. |
| Frontend v4 | Improve the recipient network and history while preserving existing features. | Added ranked cards, score meters, a table toggle, expandable history and a Save Plan action. Browser checks covered the card switch, saving and restoring a centre. |
| Deployment | Keep the key on the server and explain the computed split. | The team deployed on Vercel. An initial 502 prompted a model change, followed by an empty response with HTTP 200. |
| Debugging | Increase the completion budget and verify actual response content. | The team committed the change. A live request returned a nonempty explanation with the correct 120, 100 and 80 split. |

On 20 December 2026, the public repository passed all three algorithm tests and built successfully. A live POST request to the deployed endpoint returned HTTP 200 with a nonempty explanation for a 300-serving sample allocation. The published API uses the GROQ_MODEL environment override. The source still defaults to an older model if that variable is absent. The live integration and the browser prototype were tested separately.

### Team contribution

Our team chose PS 08, defined and refined the feature scope, directed the visual design, configured the Groq model and API key, published the repository and deployed the project on Vercel. During debugging, we changed the model configuration and committed the increased completion-token allowance to resolve an empty response.

AI assisted with research, architecture planning, implementation, interface revisions, automated tests and debugging. Groq is used in the running application to explain proposed allocations.

## Next steps

Real operations would require verified recipients, atomic capacity reservations, actual travel times, recipient acceptance and handover records. The prototype models one batch at a time and assumes each centre can collect independently.
