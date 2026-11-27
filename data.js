// FreelanceHub dataset
// Budgets are in INR. Listings are representative of the kinds of projects
// posted on public freelance marketplaces and government/enterprise tender portals.
// Each listing links to live searches on real platforms for current openings.

window.TIERS = [
  { id: "micro",      name: "Micro",      min: 1000,       max: 10000,       desc: "Quick gigs, single tasks" },
  { id: "small",      name: "Small",      min: 10000,      max: 100000,      desc: "Websites, campaigns, short builds" },
  { id: "mid",        name: "Mid",        min: 100000,     max: 1000000,     desc: "Apps, products, retainers" },
  { id: "large",      name: "Large",      min: 1000000,    max: 10000000,    desc: "Platforms, agency contracts" },
  { id: "enterprise", name: "Enterprise", min: 10000000,   max: 100000000,   desc: "Corporate & state-level programs" },
  { id: "mega",       name: "Mega",       min: 100000000,  max: 1000000000,  desc: "National tenders & turnkey systems" }
];

window.CATEGORIES = [
  "Web Development", "Mobile Apps", "Design & Creative", "Writing & Translation",
  "Digital Marketing", "Video & Animation", "Data & AI", "Admin & Support",
  "Finance & Legal", "Engineering & CAD", "IT & Cloud", "Government Tender", "Consulting"
];

// [title, category, minBudget, maxBudget, type, duration, skills, source, location, description]
const RAW = [
  // ---------- MICRO ₹1k – ₹10k ----------
  ["Logo design for a home bakery", "Design & Creative", 1000, 3000, "Fixed", "2 days", "Illustrator, Branding", "Fiverr", "Remote", "Simple modern logo with 3 concepts and 2 revisions. Source files required."],
  ["Convert 20-page PDF to editable Word", "Admin & Support", 1000, 2000, "Fixed", "1 day", "MS Word, Data Entry", "Freelancer", "Remote", "Retype scanned PDF into a cleanly formatted Word document with tables."],
  ["Instagram post designs (10 creatives)", "Design & Creative", 2000, 5000, "Fixed", "3 days", "Canva, Photoshop", "Fiverr", "Remote", "Festive-season creatives for a clothing boutique, brand colours provided."],
  ["Fix WordPress contact form not sending email", "Web Development", 1500, 4000, "Fixed", "1 day", "WordPress, SMTP, PHP", "Upwork", "Remote", "Contact Form 7 emails are not delivered; configure SMTP and test."],
  ["Hindi to English translation – 3,000 words", "Writing & Translation", 2500, 6000, "Fixed", "3 days", "Hindi, English, Translation", "Truelancer", "Remote", "Translate a product brochure; native-level English required."],
  ["YouTube video editing – 10 min vlog", "Video & Animation", 2000, 5000, "Fixed", "2 days", "Premiere Pro, Captions", "Fiverr", "Remote", "Cut, colour, add subtitles and background music for a travel vlog."],
  ["Excel dashboard for monthly sales", "Data & AI", 3000, 8000, "Fixed", "3 days", "Excel, Pivot Tables", "Upwork", "Remote", "Build an auto-updating sales dashboard with charts and slicers."],
  ["Write 5 SEO blog posts (800 words)", "Writing & Translation", 3000, 7500, "Fixed", "1 week", "SEO Writing, Research", "PeoplePerHour", "Remote", "Health & wellness niche, keyword list will be shared."],
  ["Resume + LinkedIn profile rewrite", "Writing & Translation", 1500, 4000, "Fixed", "2 days", "Copywriting, LinkedIn", "Fiverr", "Remote", "Senior software engineer profile, ATS-friendly format."],
  ["Virtual assistant – 20 hrs data entry", "Admin & Support", 4000, 9000, "Hourly", "1 week", "Google Sheets, Typing", "Upwork", "Remote", "Enter product catalog data from supplier sheets into Shopify."],
  ["GST filing for small proprietorship", "Finance & Legal", 1500, 5000, "Fixed", "Monthly", "GST, Tally", "Truelancer", "Remote / India", "Monthly GSTR-1 and GSTR-3B filing for a retail shop."],
  ["Product photo background removal (100 images)", "Design & Creative", 1000, 3000, "Fixed", "2 days", "Photoshop", "Freelancer", "Remote", "White background, consistent shadows, Amazon-ready."],
  ["Python script to scrape public price list", "Data & AI", 3000, 9000, "Fixed", "3 days", "Python, BeautifulSoup", "Freelancer", "Remote", "Scrape a public catalog to CSV daily; respect robots.txt."],
  ["Voice-over in Hindi – 2 min explainer", "Video & Animation", 2000, 6000, "Fixed", "2 days", "Voice Over, Audio", "Fiverr", "Remote", "Warm male voice, studio-quality WAV."],

  // ---------- SMALL ₹10k – ₹1L ----------
  ["Business website for a CA firm (8 pages)", "Web Development", 15000, 40000, "Fixed", "3 weeks", "WordPress, Elementor, SEO", "Truelancer", "Remote / India", "Responsive site with service pages, blog, WhatsApp chat and enquiry form."],
  ["Shopify store setup + 50 products", "Web Development", 20000, 60000, "Fixed", "3 weeks", "Shopify, Liquid", "Upwork", "Remote", "Theme customisation, payment gateway (Razorpay), shipping rules."],
  ["Google Ads campaign management – 1 month", "Digital Marketing", 15000, 35000, "Fixed", "1 month", "Google Ads, Analytics", "Upwork", "Remote", "Lead-gen campaigns for a real-estate developer, weekly reporting."],
  ["Brand identity kit for D2C startup", "Design & Creative", 25000, 80000, "Fixed", "4 weeks", "Branding, Figma, Typography", "Behance / Contra", "Remote", "Logo, colour system, packaging mockups and brand guidelines."],
  ["2-minute 2D explainer animation", "Video & Animation", 30000, 90000, "Fixed", "4 weeks", "After Effects, Scriptwriting", "Fiverr", "Remote", "Fintech product explainer, script + storyboard + animation."],
  ["Landing page in React + Tailwind", "Web Development", 12000, 30000, "Fixed", "1 week", "React, Tailwind CSS", "Freelancer", "Remote", "Pixel-perfect conversion from Figma, Lighthouse score > 90."],
  ["Social media management – 3 months", "Digital Marketing", 30000, 90000, "Fixed", "3 months", "Instagram, Content Calendar", "Truelancer", "Remote", "12 posts + 8 reels per month for a café chain."],
  ["Technical documentation for REST API", "Writing & Translation", 20000, 50000, "Fixed", "3 weeks", "Technical Writing, OpenAPI", "Upwork", "Remote", "Developer docs, quick-start guides and code samples."],
  ["Chatbot for WhatsApp customer support", "Data & AI", 30000, 95000, "Fixed", "3 weeks", "WhatsApp API, Node.js, LLM", "Freelancer", "Remote", "Answer FAQs, capture leads, hand off to human agents."],
  ["3D product renders – 10 SKUs", "Engineering & CAD", 25000, 70000, "Fixed", "2 weeks", "Blender, KeyShot", "Upwork", "Remote", "Photorealistic renders of kitchen appliances for e-commerce."],
  ["Bookkeeping & reconciliation – quarterly", "Finance & Legal", 15000, 45000, "Fixed", "3 months", "Tally, Zoho Books", "Truelancer", "Remote / India", "Bank reconciliation, vendor ledgers and MIS reports."],
  ["Trademark search & filing", "Finance & Legal", 10000, 25000, "Fixed", "2 weeks", "IP Law, TM Filing", "LawRato / Upwork", "India", "Search, class selection and filing for 2 classes."],
  ["Power BI report from SQL database", "Data & AI", 25000, 75000, "Fixed", "2 weeks", "Power BI, SQL, DAX", "Upwork", "Remote", "Operations dashboard with row-level security."],
  ["AWS migration of a small PHP app", "IT & Cloud", 35000, 95000, "Fixed", "3 weeks", "AWS, Docker, Linux", "Toptal / Upwork", "Remote", "Move from shared hosting to EC2/RDS with CI/CD and backups."],
  ["Pitch deck design for seed round", "Consulting", 20000, 60000, "Fixed", "2 weeks", "Storytelling, PowerPoint", "Contra", "Remote", "15-slide investor deck with financial charts."],

  // ---------- MID ₹1L – ₹10L ----------
  ["Food delivery mobile app (Android + iOS)", "Mobile Apps", 300000, 900000, "Fixed", "4 months", "Flutter, Firebase, Maps", "Upwork", "Remote", "Customer, restaurant and rider apps with live tracking and payments."],
  ["Custom CRM for real-estate agency", "Web Development", 200000, 600000, "Fixed", "3 months", "Laravel, Vue, MySQL", "Freelancer", "Remote / India", "Leads, site visits, bookings, WhatsApp integration and reports."],
  ["E-learning platform with video courses", "Web Development", 250000, 800000, "Fixed", "4 months", "Next.js, Node.js, AWS", "Toptal", "Remote", "Course builder, DRM video, quizzes, certificates, subscriptions."],
  ["AI resume-screening tool (MVP)", "Data & AI", 300000, 900000, "Fixed", "3 months", "Python, LLMs, FastAPI", "Upwork", "Remote", "Parse CVs, rank against JD, recruiter dashboard."],
  ["Corporate film – 5 minute brand documentary", "Video & Animation", 150000, 500000, "Fixed", "6 weeks", "Cinematography, Editing", "Behance / Direct", "On-site, Mumbai", "Shoot at 2 factories, interviews, drone footage, colour grade."],
  ["Performance marketing retainer – 6 months", "Digital Marketing", 300000, 900000, "Fixed", "6 months", "Meta Ads, Google Ads, CRO", "Upwork", "Remote", "D2C skincare brand, ₹10L/month ad spend, ROAS targets."],
  ["Fractional CFO – 6 month engagement", "Finance & Legal", 400000, 1000000, "Hourly", "6 months", "FP&A, Fundraising", "Toptal / Catalant", "Remote", "Financial model, investor reporting, Series A prep."],
  ["ERP implementation (Odoo) for manufacturer", "IT & Cloud", 400000, 1000000, "Fixed", "5 months", "Odoo, Python, PostgreSQL", "Freelancer", "Hybrid, Pune", "Inventory, purchase, MRP, accounting modules and data migration."],
  ["UI/UX redesign of fintech app", "Design & Creative", 150000, 450000, "Fixed", "2 months", "Figma, UX Research", "Toptal", "Remote", "User interviews, IA, design system, high-fidelity prototypes."],
  ["Mechanical design of agricultural drone frame", "Engineering & CAD", 200000, 700000, "Fixed", "3 months", "SolidWorks, FEA", "Upwork", "Remote", "Lightweight carbon frame, payload 10 kg, simulation reports."],
  ["Computer vision quality inspection PoC", "Data & AI", 400000, 950000, "Fixed", "3 months", "PyTorch, OpenCV, Edge", "Toptal", "Hybrid", "Detect defects on a packaging line using cameras + Jetson."],
  ["Website + app localization into 10 Indian languages", "Writing & Translation", 150000, 400000, "Fixed", "2 months", "Localization, Translation", "ProZ / Upwork", "Remote", "~120k words, glossary management and QA."],
  ["SOC 2 readiness consulting", "Consulting", 300000, 900000, "Fixed", "3 months", "Security, Compliance", "Catalant", "Remote", "Gap assessment, policies, evidence collection for audit."],

  // ---------- LARGE ₹10L – ₹1Cr ----------
  ["Hospital management system (multi-branch)", "Web Development", 1500000, 5000000, "Fixed", "9 months", "Java, Spring, React, HL7", "Direct / RFP", "Hybrid, India", "OPD, IPD, pharmacy, lab, billing and insurance (TPA) modules."],
  ["Fintech lending platform with KYC", "Web Development", 2500000, 8000000, "Fixed", "10 months", "Node.js, Kotlin, AWS, Aadhaar eKYC", "Toptal", "Remote", "Loan origination, credit scoring, NACH, RBI-compliant data handling."],
  ["Super-app for a retail chain (3 apps + admin)", "Mobile Apps", 2000000, 6000000, "Fixed", "8 months", "React Native, Microservices", "Upwork Enterprise", "Remote", "Loyalty, ordering, store locator, wallet, analytics."],
  ["Data lake & BI modernisation", "IT & Cloud", 2000000, 7500000, "Fixed", "9 months", "Azure, Databricks, dbt", "Catalant", "Hybrid", "Migrate 40 legacy reports to a governed lakehouse."],
  ["Generative-AI customer support agent", "Data & AI", 1500000, 4500000, "Fixed", "6 months", "LLMs, RAG, Vector DBs", "Toptal", "Remote", "Multilingual agent integrated with ticketing and order systems."],
  ["Annual video production contract – 60 films", "Video & Animation", 1200000, 4000000, "Fixed", "12 months", "Production, Animation", "Direct / RFP", "Pan-India", "Product, training and social films for an FMCG brand."],
  ["State tourism website & mobile app", "Government Tender", 3000000, 9000000, "Tender", "12 months", "Web, Mobile, GIGW", "GeM / CPPP", "India", "Bilingual portal, booking, GIGW & accessibility compliance, 3-yr AMC."],
  ["Industrial plant 3D modelling & BIM", "Engineering & CAD", 1500000, 5000000, "Fixed", "8 months", "Revit, Navisworks, BIM", "Upwork", "Hybrid", "Laser-scan to BIM for a refinery unit, clash detection."],
  ["Digital transformation advisory – NBFC", "Consulting", 2500000, 9000000, "Fixed", "12 months", "Strategy, Architecture", "Catalant / Direct", "Mumbai", "Target architecture, vendor selection, PMO support."],
  ["Integrated marketing – national launch", "Digital Marketing", 2000000, 8000000, "Fixed", "6 months", "Media Planning, Influencer", "Direct / RFP", "Pan-India", "Launch of an EV two-wheeler: digital, influencer and PR."],

  // ---------- ENTERPRISE ₹1Cr – ₹10Cr ----------
  ["Core banking integration & digital channels", "IT & Cloud", 20000000, 80000000, "Fixed", "18 months", "Finacle, APIs, Mobile Banking", "RFP / Direct", "India", "Co-operative bank: internet + mobile banking, UPI and API gateway."],
  ["Smart-city command & control centre software", "Government Tender", 30000000, 95000000, "Tender", "24 months", "IoT, GIS, Video Analytics", "CPPP / State e-Proc", "India", "Integrate traffic, surveillance, utilities and emergency response."],
  ["Enterprise e-commerce re-platforming", "Web Development", 15000000, 50000000, "Fixed", "14 months", "Headless Commerce, Microservices", "RFP / Direct", "Hybrid", "Move a ₹1,000 Cr GMV retailer to headless architecture."],
  ["AI-driven fraud detection for insurer", "Data & AI", 12000000, 40000000, "Fixed", "12 months", "ML, Graph Analytics, Streaming", "RFP / Direct", "Hybrid", "Real-time claim scoring and investigator workbench."],
  ["University ERP & LMS rollout", "Government Tender", 10000000, 35000000, "Tender", "18 months", "ERP, LMS, Cloud", "GeM", "India", "Admissions, exams, fees, HR, LMS for 40,000 students."],
  ["Telemedicine platform for state health dept.", "Government Tender", 25000000, 90000000, "Tender", "24 months", "Video, EHR, ABDM", "CPPP / GeM", "India", "Hub-and-spoke teleconsultation, ABDM-compliant health records."],
  ["Managed cloud & SOC services – 3 years", "IT & Cloud", 20000000, 60000000, "Fixed", "36 months", "AWS, SIEM, 24x7 Ops", "RFP / Direct", "India", "24x7 operations, security monitoring and compliance."],
  ["Plant automation & SCADA engineering", "Engineering & CAD", 15000000, 70000000, "Fixed", "18 months", "PLC, SCADA, OT Security", "RFP / Direct", "On-site", "Brownfield automation for a cement plant."],

  // ---------- MEGA ₹10Cr – ₹100Cr ----------
  ["Statewide e-governance service delivery platform", "Government Tender", 150000000, 600000000, "Tender", "36 months", "Microservices, Aadhaar, DigiLocker", "CPPP / State e-Proc", "India", "300+ citizen services, payment gateway, 5-year O&M."],
  ["National-scale learning platform (K-12)", "Government Tender", 200000000, 800000000, "Tender", "36 months", "Scalable Web, CDN, Content", "CPPP", "India", "Multilingual content delivery to crore+ students, offline-first apps."],
  ["Intelligent traffic management system – metro city", "Government Tender", 300000000, 1000000000, "Tender", "36 months", "ANPR, Adaptive Signals, AI", "State e-Proc", "India", "500 junctions, e-challan integration, control room."],
  ["Bank-wide digital transformation programme", "Consulting", 150000000, 500000000, "Fixed", "36 months", "Architecture, Cloud, PMO", "RFP / Direct", "India", "Turnkey modernisation of channels, data and core systems."],
  ["Railway passenger information & CCTV system", "Government Tender", 250000000, 900000000, "Tender", "30 months", "Video Surveillance, Displays, NOC", "IREPS / CPPP", "India", "Network-wide PIS, CCTV and central monitoring for a zone."],
  ["Enterprise data centre build & managed services", "IT & Cloud", 200000000, 1000000000, "Fixed", "48 months", "Data Centre, Networking, DR", "RFP / GeM", "India", "Tier-III DC, DR site, 5-year managed services."],
  ["Defence training simulator software", "Engineering & CAD", 100000000, 500000000, "Tender", "36 months", "Simulation, Unity/Unreal, Hardware", "DPP / Defence e-Proc", "India", "Driving & gunnery simulators with instructor stations."]
];

window.SAMPLE_PROJECTS = RAW.map((r, i) => ({
  id: "p" + (i + 1),
  title: r[0], category: r[1], min: r[2], max: r[3], type: r[4],
  duration: r[5], skills: r[6].split(",").map(s => s.trim()),
  source: r[7], location: r[8], description: r[9],
  posted: Date.now() - ((i * 37) % 21 + 1) * 86400000
}));

// Real marketplaces & tender portals, with the budget range they typically serve.
window.PLATFORMS = [
  { name: "Upwork", url: "https://www.upwork.com", search: "https://www.upwork.com/nx/search/jobs/?q=", range: [1000, 10000000], kind: "Marketplace", note: "Largest global marketplace; fixed & hourly jobs." },
  { name: "Freelancer", url: "https://www.freelancer.com", search: "https://www.freelancer.com/jobs?keyword=", range: [1000, 5000000], kind: "Marketplace", note: "Bidding-based projects and contests." },
  { name: "Fiverr", url: "https://www.fiverr.com", search: "https://www.fiverr.com/search/gigs?query=", range: [1000, 500000], kind: "Gig marketplace", note: "Sell packaged services (gigs)." },
  { name: "Truelancer", url: "https://www.truelancer.com", search: "https://www.truelancer.com/freelance-projects?q=", range: [1000, 1000000], kind: "Marketplace (India)", note: "India-focused, INR payments." },
  { name: "PeoplePerHour", url: "https://www.peopleperhour.com", search: "https://www.peopleperhour.com/freelance-jobs?q=", range: [2000, 1000000], kind: "Marketplace", note: "UK/EU clients, hourlies." },
  { name: "Guru", url: "https://www.guru.com", search: "https://www.guru.com/d/jobs/q/", range: [2000, 2000000], kind: "Marketplace", note: "Workrooms and milestone payments." },
  { name: "Toptal", url: "https://www.toptal.com", search: null, range: [200000, 50000000], kind: "Vetted network", note: "Top 3% talent; long engagements." },
  { name: "Contra", url: "https://contra.com", search: null, range: [10000, 2000000], kind: "Commission-free", note: "Portfolio-led, zero commission." },
  { name: "Behance", url: "https://www.behance.net/joblist", search: null, range: [10000, 2000000], kind: "Creative jobs", note: "Design and creative freelance jobs." },
  { name: "99designs", url: "https://99designs.com", search: null, range: [10000, 300000], kind: "Design contests", note: "Logo, packaging, web design contests." },
  { name: "Internshala (Freelance)", url: "https://internshala.com", search: null, range: [1000, 100000], kind: "India", note: "Entry-level and student gigs." },
  { name: "WorkIndia / Apna", url: "https://apna.co", search: null, range: [1000, 50000], kind: "India", note: "Local and part-time work." },
  { name: "LinkedIn Services", url: "https://www.linkedin.com/services", search: null, range: [10000, 5000000], kind: "Professional network", note: "Service pages and B2B leads." },
  { name: "Catalant", url: "https://gocatalant.com", search: null, range: [1000000, 100000000], kind: "Consulting", note: "Independent consultants for enterprises." },
  { name: "ProZ", url: "https://www.proz.com", search: null, range: [2000, 2000000], kind: "Translation", note: "Translation and localization jobs." },
  { name: "GeM (Government e-Marketplace)", url: "https://gem.gov.in", search: null, range: [10000, 1000000000], kind: "Government (India)", note: "Govt. procurement of goods & services; register as seller." },
  { name: "CPPP – Central Public Procurement", url: "https://eprocure.gov.in/cppp/", search: null, range: [1000000, 1000000000], kind: "Government tenders", note: "Central & state tenders incl. IT projects." },
  { name: "IREPS (Indian Railways)", url: "https://www.ireps.gov.in", search: null, range: [1000000, 1000000000], kind: "Government tenders", note: "Railway works and IT tenders." },
  { name: "Defence e-Procurement", url: "https://defproc.gov.in", search: null, range: [10000000, 1000000000], kind: "Government tenders", note: "Defence procurement portal." },
  { name: "World Bank / ADB Procurement", url: "https://projects.worldbank.org/en/projects-operations/procurement", search: null, range: [10000000, 1000000000], kind: "International tenders", note: "Consulting & IT contracts on funded projects." }
];
