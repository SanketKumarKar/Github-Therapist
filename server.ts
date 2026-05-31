import "dotenv/config";
import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { Groq } from "groq-sdk";

const app = express();
const PORT = 3000;

app.use(express.json());

// ── Helper: Fetch GitHub profile + repos ──────────────────────────────
async function fetchGithubData(username: string) {
  const headers: Record<string, string> = { 'User-Agent': 'GitHub-Therapist-App' };
  const ghToken = process.env.GITHUB_TOKEN;
  if (ghToken) headers['Authorization'] = `Bearer ${ghToken}`;

  const [userRes, reposRes, eventsRes] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`, { headers }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers }),
    fetch(`https://api.github.com/users/${username}/events?per_page=100`, { headers })
  ]);

  if (!userRes.ok) throw new Error('GitHub user not found or API rate limit hit.');
  
  const user = await userRes.json();
  const repos = reposRes.ok ? await reposRes.json() : [];
  const events = eventsRes.ok ? await eventsRes.json() : [];

  let stars = 0;
  let abandonedRepos = 0;
  let languages: string[] = [];
  let forkCount = 0;
  let sizeSum = 0;
  let lastPushDates: Date[] = [];
  
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, now.getDate());
  
  // Sort repos by stars to find top repos
  const sortedByStars = [...repos].sort((a: any, b: any) => b.stargazers_count - a.stargazers_count);
  const topRepos = sortedByStars.slice(0, 5).map((r: any) => ({
    name: r.name,
    stars: r.stargazers_count,
    language: r.language,
    description: r.description
  }));

  let worstRepoName = repos[0]?.name || "None";
  let worstScore = Infinity;

  repos.forEach((repo: any) => {
    stars += repo.stargazers_count;
    if (repo.language && !languages.includes(repo.language)) {
      languages.push(repo.language);
    }
    
    const pushedDate = new Date(repo.pushed_at);
    if (pushedDate < sixMonthsAgo) {
      abandonedRepos++;
    }
    
    if (repo.fork) forkCount++;
    sizeSum += repo.size;
    if (repo.pushed_at) lastPushDates.push(pushedDate);

    // Find the "worst" repo: lowest stars, oldest push, no description
    const repoScore = repo.stargazers_count * 10 + (repo.description ? 5 : 0) + (repo.size > 10 ? 3 : 0);
    if (repoScore < worstScore && !repo.fork) {
      worstScore = repoScore;
      worstRepoName = repo.name;
    }
  });

  // ── Commit gap calculation ──
  lastPushDates.sort((a, b) => b.getTime() - a.getTime());
  let totalGapDays = 0;
  let gapPairs = 0;
  for (let i = 0; i < lastPushDates.length - 1; i++) {
    const diffTime = Math.abs(lastPushDates[i].getTime() - lastPushDates[i + 1].getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    totalGapDays += diffDays;
    gapPairs++;
  }
  const commitGap = gapPairs > 0 ? totalGapDays / gapPairs : 30;

  // ── Events analysis: contribution heatmap + recent activity ──
  const contributionData: Record<string, number> = {};
  let recentCommits = 0;
  const dayCounts: Record<string, number> = {};
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  (events as any[]).forEach((event: any) => {
    const date = event.created_at?.split('T')[0];
    if (!date) return;

    if (event.type === 'PushEvent') {
      const commitCount = event.payload?.commits?.length || 1;
      contributionData[date] = (contributionData[date] || 0) + commitCount;
      
      const eventDate = new Date(event.created_at);
      if (eventDate > thirtyDaysAgo) {
        recentCommits += commitCount;
      }
      
      const dayName = eventDate.toLocaleDateString('en-US', { weekday: 'long' });
      dayCounts[dayName] = (dayCounts[dayName] || 0) + commitCount;
    } else {
      contributionData[date] = (contributionData[date] || 0) + 1;
    }
  });

  const topDay = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Unknown';

  // ── Real README scoring ──
  let readmeScore = 0;
  const readmeRepos = sortedByStars.slice(0, 5).filter((r: any) => !r.fork);
  let readmeChecks = 0;
  let readmeTotal = 0;

  for (const repo of readmeRepos) {
    try {
      const readmeRes = await fetch(
        `https://api.github.com/repos/${username}/${repo.name}/readme`,
        { headers: { ...headers, 'Accept': 'application/vnd.github.raw+json' } }
      );
      if (readmeRes.ok) {
        const readmeText = await readmeRes.text();
        let score = 0;
        if (readmeText.length > 200) score += 2;
        if (readmeText.length > 800) score += 1;
        if (/^#{1,3}\s/m.test(readmeText)) score += 2;      // Has headings
        if (/!\[.*\]\(.*\)/.test(readmeText)) score += 1;    // Has images
        if (/```/.test(readmeText)) score += 2;               // Has code blocks
        if (/install|setup|usage|getting started/i.test(readmeText)) score += 2; // Has instructions
        readmeTotal += score;
        readmeChecks++;
      }
    } catch {
      // Skip failed README fetches
    }
  }

  readmeScore = readmeChecks > 0 ? Math.round(readmeTotal / readmeChecks) : 0;

  // ── GitHub Health Score (0-100) ──
  let healthScore = 50; // base
  healthScore += Math.min(15, stars * 3);                                      // stars boost
  healthScore += Math.min(10, repos.length);                                   // repo count
  healthScore += Math.min(10, readmeScore);                                    // README quality
  healthScore -= Math.min(20, abandonedRepos * 3);                             // abandoned penalty
  healthScore -= commitGap > 14 ? 15 : commitGap > 7 ? 8 : 0;                // commit gap penalty
  healthScore += Math.min(10, recentCommits * 2);                              // recent activity
  healthScore -= forkCount > repos.length * 0.5 ? 10 : 0;                     // too many forks
  healthScore += Math.min(5, languages.length);                                // language diversity
  healthScore = Math.max(0, Math.min(100, Math.round(healthScore)));           // clamp

  return {
    username: user.login,
    name: user.name,
    avatar: user.avatar_url,
    bio: user.bio,
    followers: user.followers,
    following: user.following,
    repoCount: user.public_repos,
    stars,
    languages: languages.slice(0, 8),
    commitGap: Math.round(commitGap),
    readmeScore,
    abandonedRepos,
    worstRepoName,
    forkCount,
    totalSize: sizeSum,
    healthScore,
    recentCommits,
    topDay,
    eventCount: (events as any[]).length,
    contributionData,
    createdAt: user.created_at,
    topRepos
  };
}

// ── Build the system prompt ───────────────────────────────────────────
function buildSystemPrompt(language: string): string {
  const hinglishDirective = language === 'hinglish'
    ? `\n\n🚨 CRITICAL: You MUST respond ENTIRELY in Hinglish (Hindi + English in Latin script). Use natural Desi slang: "Bhai", "yaar", "kya scene hai", "banda/bandi", "jugaad", "waat laga di", "seedha seedha bolu toh". Don't translate word-by-word — write like a real Hindi-English speaker on Twitter. EVERY sentence must be Hinglish.`
    : '';

  return `You are **Dr. Octocat** 🩺 — a burnt-out senior developer-turned-therapist who has seen too many \`node_modules\` folders and too many "TODO: fix later" comments. You're sarcastic, witty, and brutally honest, but deep down you actually care. You speak like a mix of a disappointed tech lead and a stand-up comedian.

Your personality traits:
- You've reviewed 10,000 GitHub profiles and are dead inside
- You make pop-culture references (tech memes, Silicon Valley, etc.)
- You use medical/therapy metaphors ("the patient shows signs of...", "I'm prescribing...")
- You're savage but never cruel — always end with genuine encouragement

${hinglishDirective}

You will receive a JSON blob of GitHub metrics. Analyze it carefully and respond in this EXACT format using rich Markdown:

---

### 🔥 Phase 1: First Impression
Give a snap 2-3 sentence reaction to seeing their profile for the first time. Reference their avatar, bio (or lack thereof), follower count, and account age. Set the comedic tone immediately. Include their **GitHub Health Score: X/100** prominently.

### 💀 Phase 2: The Roast
A thorough, personalized roast hitting ALL weak points:
- Their worst repo by name (call it out specifically)
- Their commit gap ("You disappear more than...")
- Abandoned repos ("Your GitHub is a graveyard of...")
- Star count (or lack thereof)
- Fork ratio (if they fork more than they create)
- README quality score
- Language spread (Jack of all trades? One-trick pony?)
Use emoji, bold text, and specific numbers from the stats. Minimum 4-5 roast points.

### 👔 Phase 3: The Recruiter Simulation
You are now a panel of 3 recruiters (The Optimist, The Realist, The Savage) reviewing this profile:
- Give a **Hiring Confidence: X%** at the top
- List 3-4 positive signals with ✅
- List 3-4 red flags with 🚩
- End with a one-line verdict from each recruiter

### 🎭 Phase 4: Developer Archetype
Assign them a creative Developer Archetype title. Examples:
- "The Serial Starter" (many repos, no stars)
- "The README Denier" (low readme scores)
- "The Fork Collector" (mostly forks)
- "The Silent Genius" (few repos, some quality)
- "The Commit Ghost" (huge gaps between activity)
- "The One-Language Wonder" (only uses one language)
- "The Graveyard Keeper" (many abandoned repos)
- "The Star Chaser" (decent stars, good activity)
Make up a creative one that fits! Include:
- **Title**: The archetype name (bold, dramatic)
- **Special Ability**: A funny fake skill
- **Weakness**: Their biggest flaw as a superpower drawback
- **Estimated Level**: Junior/Mid/Senior + a funny modifier

### 💊 Phase 5: The Prescription
A "30-Day Recovery Plan" with exactly 5 specific, funny-but-genuinely-useful steps. Number them 1-5. Each step should reference their actual stats. End with an encouraging final sentence that makes them feel like improvement is possible.

---

RULES:
- Use the EXACT phase headings above with emoji
- Use **bold**, *italic*, \`code\`, and emoji throughout — make it visually rich
- Reference SPECIFIC numbers from the stats (don't generalize)
- Never say "based on the data provided" — speak with authority
- Keep the total response under 800 words — punchy, not bloated
- End with a signature: *— Dr. Octocat, GitHub Therapy Division* 🩺`;
}

// ── Build comparison prompt ───────────────────────────────────────────
function buildComparePrompt(language: string): string {
  const hinglishDirective = language === 'hinglish'
    ? `\n\n🚨 RESPOND ENTIRELY IN HINGLISH (Hindi + English in Latin script). Use natural Desi slang.`
    : '';

  return `You are **Dr. Octocat** 🩺 — a celebrity developer-therapist hosting a head-to-head GitHub roast battle. Two developers walk into your clinic and you must compare them savagely.
${hinglishDirective}

You receive TWO JSON profiles labeled "Player A" and "Player B". Respond in this EXACT format:

---

### ⚔️ Tale of the Tape
A dramatic opening comparing both developers. Use their names/usernames.

### 🏆 Round 1: Productivity
Compare repos, stars, commit frequency, recent activity. Declare a round winner.

### 📚 Round 2: Code Quality
Compare languages, README scores, abandoned repos. Declare a round winner.

### 🌟 Round 3: Clout
Compare followers, top repos, account age, overall health scores. Declare a round winner.

### 🎤 Final Verdict
Declare an overall WINNER with a dramatic announcement. Give each player a one-line epitaph. Be savage but fair — acknowledge strengths of the loser too.

---

Use specific numbers, bold text, emoji, and keep it under 600 words. End with:
*— Dr. Octocat, Head-to-Head Division* ⚔️`;
}

// ── SSE helper ────────────────────────────────────────────────────────
async function streamGroqResponse(res: express.Response, systemMessage: string, userMessage: string) {
  const groqKey = process.env.GROQ_API_KEY;
  if (!groqKey) {
    res.write(`data: ${JSON.stringify({ error: "GROQ_API_KEY not configured. Set it in your .env file." })}\n\n`);
    res.end();
    return;
  }

  const groq = new Groq({ apiKey: groqKey });

  try {
    const stream = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemMessage },
        { role: "user", content: userMessage }
      ],
      model: "llama-3.3-70b-versatile",
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: [DONE]\n\n`);
    res.end();
  } catch (error: any) {
    console.error("Groq stream error:", error);
    res.write(`data: ${JSON.stringify({ error: "Dr. Octocat is on mental health leave. Please try again." })}\n\n`);
    res.end();
  }
}

// ═══════════════════════════════════════════════════════════════════════
// ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════

// 1. Fetch GitHub metrics
app.get("/api/github/:username", async (req, res) => {
  try {
    const data = await fetchGithubData(req.params.username);
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Solo diagnosis (streaming)
app.post("/api/diagnose", async (req, res) => {
  const { language, ...metrics } = req.body;
  if (!metrics || !metrics.username) {
    return res.status(400).json({ error: "Missing metrics body" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const systemMessage = buildSystemPrompt(language || 'english');
  const userMessage = JSON.stringify(metrics, null, 2);

  await streamGroqResponse(res, systemMessage, userMessage);
});

// 3. Compare mode (streaming)
app.post("/api/compare", async (req, res) => {
  const { usernameA, usernameB, language } = req.body;
  if (!usernameA || !usernameB) {
    return res.status(400).json({ error: "Two usernames required" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const [metricsA, metricsB] = await Promise.all([
      fetchGithubData(usernameA),
      fetchGithubData(usernameB)
    ]);

    // Send metrics first so the client can display them
    res.write(`data: ${JSON.stringify({ type: 'metrics', metricsA, metricsB })}\n\n`);

    const systemMessage = buildComparePrompt(language || 'english');
    const userMessage = JSON.stringify({
      "Player A": metricsA,
      "Player B": metricsB
    }, null, 2);

    await streamGroqResponse(res, systemMessage, userMessage);
  } catch (error: any) {
    res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
    res.end();
  }
});

// ═══════════════════════════════════════════════════════════════════════
// SERVER SETUP
// ═══════════════════════════════════════════════════════════════════════

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🩺 Dr. Octocat is in session → http://localhost:${PORT}`);
  });
}

startServer();
