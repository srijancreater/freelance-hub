# FreelanceHub — freelance projects from ₹1K to ₹100 Cr

A fast, zero-dependency web app for discovering freelance projects and tenders across six budget tiers:

| Tier | Budget |
|---|---|
| Micro | ₹1K – ₹10K |
| Small | ₹10K – ₹1L |
| Mid | ₹1L – ₹10L |
| Large | ₹10L – ₹1 Cr |
| Enterprise | ₹1 Cr – ₹10 Cr |
| Mega | ₹10 Cr – ₹100 Cr |

## Live data
- **Live Freelance**: open projects from the Freelancer.com public API (`/api/freelance`), with the real project ID, budget converted to ₹, bid count, average bid, closing date, skills, full description and a direct **Apply** link.
- **Govt Tenders**: World Bank-financed tenders from Indian central & state agencies (`/api/tenders`), with notice ID, bid reference number, buyer, contact, deadline, notice text, and **past winners**: every contract already awarded under the same funding project, with the winning bidder, contract value and competing bidders.
- CPPP and GeM don't publish a public data feed, so the app links to them directly.

## Apply on FreelanceHub
- **Hub Jobs**: clients post projects on FreelanceHub (`/api/projects`) and freelancers apply right on the page (`/api/applications`). Applications go straight to the client.
- Posted projects and applications are stored in a **private** Vercel Blob store (`BLOB_READ_WRITE_TOKEN`). Applicant contact details are visible only to the poster, who holds a private manage key (or the manage link `/#manage=<id>.<key>`).
- **Freelancer.com projects**: the Apply button opens a proposal composer on FreelanceHub. It copies the proposal and opens the project for the final "Place bid", because Freelancer.com only accepts bids from signed-in accounts.
- **Govt tenders**: the Apply button opens a bid checklist and tracker. Bids are submitted on the official e-procurement portal with a DSC.
- **My Apps**: one tracker for every application, with status (Applied → Shortlisted → Won…) and deadlines.

## Features
- 67 representative projects across 13 categories (web, mobile, design, AI, marketing, CAD, govt. tenders…)
- Log-scale budget slider, tier chips, search, category, engagement type and sort
- **Find live listings**: each project links to live searches on Upwork, Freelancer, Fiverr, Truelancer, PeoplePerHour, Guru, plus GeM, CPPP, IREPS and other tender portals for large budgets
- Directory of 20 marketplaces and procurement portals with the budget range each one serves
- Post your own project, and save/bookmark projects (stored in the browser)
- Light/dark theme, responsive layout

## Featured listings (Razorpay)
- A poster can pin their FreelanceHub project to the top of **Hub Jobs** for 30 days from **My projects → ⭐ Feature**.
- Paid with Razorpay Checkout (UPI, cards, netbanking, wallets). `/api/feature` creates the order on the server, verifies Razorpay's signature, then re-reads the order from Razorpay before marking the project featured, so the price and project can't be changed in the browser.
- Set in Vercel → Environment Variables: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` (use `rzp_test_…` keys first), optional `FEATURE_PRICE_INR` (default 499). Without keys the Feature button stays hidden.

## Run locally
```bash
npx vercel dev
```
The `/api` routes are Vercel serverless functions. A plain static server (`python3 -m http.server`) still serves the Budget Guide, but the live tabs need the functions.

## Deploy
Static site, so no build step. Import the repo in Vercel and deploy with the default settings.

## Editing data
Projects and platforms live in `data.js`.
