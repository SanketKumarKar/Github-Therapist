<div align="center">

# 🩺 GitHub Therapist

**Your GitHub profile needs therapy.**

An AI-powered diagnostic tool that psychoanalyzes your GitHub profile, roasts your commit history, and prescribes a recovery plan — delivered by the one and only **Dr. Octocat**.

[![Built with](https://img.shields.io/badge/Built%20with-React%20%2B%20Vite-61DAFB?style=flat-square&logo=react)](https://react.dev)
[![AI](https://img.shields.io/badge/AI-Groq%20×%20Llama--70B-F55036?style=flat-square&logo=meta)](https://groq.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

---

## ✨ Features

### 🔥 Solo Diagnosis
Enter any GitHub username and get a **5-phase AI diagnosis**:
1. **First Impression** — Snap judgment on your profile
2. **The Roast** — Personalized, data-driven roast hitting every weak point
3. **Recruiter Simulation** — 3 recruiters (Optimist, Realist, Savage) evaluate your profile
4. **Developer Archetype** — Get assigned a fun title like *"The Serial Starter"* or *"The README Denier"*
5. **Prescription** — A 30-day recovery plan with funny-but-useful tips

### ⚔️ VS Mode (Head-to-Head)
Compare two GitHub profiles side-by-side:
- Animated stat bars comparing stars, repos, followers, commits
- AI-generated battle verdict across 3 rounds
- A dramatic winner announcement

### 📊 Real-Time Metrics Dashboard
- **GitHub Health Score** (0-100) — Composite metric from your entire profile
- **Contribution Heatmap** — 12-week activity grid from real event data
- **README Quality Score** — Actual analysis of your top repos (not random!)
- **Animated counters**, severity indicators, and live streaming

### 📸 Shareable Report Card
- Beautiful dark-themed diagnostic card
- Download as PNG, copy text, or tweet your results
- Viral mechanic: *"I got a 23 😭"*

### 🇮🇳 Hinglish Mode
Toggle to get your entire diagnosis in Hinglish — *"Bhai tera GitHub dekh ke chakkar aa gaya"*

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, TypeScript, Tailwind CSS v4 |
| Animations | Framer Motion |
| Backend | Express.js, Server-Sent Events (SSE) |
| AI | Groq API × Llama 3.3 70B |
| Build | Vite, tsx |
| Sharing | html2canvas |

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- A free [Groq API key](https://console.groq.com)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/your-username/github-therapist.git
cd github-therapist

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.example .env
# Then edit .env and add your Groq API key

# 4. Start the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and start diagnosing!

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GROQ_API_KEY` | ✅ Yes | Free API key from [console.groq.com](https://console.groq.com) |
| `GITHUB_TOKEN` | ❌ Optional | GitHub PAT to increase rate limit from 60 to 5000 req/hr. Get one at [github.com/settings/tokens](https://github.com/settings/tokens) (no scopes needed) |

---

## 📁 Project Structure

```
github-therapist/
├── server.ts              # Express server, API routes, AI prompts
├── index.html             # Entry HTML with SEO meta tags
├── vite.config.ts         # Vite + Tailwind config
├── .env.example           # Environment variable template
├── src/
│   ├── App.tsx            # Main app with mode toggle
│   ├── main.tsx           # React entry point
│   ├── index.css          # Global styles & animations
│   ├── types.ts           # TypeScript interfaces
│   ├── lib/
│   │   └── utils.ts       # Utility functions
│   └── components/
│       ├── VitalsPanel.tsx          # Left sidebar: profile, stats, heatmap
│       ├── PhaseCarousel.tsx        # Swipeable diagnosis phases
│       ├── DiagnosisCard.tsx        # Recovery plan & hiring confidence
│       ├── ContributionHeatmap.tsx  # GitHub-style activity grid
│       ├── ShareCard.tsx            # Shareable report card modal
│       └── CompareMode.tsx          # Head-to-head VS mode
```

---

## 🎮 Usage

### Solo Mode
1. Enter a GitHub username in the search bar
2. Wait for the vitals to load (profile, repos, events)
3. Watch the AI diagnosis stream in real-time
4. Navigate phases with arrows, keyboard (← →), or swipe
5. Click **Share** to download your report card

### VS Mode
1. Click **VS Mode** in the header
2. Enter two GitHub usernames
3. Hit **FIGHT** and watch the battle unfold
4. Animated stat bars show who wins each category

---

## 🧪 Scripts

```bash
npm run dev      # Start dev server (tsx + Vite HMR)
npm run build    # Production build
npm run start    # Run production server
npm run lint     # TypeScript type checking
```

---

## 📝 License

MIT — do whatever you want with it.

---

<div align="center">

*Built with ❤️ and existential dread by developers who should be committing more often.*

**🩺 Dr. Octocat, GitHub Therapy Division**

</div>
