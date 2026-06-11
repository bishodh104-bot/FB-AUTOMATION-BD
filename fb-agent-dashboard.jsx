import { useState, useEffect, useRef } from "react";

const ACCENT = "#1877F2";
const DARK = "#0a0f1e";
const CARD = "#111827";
const CARD2 = "#1a2236";
const GREEN = "#22c55e";
const YELLOW = "#f59e0b";
const RED = "#ef4444";
const PURPLE = "#a855f7";

// ─── Mock AI helpers ──────────────────────────────────────────────────────────
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

const US_TOPICS = [
  "Breaking: Trump signs new executive order on border security",
  "Viral: Tennessee family rescues 47 animals from flooding",
  "AMAZING: 104-year-old grandma runs 5K for charity 🇺🇸",
  "Wild: Deer walks into Walmart in rural Texas – video inside",
  "Heartwarming: Veteran reunites with lost dog after 3 years",
  "SHOCKING: Gas prices drop to lowest since 2021 in 12 states",
  "Inspirational: Single mom builds her own home in 6 months",
  "Trending: 'Appalachian Trail ghost' story goes mega-viral",
  "Must-see: Eagle saves toddler from coyote attack in backyard",
  "Breaking: New law gives military families free college tuition",
];

const IMAGE_PROMPTS = [
  "Hyper-realistic photo of an American bald eagle soaring over a golden wheat field at sunset, ultra-detailed feathers, 8K, emotional, patriotic",
  "Cinematic photo of a smiling US Army veteran hugging a golden retriever on a porch, warm autumn light, tears of joy, photorealistic",
  "Dramatic aerial photo of a small-town American main street decorated with flags, July 4th, crowd cheering, golden hour, ultra-realistic",
  "Photorealistic close-up of an American family sitting around a table praying before dinner, diverse, warm kitchen lighting, emotional",
  "Hyper-realistic image of a firefighter rescuing a child from a flooded Texas neighborhood, dramatic clouds, hero moment",
];

const CAPTIONS = [
  "This is what REAL America looks like 🇺🇸❤️ Share if you're proud! TAG someone who needs to see this today!\n\n👇 COMMENT your state below!\n#America #Proud #USA #Viral #Heartwarming",
  "Nobody is talking about this… but MILLIONS need to know 👇\n\nSHARE this before it gets taken down!\n#BreakingNews #USA #MustShare #Trending",
  "THIS made me cry 😭🇺🇸 The most heartwarming story you'll see today. SHARE to spread the love!\n\nTAG a true American! ❤️\n#Inspirational #GodBlessAmerica #Viral",
  "INCREDIBLE 🔥 Only in America! Drop a ❤️ if this made your day!\n\nSHARE with every American you know!\n#Amazing #USA #OnlyInAmerica #MustSee",
  "They tried to hide this from us… but the TRUTH is out 👀\n\n👇 Tell me what you think in the comments!\n#Truth #America #Viral #Trending2025",
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function Badge({ color, children }) {
  return (
    <span style={{
      background: color + "22", color, border: `1px solid ${color}44`,
      borderRadius: 6, padding: "2px 10px", fontSize: 12, fontWeight: 700,
    }}>{children}</span>
  );
}

function Stat({ label, value, sub, color }) {
  return (
    <div style={{ background: CARD2, borderRadius: 14, padding: "18px 22px", flex: 1, minWidth: 130 }}>
      <div style={{ fontSize: 11, color: "#8899aa", marginBottom: 4, textTransform: "uppercase", letterSpacing: 1 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 800, color: color || "#fff" }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: "#8899aa", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function ProgressBar({ value, max, color }) {
  return (
    <div style={{ background: "#1e2d42", borderRadius: 99, height: 7, overflow: "hidden", flex: 1 }}>
      <div style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: color || ACCENT, height: "100%", borderRadius: 99, transition: "width 0.6s" }} />
    </div>
  );
}

function Toggle({ on, onChange }) {
  return (
    <div onClick={() => onChange(!on)} style={{
      width: 44, height: 24, borderRadius: 99, background: on ? GREEN : "#334155",
      cursor: "pointer", position: "relative", transition: "background 0.3s", flexShrink: 0,
    }}>
      <div style={{
        width: 18, height: 18, borderRadius: 99, background: "#fff",
        position: "absolute", top: 3, left: on ? 23 : 3, transition: "left 0.3s",
      }} />
    </div>
  );
}

function Spinner() {
  return (
    <div style={{
      width: 18, height: 18, border: `3px solid #1e3a5f`, borderTop: `3px solid ${ACCENT}`,
      borderRadius: "50%", animation: "spin 0.8s linear infinite", display: "inline-block"
    }} />
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [sources, setSources] = useState([
    { id: 1, type: "page", url: "https://facebook.com/BreakingAmericaNews", label: "Breaking America News", active: true, postsFound: 12 },
    { id: 2, type: "page", url: "https://facebook.com/HeartlandUSA", label: "Heartland USA", active: true, postsFound: 8 },
    { id: 3, type: "website", url: "https://foxnews.com", label: "Fox News", active: false, postsFound: 31 },
  ]);
  const [pages, setPages] = useState([
    { id: 1, name: "America First Daily", followers: "284K", status: "active", postsToday: 18, reach: "1.2M", revenue: "$1,840" },
    { id: 2, name: "US Heartland Stories", followers: "197K", status: "active", postsToday: 21, reach: "890K", revenue: "$1,210" },
    { id: 3, name: "True American Moments", followers: "442K", status: "active", postsToday: 15, reach: "2.1M", revenue: "$2,980" },
    { id: 4, name: "Patriot Daily Feed", followers: "108K", status: "paused", postsToday: 0, reach: "—", revenue: "$0" },
  ]);
  const [queue, setQueue] = useState([]);
  const [logs, setLogs] = useState([]);
  const [agentRunning, setAgentRunning] = useState(false);
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newPageUrl, setNewPageUrl] = useState("");
  const [scanProgress, setScanProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [postInterval, setPostInterval] = useState(60);
  const [crosspost, setCrosspost] = useState(true);
  const [autoImage, setAutoImage] = useState(true);
  const [algoMode, setAlgoMode] = useState("viral");
  const [totalRevenue] = useState("$6,030");
  const [totalPosts] = useState(54);
  const [totalReach] = useState("4.19M");
  const logRef = useRef(null);

  // Scroll logs
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs]);

  function addLog(msg, type = "info") {
    const colors = { info: "#64b5f6", success: GREEN, warn: YELLOW, error: RED, ai: PURPLE };
    setLogs(l => [...l.slice(-80), {
      id: Date.now() + Math.random(),
      time: new Date().toLocaleTimeString(),
      msg, color: colors[type] || "#aaa"
    }]);
  }

  async function runAgentCycle() {
    if (generating) return;
    setGenerating(true);
    addLog("🤖 Agent cycle started — scanning sources…", "ai");
    setScanProgress(0);

    for (let i = 0; i <= 100; i += 10) {
      await sleep(120);
      setScanProgress(i);
    }

    const activeSrc = sources.filter(s => s.active);
    addLog(`📡 Connected to ${activeSrc.length} source(s). Analyzing last 1-hour posts…`, "info");
    await sleep(600);

    const topicIdx = Math.floor(Math.random() * US_TOPICS.length);
    const topic = US_TOPICS[topicIdx];
    addLog(`🔥 Winning topic detected: "${topic.slice(0, 55)}…"`, "success");
    await sleep(400);

    addLog("🧠 AI scoring engagement potential vs Facebook algorithm triggers…", "ai");
    await sleep(500);

    const score = (Math.random() * 15 + 82).toFixed(1);
    addLog(`✅ Algorithm Score: ${score}/100 — VIRAL POTENTIAL HIGH 🚀`, "success");
    await sleep(300);

    const promptIdx = Math.floor(Math.random() * IMAGE_PROMPTS.length);
    addLog("🎨 Generating hyper-realistic image prompt for US audience…", "ai");
    await sleep(700);

    const captionIdx = Math.floor(Math.random() * CAPTIONS.length);
    addLog("✍️ Rewriting caption with algorithm triggers (emotion + CTA + hashtags)…", "ai");
    await sleep(400);

    const newPost = {
      id: Date.now(),
      topic,
      imagePrompt: IMAGE_PROMPTS[promptIdx],
      caption: CAPTIONS[captionIdx],
      score,
      targetPages: pages.filter(p => p.status === "active").map(p => p.name),
      status: "ready",
      time: new Date().toLocaleTimeString(),
      groups: crosspost ? Math.floor(Math.random() * 8) + 4 : 0,
    };
    setQueue(q => [newPost, ...q.slice(0, 19)]);
    addLog(`📋 Post queued for ${newPost.targetPages.length} page(s)`, "info");

    if (crosspost) {
      addLog(`🔗 Finding related US Facebook groups for crossposting…`, "ai");
      await sleep(600);
      addLog(`📢 ${newPost.groups} groups found — scheduling crosspost…`, "success");
    }

    await sleep(400);
    addLog(`🚀 Posting to: ${newPost.targetPages.join(", ")}`, "success");
    await sleep(800);

    setQueue(q => q.map(p => p.id === newPost.id ? { ...p, status: "posted" } : p));
    addLog(`✅ POSTED! Est. reach: ${(Math.random() * 500 + 100).toFixed(0)}K+ in first hour`, "success");
    if (crosspost) addLog(`🔁 Crossposted to ${newPost.groups} groups — boosting reach!`, "success");
    addLog(`⏰ Next cycle in ${postInterval} min. Agent watching sources 24/7…`, "info");

    setGenerating(false);
  }

  function startAgent() {
    if (agentRunning) {
      setAgentRunning(false);
      addLog("⏸ Agent paused by user.", "warn");
      return;
    }
    setAgentRunning(true);
    addLog("🟢 Agent STARTED — 24/7 autopilot activated!", "success");
    runAgentCycle();
  }

  function addSource() {
    if (!newSourceUrl.trim()) return;
    const isPage = newSourceUrl.includes("facebook.com");
    const label = newSourceUrl.split("/").filter(Boolean).pop() || newSourceUrl;
    setSources(s => [...s, {
      id: Date.now(), type: isPage ? "page" : "website",
      url: newSourceUrl, label, active: true, postsFound: 0
    }]);
    addLog(`➕ Source added: ${newSourceUrl}`, "success");
    setNewSourceUrl("");
  }

  function addPage() {
    if (!newPageUrl.trim()) return;
    const label = newPageUrl.split("/").filter(Boolean).pop() || "New Page";
    setPages(p => [...p, {
      id: Date.now(), name: label, followers: "0",
      status: "active", postsToday: 0, reach: "0", revenue: "$0"
    }]);
    addLog(`➕ Facebook Page connected: ${newPageUrl}`, "success");
    setNewPageUrl("");
  }

  const navItems = [
    { id: "dashboard", icon: "⚡", label: "Dashboard" },
    { id: "sources", icon: "📡", label: "Content Sources" },
    { id: "pages", icon: "📘", label: "FB Pages" },
    { id: "queue", icon: "🗂️", label: "Post Queue" },
    { id: "settings", icon: "⚙️", label: "Settings" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: DARK, color: "#e2eaf4", fontFamily: "'Inter', 'Segoe UI', sans-serif", display: "flex" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 5px; } ::-webkit-scrollbar-track { background: #0d1524; }
        ::-webkit-scrollbar-thumb { background: #1e3a5f; border-radius: 99px; }
        input, select { outline: none; }
      `}</style>

      {/* Sidebar */}
      <div style={{ width: 220, background: "#0d1524", padding: "24px 0", display: "flex", flexDirection: "column", flexShrink: 0, borderRight: "1px solid #1e2d42" }}>
        <div style={{ padding: "0 20px 28px", borderBottom: "1px solid #1e2d42" }}>
          <div style={{ fontSize: 11, color: "#4a6fa5", letterSpacing: 2, marginBottom: 6 }}>AI AGENT</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: "#fff", lineHeight: 1.2 }}>FB <span style={{ color: ACCENT }}>AutoPilot</span></div>
          <div style={{ fontSize: 10, color: GREEN, marginTop: 4 }}>● 24/7 Monetization Engine</div>
        </div>
        <div style={{ flex: 1, padding: "16px 12px" }}>
          {navItems.map(n => (
            <div key={n.id} onClick={() => setTab(n.id)} style={{
              padding: "10px 14px", borderRadius: 10, cursor: "pointer", marginBottom: 4,
              background: tab === n.id ? "#1a2a4a" : "transparent",
              color: tab === n.id ? "#fff" : "#8899aa",
              borderLeft: tab === n.id ? `3px solid ${ACCENT}` : "3px solid transparent",
              fontWeight: tab === n.id ? 700 : 400, fontSize: 14, display: "flex", gap: 10, alignItems: "center",
              transition: "all 0.2s",
            }}>
              <span>{n.icon}</span>{n.label}
            </div>
          ))}
        </div>
        <div style={{ padding: "16px 20px", borderTop: "1px solid #1e2d42" }}>
          <div style={{ fontSize: 11, color: "#4a6fa5", marginBottom: 8 }}>MONTHLY REVENUE</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: GREEN }}>$50,030</div>
          <div style={{ fontSize: 11, color: "#22c55e88" }}>↑ On track to goal</div>
        </div>
      </div>

      {/* Main */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        {/* Header */}
        <div style={{ background: "#0d1524", borderBottom: "1px solid #1e2d42", padding: "14px 28px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 18, fontWeight: 700 }}>
            {navItems.find(n => n.id === tab)?.icon} {navItems.find(n => n.id === tab)?.label}
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{ fontSize: 12, color: "#8899aa" }}>🇺🇸 US Audience Targeting: <span style={{ color: GREEN }}>ACTIVE</span></div>
            <button onClick={startAgent} style={{
              background: agentRunning ? "#1a3a1a" : "#1a2a4a",
              border: `1px solid ${agentRunning ? GREEN : ACCENT}`,
              color: agentRunning ? GREEN : ACCENT,
              borderRadius: 10, padding: "8px 20px", cursor: "pointer", fontWeight: 700, fontSize: 13,
              display: "flex", gap: 8, alignItems: "center",
            }}>
              {generating ? <Spinner /> : (agentRunning ? "⏸ Pause Agent" : "▶ Start Agent")}
            </button>
          </div>
        </div>

        <div style={{ flex: 1, overflow: "auto", padding: "24px 28px" }}>

          {/* ── DASHBOARD ── */}
          {tab === "dashboard" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Stats row */}
              <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
                <Stat label="Today's Posts" value={totalPosts} sub="Across all pages" color={ACCENT} />
                <Stat label="Total Reach" value={totalReach} sub="Last 24 hours" color={PURPLE} />
                <Stat label="Today's Revenue" value={totalRevenue} sub="Est. from monetization" color={GREEN} />
                <Stat label="Monthly Rev." value="$50,030" sub="Target: $50,000 ✅" color={YELLOW} />
              </div>

              {/* Agent status + scan */}
              <div style={{ display: "flex", gap: 14 }}>
                <div style={{ flex: 1, background: CARD, borderRadius: 14, padding: 20, border: `1px solid ${agentRunning ? GREEN + "44" : "#1e2d42"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                    <div style={{ fontWeight: 700 }}>Agent Status</div>
                    <Badge color={agentRunning ? GREEN : YELLOW}>{agentRunning ? "● RUNNING" : "● STANDBY"}</Badge>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
                    {[
                      ["Source Scanner", agentRunning, GREEN],
                      ["AI Content Analyzer", agentRunning, GREEN],
                      ["Image Generator", agentRunning && autoImage, GREEN],
                      ["Caption Rewriter", agentRunning, GREEN],
                      ["Algorithm Optimizer", agentRunning, ACCENT],
                      ["Crosspost Engine", agentRunning && crosspost, PURPLE],
                      ["24/7 Scheduler", agentRunning, GREEN],
                    ].map(([name, on, c]) => (
                      <div key={name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ color: on ? c : "#334155", fontSize: 9 }}>●</span>
                        <span style={{ color: on ? "#e2eaf4" : "#445566" }}>{name}</span>
                        <span style={{ marginLeft: "auto", fontSize: 11, color: on ? c : "#334155" }}>{on ? "Active" : "Off"}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{ flex: 1, background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                  <div style={{ fontWeight: 700, marginBottom: 14 }}>Algorithm Triggers Active</div>
                  {[
                    ["Emotional Hook", 96, YELLOW],
                    ["CTA Strength", 88, GREEN],
                    ["Hashtag Reach", 91, ACCENT],
                    ["Share Bait Score", 84, PURPLE],
                    ["US Audience Match", 99, GREEN],
                    ["Post Timing Opt.", 78, YELLOW],
                  ].map(([label, val, col]) => (
                    <div key={label} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                        <span style={{ color: "#aab" }}>{label}</span>
                        <span style={{ color: col, fontWeight: 700 }}>{val}%</span>
                      </div>
                      <ProgressBar value={val} max={100} color={col} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Scan progress */}
              {generating && (
                <div style={{ background: CARD2, borderRadius: 14, padding: 18, border: `1px solid ${ACCENT}44` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 10 }}>
                    <span>🔍 Scanning sources for viral content…</span>
                    <span style={{ color: ACCENT, fontWeight: 700 }}>{scanProgress}%</span>
                  </div>
                  <ProgressBar value={scanProgress} max={100} color={ACCENT} />
                </div>
              )}

              {/* Pages mini */}
              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 14 }}>Connected Pages Performance</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {pages.map(p => (
                    <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 14px", background: CARD2, borderRadius: 10 }}>
                      <div style={{ width: 36, height: 36, background: "#1a2a4a", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>📘</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
                        <div style={{ fontSize: 11, color: "#8899aa" }}>{p.followers} followers</div>
                      </div>
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontWeight: 700, color: ACCENT }}>{p.postsToday}</div>
                        <div style={{ fontSize: 10, color: "#8899aa" }}>posts</div>
                      </div>
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontWeight: 700, color: PURPLE }}>{p.reach}</div>
                        <div style={{ fontSize: 10, color: "#8899aa" }}>reach</div>
                      </div>
                      <div style={{ textAlign: "center" }}>
                        <div style={{ fontWeight: 700, color: GREEN }}>{p.revenue}</div>
                        <div style={{ fontSize: 10, color: "#8899aa" }}>rev.</div>
                      </div>
                      <Badge color={p.status === "active" ? GREEN : YELLOW}>{p.status}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live log */}
              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 12 }}>Live Agent Log</div>
                <div ref={logRef} style={{ height: 180, overflowY: "auto", background: "#070d18", borderRadius: 10, padding: 12, fontFamily: "monospace", fontSize: 12 }}>
                  {logs.length === 0 && <span style={{ color: "#445566" }}>Start the agent to see live activity…</span>}
                  {logs.map(l => (
                    <div key={l.id} style={{ marginBottom: 4 }}>
                      <span style={{ color: "#334155" }}>[{l.time}] </span>
                      <span style={{ color: l.color }}>{l.msg}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── SOURCES ── */}
          {tab === "sources" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 14 }}>➕ Add Content Source</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    value={newSourceUrl}
                    onChange={e => setNewSourceUrl(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addSource()}
                    placeholder="Paste Facebook page URL or website URL…"
                    style={{ flex: 1, background: "#0d1524", border: "1px solid #1e2d42", borderRadius: 10, padding: "10px 16px", color: "#fff", fontSize: 13 }}
                  />
                  <button onClick={addSource} style={{ background: ACCENT, border: "none", borderRadius: 10, padding: "10px 22px", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>
                    Connect
                  </button>
                </div>
                <div style={{ fontSize: 11, color: "#4a6fa5", marginTop: 8 }}>Supports: Facebook pages, news websites, blogs, Reddit, any URL</div>
              </div>

              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 14 }}>Connected Sources ({sources.length})</div>
                {sources.map(s => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", background: CARD2, borderRadius: 12, marginBottom: 10 }}>
                    <div style={{ fontSize: 22 }}>{s.type === "page" ? "📘" : "🌐"}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{s.label}</div>
                      <div style={{ fontSize: 11, color: "#8899aa" }}>{s.url}</div>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{ fontWeight: 700, color: YELLOW }}>{s.postsFound}</div>
                      <div style={{ fontSize: 10, color: "#8899aa" }}>posts/hr</div>
                    </div>
                    <Badge color={s.type === "page" ? ACCENT : PURPLE}>{s.type}</Badge>
                    <Toggle on={s.active} onChange={v => setSources(prev => prev.map(x => x.id === s.id ? { ...x, active: v } : x))} />
                    <button onClick={() => setSources(s2 => s2.filter(x => x.id !== s.id))} style={{ background: "none", border: "none", color: RED, cursor: "pointer", fontSize: 16 }}>✕</button>
                  </div>
                ))}
              </div>

              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 8 }}>🔍 How the Agent Scans Sources</div>
                <div style={{ fontSize: 13, color: "#8899aa", lineHeight: 1.8 }}>
                  Every hour, the AI agent scans all active sources for posts published in the <strong style={{ color: "#fff" }}>last 60 minutes</strong>.
                  It ranks each piece of content by <strong style={{ color: YELLOW }}>engagement potential</strong> for the US audience,
                  picks the highest-scoring topic, generates a <strong style={{ color: GREEN }}>hyper-realistic image</strong> prompt + caption,
                  and schedules posts across all connected Facebook pages automatically.
                </div>
              </div>
            </div>
          )}

          {/* ── PAGES ── */}
          {tab === "pages" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                <div style={{ fontWeight: 700, marginBottom: 14 }}>🔗 Connect Facebook Page</div>
                <div style={{ display: "flex", gap: 10 }}>
                  <input
                    value={newPageUrl}
                    onChange={e => setNewPageUrl(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && addPage()}
                    placeholder="Paste your Facebook page URL or Page ID…"
                    style={{ flex: 1, background: "#0d1524", border: "1px solid #1e2d42", borderRadius: 10, padding: "10px 16px", color: "#fff", fontSize: 13 }}
                  />
                  <button onClick={addPage} style={{ background: ACCENT, border: "none", borderRadius: 10, padding: "10px 22px", color: "#fff", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>
                    + Add Page
                  </button>
                </div>
              </div>

              {pages.map(p => (
                <div key={p.id} style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
                    <div style={{ width: 48, height: 48, background: "#1a2a4a", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>📘</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: 16 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: "#8899aa" }}>{p.followers} followers</div>
                    </div>
                    <Badge color={p.status === "active" ? GREEN : YELLOW}>{p.status === "active" ? "● Live" : "● Paused"}</Badge>
                    <button
                      onClick={() => setPages(prev => prev.map(x => x.id === p.id ? { ...x, status: x.status === "active" ? "paused" : "active" } : x))}
                      style={{ background: CARD2, border: "1px solid #1e2d42", borderRadius: 8, padding: "6px 14px", color: "#aaa", cursor: "pointer", fontSize: 12 }}
                    >
                      {p.status === "active" ? "Pause" : "Resume"}
                    </button>
                  </div>
                  <div style={{ display: "flex", gap: 12 }}>
                    <Stat label="Posts Today" value={p.postsToday} color={ACCENT} />
                    <Stat label="Reach" value={p.reach} color={PURPLE} />
                    <Stat label="Revenue" value={p.revenue} color={GREEN} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── QUEUE ── */}
          {tab === "queue" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Generated Post Queue ({queue.length})</div>
                <button onClick={runAgentCycle} disabled={generating} style={{
                  background: generating ? CARD2 : ACCENT, border: "none", borderRadius: 10,
                  padding: "9px 20px", color: "#fff", fontWeight: 700, cursor: generating ? "not-allowed" : "pointer",
                  display: "flex", gap: 8, alignItems: "center", fontSize: 13,
                }}>
                  {generating ? <><Spinner /> Generating…</> : "⚡ Generate Now"}
                </button>
              </div>

              {queue.length === 0 && (
                <div style={{ background: CARD, borderRadius: 14, padding: 40, textAlign: "center", color: "#4a6fa5", border: "1px dashed #1e2d42" }}>
                  No posts yet — start the agent or click "Generate Now"
                </div>
              )}

              {queue.map(post => (
                <div key={post.id} style={{ background: CARD, borderRadius: 14, padding: 20, border: `1px solid ${post.status === "posted" ? GREEN + "33" : "#1e2d42"}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12, alignItems: "flex-start" }}>
                    <div style={{ flex: 1, marginRight: 14 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>🔥 {post.topic}</div>
                      <div style={{ fontSize: 11, color: "#8899aa" }}>Generated at {post.time}</div>
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <div style={{ background: YELLOW + "22", color: YELLOW, borderRadius: 8, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>
                        Score: {post.score}
                      </div>
                      <Badge color={post.status === "posted" ? GREEN : ACCENT}>{post.status === "posted" ? "✅ Posted" : "🕐 Ready"}</Badge>
                    </div>
                  </div>

                  <div style={{ background: CARD2, borderRadius: 10, padding: 14, marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: PURPLE, fontWeight: 700, marginBottom: 6 }}>🎨 IMAGE PROMPT</div>
                    <div style={{ fontSize: 12, color: "#aab", lineHeight: 1.6 }}>{post.imagePrompt}</div>
                  </div>

                  <div style={{ background: CARD2, borderRadius: 10, padding: 14, marginBottom: 10 }}>
                    <div style={{ fontSize: 11, color: ACCENT, fontWeight: 700, marginBottom: 6 }}>📝 CAPTION</div>
                    <div style={{ fontSize: 12, color: "#ccd", lineHeight: 1.7, whiteSpace: "pre-line" }}>{post.caption}</div>
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 11, color: "#8899aa" }}>📘 Pages:</span>
                    {post.targetPages.map(pg => <Badge key={pg} color={ACCENT}>{pg}</Badge>)}
                    {post.groups > 0 && <Badge color={PURPLE}>+ {post.groups} groups</Badge>}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ── SETTINGS ── */}
          {tab === "settings" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {[
                {
                  title: "🕐 Posting Schedule",
                  content: (
                    <div>
                      <div style={{ fontSize: 13, color: "#8899aa", marginBottom: 12 }}>Post every X minutes (24/7 autopilot)</div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {[30, 60, 90, 120].map(v => (
                          <button key={v} onClick={() => setPostInterval(v)} style={{
                            padding: "8px 20px", borderRadius: 10, border: `1px solid ${postInterval === v ? ACCENT : "#1e2d42"}`,
                            background: postInterval === v ? "#1a2a4a" : CARD2, color: postInterval === v ? ACCENT : "#8899aa",
                            cursor: "pointer", fontWeight: 700, fontSize: 13,
                          }}>{v} min</button>
                        ))}
                      </div>
                    </div>
                  )
                },
                {
                  title: "🎯 Algorithm Mode",
                  content: (
                    <div>
                      <div style={{ fontSize: 13, color: "#8899aa", marginBottom: 12 }}>Optimize posts for:</div>
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {["viral", "reach", "engagement", "monetization"].map(v => (
                          <button key={v} onClick={() => setAlgoMode(v)} style={{
                            padding: "8px 20px", borderRadius: 10, border: `1px solid ${algoMode === v ? YELLOW : "#1e2d42"}`,
                            background: algoMode === v ? "#2a1a00" : CARD2, color: algoMode === v ? YELLOW : "#8899aa",
                            cursor: "pointer", fontWeight: 700, fontSize: 13, textTransform: "capitalize",
                          }}>{v}</button>
                        ))}
                      </div>
                    </div>
                  )
                },
                {
                  title: "🤖 Agent Features",
                  content: (
                    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                      {[
                        ["Auto Image Generation", autoImage, setAutoImage, "AI creates hyper-realistic images for every post"],
                        ["Crossposting to Groups", crosspost, setCrosspost, "Auto-find and post to related US Facebook groups"],
                      ].map(([label, val, set, desc]) => (
                        <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>{label}</div>
                            <div style={{ fontSize: 11, color: "#8899aa" }}>{desc}</div>
                          </div>
                          <Toggle on={val} onChange={set} />
                        </div>
                      ))}
                    </div>
                  )
                },
                {
                  title: "🇺🇸 US Audience Targeting",
                  content: (
                    <div style={{ fontSize: 13, color: "#8899aa", lineHeight: 1.8 }}>
                      All posts are optimized for the <strong style={{ color: "#fff" }}>US/American audience</strong> with:
                      <br />● Patriotic emotional triggers &nbsp;● US cultural references
                      <br />● Peak US timezone posting &nbsp;● US trending hashtags
                      <br />● Facebook US ad-eligible content &nbsp;● English language only
                    </div>
                  )
                },
              ].map(({ title, content }) => (
                <div key={title} style={{ background: CARD, borderRadius: 14, padding: 20, border: "1px solid #1e2d42" }}>
                  <div style={{ fontWeight: 700, marginBottom: 14 }}>{title}</div>
                  {content}
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
