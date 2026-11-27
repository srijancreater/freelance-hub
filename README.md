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

## Features
- 67 representative projects across 13 categories (web, mobile, design, AI, marketing, CAD, govt. tenders…)
- Log-scale budget slider, tier chips, search, category, engagement type and sort
- **Find live listings**: each project links to live searches on Upwork, Freelancer, Fiverr, Truelancer, PeoplePerHour, Guru, plus GeM, CPPP, IREPS and other tender portals for large budgets
- Directory of 20 marketplaces and procurement portals with the budget range each one serves
- Post your own project, and save/bookmark projects (stored in the browser)
- Light/dark theme, responsive layout

## Run locally
```bash
python3 -m http.server 8000
```
Open http://localhost:8000.

## Deploy
Static site, so no build step. Import the repo in Vercel and deploy with the default settings.

## Editing data
Projects and platforms live in `data.js`.
