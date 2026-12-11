# Nasor Hidar | Full-Stack Software Engineer · AI & Cybersecurity

<div align="center">
  <img alt="Three.js toon scene" src="https://img.shields.io/badge/3D-Three.js_r160_toon_shading-ff7eb6?style=for-the-badge&logo=three.js&logoColor=white"/>
  <img alt="GSAP 3" src="https://img.shields.io/badge/Motion-GSAP_3_&_ScrollTrigger-88ce02?style=for-the-badge&logo=greensock&logoColor=white"/>
  <img alt="Zero build" src="https://img.shields.io/badge/Build-none_·_GitHub_Pages_ready-5cc8ff?style=for-the-badge&logo=github"/>
</div>

<br/>

An **anime-style 3D portfolio** for **Nasor Hidar**: Full-Stack Software Engineer, Machine Learning researcher and usable-cybersecurity enthusiast. A cel-shaded Three.js sky world (sakura petals, toon clouds, a floating island with a waving chibi Nasor) sits behind manga-panel UI, RPG status cards, trading-card skills and a quest log.

🌍 **Live Website:** [nasorhidar.com](https://nasorhidar.com)  
📄 **Resume:** [Nasor_Hidar_Resume.pdf](./Nasor_Hidar_Resume.pdf)

> ✅ **Dec 2026:** IT internship at **Al-Arafah Islami Bank PLC** (ICT Division, Head Office, Aug 2026 – Dec 2026) completed.

---

## 🌸 Design & Motion System ("Sakura Sky")

### Look
- **Anime sky world:** gradient dawn sky with sun / moon, twinkling stars at night, banded toon clouds and falling sakura petals.
- **Cel shading:** `MeshToonMaterial` with a 3-step gradient map plus inverted-hull ink outlines on every mesh for the hand-drawn line look.
- **Manga UI:** thick ink borders, hard offset shadows, halftone corners, speech bubbles, hanko "完了 COMPLETE" stamps, sticker buttons and episode title cards.
- **Day / Night toggle:** the whole world (sky, fog, light, clouds, lanterns) and the UI palette cross-fade; choice is remembered in `localStorage`.
- **Type:** Dela Gothic One (display), M PLUS Rounded 1c (body), JetBrains Mono (code).

### 3D set pieces (`scene.js`, chosen by `<body data-scene>`)
| Page | Scene |
|---|---|
| Home | Floating sakura island, torii gate, stone lantern and a **chibi Nasor** (glasses, plaid blazer, NASA pin) that waves, blinks, follows the cursor and jumps when clicked |
| Projects | Five mini sky-islands, one per project (wheat + satellite, chat bubble + lock, spinning coin, YOLO-boxed mosquito, Gantt blocks) |
| Open Source | Giant torii gate, git-branch ribbons with a travelling "merge" orb, rising paper lanterns |
| Achievements | Golden trophy, gyroscope rings, orbiting stars, periodic fireworks |

Each set piece is anchored to the page's `.hero-visual` element, so it scrolls away with the page in true perspective.

### Animation (`app.js`)
- Anime **scene-wipe page transitions** with an "Episode 0X" title card (full card on first visit, quick wipe afterwards).
- Split-text title drops, scroll-triggered reveals, sticker pops, hanko stamp slam, striped progress bars, kinetic counters, typewriter terminal.
- Tilt + holo-glare skill cards, flip identity card, magnetic buttons, click sparkle bursts, parallax kanji, auto-hiding nav.

### Robustness
- Respects `prefers-reduced-motion` (slowed scene, no wipes, content always visible).
- Content stays visible if JS libraries or WebGL fail (CSS sky fallback).
- Pauses rendering when the tab is hidden; pixel ratio capped; fewer petals/clouds on mobile.

---

## 🛠️ Technical Skills & Engineering Pillars

| Domain | Technologies & Capabilities |
|---|---|
| **Scalable Systems & Full-Stack** | Django · Node.js · Express.js · React · Next.js · PostgreSQL · MongoDB · Docker · Kafka · WebSockets · REST APIs · ACID Transactions |
| **Human-Centered AI & Vision** | Python · TensorFlow · Scikit-Learn · YOLOv8 · OpenCV · Pandas · NumPy · Multi-Agent Systems · Data Wrangling · Edge AI |
| **Usable Privacy & Cybersecurity** | OWASP Top 10 · VAPT · Burp Suite · AES-256 · Stateless JWT · 3-Tier RBAC · CI/CD AppSec · Linux Hardening |
| **Competitive Programming** | Codeforces (Rating 1254, Pupil) · CodeChef (Rating 1244, 2★) · ICPC Asia Dhaka Regional · IEEEXtreme · 500+ Solves |

---

## 💡 Featured Projects & Deployments

| Project | Domain | Architecture & Highlights |
|---|---|---|
| **Krishi Bondhu AI** | Human-Centered AI | Multi-agent decision-support platform delivering climate-resilient crop rotation, soil parameter analysis, and real-time yield forecasting. Earned **Galactic Problem Solver** recognition at **NASA Space Apps Challenge 2026** with Team Nokkhotro. |
| **ChatNest** | Usable Privacy & Security | Full-stack secure messaging web application with stateless JWT auth and client-side AES-256 encrypted payload routing. Stress-tested and verified at **100+ concurrent WebSocket connections** with zero packet drop. |
| **SkillCurrency** | FinTech & Systems | Scalable financial and skills exchange hub built on Django and PostgreSQL with a 3-tier Role-Based Access Control matrix (Admin, Skilled Provider, Client), atomic escrow transactions, and query optimization (`select_related`). |
| **Real-Time Mosquito Detection** | Edge Computer Vision | Ongoing thesis research at IIT, Jahangirnagar University. Custom bounding-box dataset and low-latency YOLOv8 model inference for automated vector-borne disease alert telemetry. |
| **CPU Queue Simulator** | Operating Systems | Interactive OS scheduling simulator benchmarking 5 algorithms (FCFS, SJF, RR, Priority) with dynamic real-time Gantt charts rendered in Tkinter. |

---

## 🛡️ Open Source Upstream Engineering

- **OWASP DefectDojo (Merged PR #14754):**
  - Enhanced data retrieval capabilities for API consumers across the global enterprise vulnerability management platform.
  - Engineered missing `django-filter` timestamp logic (`DateTimeFromToRangeFilter`, `DateTimeFilter` with `lte` and `gte`) in the core Python/Django backend.
  - Successfully navigated and passed a **150+ check CI/CD pipeline** (linters, PyTest matrix across Python 3.10/3.11, Docker integration, and security scans).
  - Executed upstream syncing and rebase workflows directly with maintainers.

---

## 💼 Experience

- **Al-Arafah Islami Bank PLC: IT Intern, ICT Division (Aug 2026 – Dec 2026, on-site, Dhaka) ✅ completed.** Analyzed enterprise IT infrastructure at Head Office: Core Banking Systems (CBS), secure financial networks and security protocols behind Mobile & Internet Banking.
- **FlyRank AI: Machine Learning Engineering Intern (Jul 2026 – Sep 2026, remote).** Predictive ML models (Python, Scikit-Learn, TensorFlow) and Pandas/NumPy pipelines that cut dataset preparation time by 40%.

---

## 🏆 Key Achievements, Honors & Leadership

- **2nd Place, Bangladesh Region (Global Rank 908):** IEEEXtreme 20.0 (Team `JUx404NOTFOUND`, 24-hour global programming marathon).
- **Galactic Problem Solver:** NASA Space Apps Challenge 2026 (Nov 14–15, 2026, Team Nokkhotro).
- **Academic Performance Scholarship:** Jahangirnagar University (Awarded for 3.73 CGPA in 2nd Year, Department of ICT).
- **Executive Leadership (Treasurer):** IEEE Student Branch Jahangirnagar University (Feb 2026 – Present; Active Member since Nov 2023).
- **National Volunteer:** Futurenation (UNDP & Grameenphone Initiative, Apr 2026 – Present).
- **Contest Participations:** ICPC Asia Dhaka Regional Preliminary (2023 & 2025), IEEEXtreme 19.0 & 20.0, BUET CSE Fest CTF 2026, BUP CSE Fest Hackathon 2026.
- **Industry Certifications:**
  - Stanford University: Code in Place (*Probability for AI*, Oct 2026)
  - HackerRank: *Software Engineer Intern* (Credential ID: `OD02023FD131`, Mar 2026)
  - Arena Web Security: *Cyber Security & Ethical Hacking AWCP / VAPT* (Credential ID: `A58W0302S061`, Feb 2026)

---

## 📂 Repository File Structure

```text
├── index.html / projects.html / open-source.html / achievements.html
├── styles.css         # design tokens (day/night), manga panels, components, responsive
├── app.js             # nav/footer injection, page wipes, GSAP choreography, UI behaviours
├── scene.js           # Three.js toon world + four page set pieces (ES module)
├── vendor/            # three.module.min.js (r160), BufferGeometryUtils.js, gsap + ScrollTrigger 3.12.5
├── assets/            # web-optimised portraits used by the flip card
├── Nasor_Hidar_Resume.pdf
├── Nasor Hidar.jpeg · Avater-Nasor.jpg   # original full-size photos
├── chatnest_preview_1777009619710.png    # ChatNest UI screenshot
└── preview.png        # social share card
```

Three.js and GSAP are vendored, so the site has no build step and no runtime CDN dependency besides Google Fonts.

---

## 💻 Local Development

ES modules and WebGL need an HTTP server (not `file://`):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.
