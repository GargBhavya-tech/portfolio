// Single source of truth for every fact on the site.
// Confirmed with Bhavya on 2026-10-20. Do not add claims that aren't in resume 4 or a README.

export type Pillar = "perception" | "quant" | "systems";

export type Metric = { label: string; value: string };

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  pillars: Pillar[];
  stack: string[];
  metrics: Metric[];
  award?: string;
  repo?: string;
  links?: { label: string; href: string }[];
  /** YouTube id of a real demo, shown as the case-study banner */
  video?: string;
  team?: string;
  /** feature = full case study, card = grid card, archive = list row */
  tier: "feature" | "card" | "archive";
  /** false until the repo is pushed public */
  published: boolean;
};

const gh = (repo: string) => `https://github.com/GargBhavya-tech/${repo}`;

/** Case-study copy for the flagship projects. Every line traces to resume 4/3 or the repo README. */
export type Story = {
  category: string;
  year: string;
  problem: string;
  built: string[];
  result: string;
};

export const stories: Record<string, Story> = {
  secondsense: {
    category: "On-device ML · Accessibility",
    year: "2026",
    problem:
      "Blind and low-vision travellers need to know what is ahead of them with no network and no subscription, and an AI must never be the thing that says “it’s safe to cross.”",
    built: [
      "Fused real-time object detection and monocular depth estimation on the phone’s Hexagon NPU, with a five-signal drop-off detection state machine.",
      "Designed a three-channel sonification engine: pan is direction, pulse rate is distance, timbre is identity, backed by graded haptics.",
      "Engineered a six-layer Safety Gate so the on-device LLM can never answer “is it safe to cross?”",
    ],
    result: "100% refusal on held-out safety phrases across three languages. First prize, student category, iQOO Hackathon Bengaluru.",
  },
  drishti: {
    category: "LiDAR mapping · Autonomy",
    year: "2026",
    problem:
      "Off-road vehicles map terrain on uniform grids: too coarse up close, wasted effort far away, and blind to holes in the ground.",
    built: [
      "A 2.5D map whose resolution follows the sensor’s own beam geometry: 5 cm cells near the vehicle, 40 cm by 100 m.",
      "Negative-obstacle detection for ditches and drop-offs that height maps usually hide.",
      "Semantic segmentation, tracking and a perception-limited speed envelope on top.",
    ],
    result: "Built for Smart India Hackathon 2026, DRDO problem statement 26053.",
  },
  chronosfeed: {
    category: "Low-latency systems · Market data",
    year: "2026",
    problem: "Exchanges broadcast market data over UDP multicast. A subscriber has to keep up, notice gaps and recover them without falling behind.",
    built: [
      "A C++17 feed modelled on NSE/CME-style broadcast, with a lock-free ring buffer and a dedicated retransmit thread for gap recovery.",
      "A packed binary wire format: 49-byte market messages, 22-byte retransmit requests.",
      "Per-message latency tracking (mean, p99, max) over a rolling 10,000-message window, on a cross-platform socket layer for Windows and Linux.",
    ],
    result: "About 2.1M messages per second, against about 340K for TCP unicast.",
  },
  urbanpulse: {
    category: "Causal ML · Traffic",
    year: "2026",
    problem: "Traffic forecasts confuse correlation with cause, so they can predict a jam but not say what to fix.",
    built: [
      "PCMCI causal-graph discovery across 66 road links in Pangyo, South Korea, finding 28 causal edges.",
      "Compared 7 forecasting models on de-seasonalised, feature-engineered series, with SHAP explanations.",
      "Served precomputed artifacts through a read-only FastAPI layer to a React and three.js front end.",
    ],
    result: "ROC-AUC 0.97+. Co-authored an IEEE Dataport dataset (DOI 10.21227/wqyg-vs93) and won the IEEE Dataport 2026 Hackathon.",
  },
  traced: {
    category: "Computer vision · Security",
    year: "2026",
    problem: "Security cameras get covered, defocused or re-configured, and naive detectors also fire on rain, dusk and slow drift.",
    built: [
      "A 7-layer stateless pipeline: MOG2 background modelling plus edge-density ratio, Laplacian variance and coefficient of variation.",
      "A drift-routing state machine with dwell timers and adaptive EMA baselines that sorts anomalies into security alerts or maintenance tickets.",
      "Grad-CAM explanations, SHA-256-hashed audit logs, and a FastAPI/WebSocket backend with a live React dashboard.",
    ],
    result: "A synthetic-clock test suite at 100% coverage. Finalist, India’s first Computer Vision Hackathon at RVCE.",
  },
  "phantom-echo": {
    category: "3D reconstruction · Sensing",
    year: "2026",
    problem: "Rebuild the parts of a scene that no camera ever saw, without letting a generative model invent geometry it can’t justify.",
    built: [
      "A Prove → Measure → Imagine pipeline: 8 physics contradiction laws rule out impossible geometry first.",
      "Smartphone acoustic “bat-sonar” triangulation measures what the camera can’t, and generation fills only what remains.",
      "A Reason → Act → Observe planner, real-time streaming to a Three.js dashboard, and ROS2 Nav2 integration.",
    ],
    result: "F1@5cm 0.957 and median error 0.98 cm on a blind, held-out real-world RGB-D benchmark.",
  },
};

export const profile = {
  name: "Bhavya Garg",
  headline: "I build AI that senses the physical world, and systems fast enough to act on it.",
  location: "Bengaluru, India",
  email: "bhavya.garg@iiitb.ac.in",
  links: {
    github: "https://github.com/GargBhavya-tech",
    linkedin: "https://www.linkedin.com/in/bhavya-garg-8b7868377",
    codeforces: "https://codeforces.com/profile/Bhavya_Garg07",
  },
  codeforcesHandle: "Bhavya_Garg07",
  pillars: {
    perception: { label: "Perception", blurb: "Computer vision, depth, LiDAR, on-device ML" },
    quant: { label: "Quant & low-latency", blurb: "Market data, alpha research, causal models" },
    systems: { label: "Software engineering", blurb: "Backends, real-time pipelines, shipped products" },
  } satisfies Record<Pillar, { label: string; blurb: string }>,
  education: {
    school: "IIIT Bangalore",
    degree: "B.Tech, Computer Science",
    graduation: "2029",
  },
  experience: [
    {
      role: "Software Engineering Intern",
      org: "CinQue Networks",
      where: "Remote · Bengaluru",
      period: "Jun 2026 – Aug 2026",
      points: [
        "Product engineering across the full lifecycle: requirements, design, implementation, testing.",
        "Built and tested features with the engineering team through weekly planning and review.",
      ],
    },
    {
      role: "Founder & President, Skating Club",
      org: "La Blossoms School",
      where: "",
      period: "Jan 2024 – Feb 2025",
      points: [
        "Founded a city-level skating club and grew it to 50+ skaters.",
        "Ran inter-school and city competitions; raised sponsorships and hired instructors.",
      ],
    },
  ],
} as const;

export const achievements = [
  { title: "Winner, iQOO Hackathon, Bengaluru", detail: "Student category, for SecondSense" },
  { title: "Winner, IEEE Dataport 2026 Hackathon", detail: "Co-authored the UrbanPulse dataset" },
  { title: "Winner, Novo Nordisk National Hackathon", detail: "AegisX, agentic co-pilot for GxP audit readiness; presented to the VP" },
  { title: "Winner, Bengaluru Tech Week Buildathon", detail: "Also 2nd runner-up, Databricks track" },
  { title: "Samsung EnovateX: Semifinalist", detail: "Top 50 of 1,00,000+ registrations" },
  { title: "Finalist, India's 1st Computer Vision Hackathon (RVCE)", detail: "AI & ML track, for T.R.A.C.E.D" },
  { title: "WorldQuant BRAIN Research Consultant", detail: "Gold status, 10,000+ points" },
  { title: "Codeforces Specialist", detail: "Rating 1400–1599" },
  { title: "Integral Cup 2026: Top 400", detail: "National undergraduate maths competition (Optiver)" },
] as const;

export const skills = {
  Languages: ["C++", "C", "Python", "Kotlin", "TypeScript", "SQL"],
  "ML / Vision": ["PyTorch", "HuggingFace", "OpenCV", "MediaPipe", "TFLite", "YOLO", "XGBoost", "CatBoost", "scikit-learn"],
  "Quant / Stats": ["Time-series forecasting", "Causal discovery (PCMCI)", "Backtesting", "Risk controls", "SHAP"],
  Systems: ["FastAPI", "React", "Three.js", "LangGraph", "Neo4j", "ChromaDB", "Docker", "UDP multicast", "Multithreading"],
} as const;

export const projects: Project[] = [
  // ---------- feature: full case studies ----------
  {
    slug: "secondsense",
    name: "SecondSense",
    tagline: "Offline navigation for blind and low-vision travellers: a chest-mounted phone turns the camera into spatial sound and haptics.",
    pillars: ["perception", "systems"],
    stack: ["Kotlin", "Android", "TFLite / QNN", "YOLO", "Depth-Anything", "MediaPipe", "Gemma"],
    metrics: [
      { label: "Safety-phrase refusal", value: "100%" },
      { label: "Languages", value: "3" },
      { label: "Network needed", value: "0" },
    ],
    award: "Winner, iQOO Hackathon",
    repo: gh("secondsense"),
    tier: "feature",
    published: true,
  },
  {
    slug: "drishti",
    name: "DRISHTI",
    tagline: "Adaptive variable-resolution 2.5D LiDAR mapping for off-road autonomous vehicles, with negative-obstacle detection.",
    pillars: ["perception"],
    stack: ["Python", "LiDAR", "Semantic segmentation", "Tracking"],
    metrics: [
      { label: "Near-field cell", value: "5 cm" },
      { label: "Cell at 100 m", value: "40 cm" },
    ],
    award: "SIH 2026 · DRDO PS 26053",
    repo: gh("Drishti"),
    tier: "feature",
    published: true,
  },
  {
    slug: "chronosfeed",
    name: "ChronosFeed",
    tagline: "Exchange-style low-latency market data feed in C++17 over UDP multicast, with gap recovery.",
    pillars: ["quant", "systems"],
    stack: ["C++17", "UDP multicast", "Lock-free ring buffer", "CMake"],
    metrics: [
      { label: "Throughput", value: "2.1M msg/s" },
      { label: "vs TCP unicast", value: "6.2×" },
      { label: "Wire message", value: "49 B" },
    ],
    repo: gh("ChronosFeed."),
    tier: "feature",
    published: true,
  },
  {
    slug: "urbanpulse",
    name: "UrbanPulse",
    tagline: "Causal traffic intelligence: PCMCI separates true congestion drivers from correlations across a highway network.",
    pillars: ["quant", "perception"],
    stack: ["Python", "PCMCI", "CatBoost", "XGBoost", "SHAP", "FastAPI", "Three.js"],
    metrics: [
      { label: "Road links", value: "66" },
      { label: "Causal edges found", value: "28" },
      { label: "ROC-AUC", value: "0.97+" },
    ],
    award: "Winner, IEEE Dataport 2026 Hackathon",
    repo: gh("UrbanPulse"),
    links: [{ label: "IEEE Dataport (DOI)", href: "https://doi.org/10.21227/wqyg-vs93" }],
    tier: "feature",
    published: true,
  },
  {
    slug: "traced",
    name: "T.R.A.C.E.D",
    tagline: "Camera-tamper detection that tells malicious occlusion, defocus and settings tampering apart from natural drift.",
    pillars: ["perception", "systems"],
    stack: ["Python", "OpenCV", "MediaPipe", "PyTorch", "FastAPI", "React"],
    metrics: [
      { label: "Pipeline layers", value: "7" },
      { label: "Test coverage", value: "100%" },
    ],
    award: "Finalist, India's 1st CV Hackathon",
    repo: gh("T.R.A.C.E.D"),
    tier: "feature",
    published: true,
  },
  {
    slug: "phantom-echo",
    name: "Phantom-Echo Reveal",
    tagline: "Occlusion-aware 3D reconstruction that fuses physics, smartphone bat-sonar and generative completion: prove, measure, imagine.",
    pillars: ["perception"],
    stack: ["PyTorch", "3D Gaussian Splatting", "MobileSAM", "FastAPI", "Three.js", "ROS2"],
    metrics: [
      { label: "F1 @ 5 cm", value: "0.957" },
      { label: "Median error", value: "0.98 cm" },
    ],
    repo: gh("Phantom-Echo-Reveal"),
    links: [{ label: "Demo video", href: "https://youtu.be/yK_UO12oUd8" }],
    video: "yK_UO12oUd8",
    tier: "feature",
    published: true,
  },

  // ---------- card ----------
  {
    slug: "risk-sentinel",
    name: "Risk Sentinel AI",
    tagline: "Unified risk engine: real-time fraud-spike detection, abuse-ring graphs and automated chargeback evidence.",
    pillars: ["quant", "systems"],
    stack: ["Python", "Graph analytics"],
    metrics: [{ label: "Spike detection", value: "<5 ms" }],
    award: "Razorpay AI Buildathon 2026",
    repo: gh("risk-sentinel-ai"),
    tier: "card",
    published: true,
  },
  {
    slug: "sentinel",
    name: "Sentinel",
    tagline: "Slack-native multi-agent fraud investigator whose agents cross-examine each other to surface contradictions.",
    pillars: ["systems"],
    stack: ["Python", "TypeScript", "FastAPI", "PostgreSQL", "NetworkX"],
    metrics: [{ label: "Slack ACK", value: "<5 ms" }],
    award: "Slack Agent Builder Challenge 2026",
    repo: gh("Sentinel"),
    tier: "card",
    published: true,
  },
  {
    slug: "redrob",
    name: "Redrob Ranker",
    tagline: "Reads a job description and ranks a 100K-candidate pool into a top-100 shortlist with a grounded reason per candidate.",
    pillars: ["systems"],
    stack: ["Python"],
    metrics: [
      { label: "Pool", value: "100K" },
      { label: "Runtime (CPU)", value: "~45 s" },
    ],
    repo: gh("Redrob-Ranker"),
    tier: "card",
    published: true,
  },
  {
    slug: "event-horizon",
    name: "Event Horizon",
    tagline: "Dark-web threat intelligence: BERT classifier into an XGBoost risk scorer and a 3-agent LangGraph analyst.",
    pillars: ["systems", "perception"],
    stack: ["PyTorch", "LangGraph", "FastAPI", "React", "D3.js", "Neo4j"],
    metrics: [{ label: "Classifier F1", value: "91.3%" }],
    award: "HackNite 2026",
    repo: gh("Event-horizon"),
    tier: "card",
    published: true,
  },
  {
    slug: "thakaan",
    name: "Thakaan",
    tagline: "On-device Android app that senses an outdoor worker's heat strain and routes them to shade and water first.",
    pillars: ["perception", "systems"],
    stack: ["Kotlin", "Android", "On-device ML"],
    metrics: [],
    repo: gh("Thakaan"),
    tier: "card",
    published: true,
  },
  {
    slug: "fusionsegnet",
    name: "FusionSegNet",
    tagline: "Multi-sensor drivable-space segmentation on nuScenes, trained from scratch, no pretrained weights.",
    pillars: ["perception"],
    stack: ["PyTorch", "EfficientNet-B0", "ASPP", "Attention U-Net"],
    metrics: [{ label: "TTA views", value: "5" }],
    repo: gh("fusionsegnet-drivable-space"),
    tier: "card",
    published: true,
  },
  {
    slug: "phantos",
    name: "Phantos",
    tagline: "Forensics copilot for validating audio-video authenticity.",
    pillars: ["perception"],
    stack: ["TypeScript"],
    metrics: [],
    repo: gh("phantos"),
    tier: "card",
    published: true,
  },
  {
    slug: "air-duel",
    name: "AIR DUEL",
    tagline: "Webcam fighting game: pose tracking drives 3D fighters against a server-side AI opponent.",
    pillars: ["perception", "systems"],
    stack: ["JavaScript", "React", "Node", "Pose tracking", "Three.js"],
    metrics: [],
    repo: gh("air-duel"),
    tier: "card",
    published: true,
  },

  // ---------- unpushed: shown once Bhavya pushes them ----------
  {
    slug: "pramaan",
    name: "PRAMAAN",
    tagline: "Face liveness and presentation-attack detection for the MOSIP registration client, with signed proofs.",
    pillars: ["perception"],
    stack: ["Java", "Gradle", "Liveness / PAD"],
    metrics: [{ label: "Tests passing", value: "665" }],
    award: "MOSIP Decode 2026",
    repo: gh("pramaan"),
    tier: "card",
    published: false,
  },
  {
    slug: "cascade",
    name: "CASCADE",
    tagline: "Causal cascade-risk API: a PCMCI causal graph over 207 LA freeway sensors predicts where congestion spreads next.",
    pillars: ["quant"],
    stack: ["Python", "PCMCI", "FastAPI"],
    metrics: [
      { label: "Hit@5, held-out events", value: "70.9%" },
      { label: "Causal edges", value: "1,683" },
    ],
    repo: gh("cascade"),
    tier: "card",
    published: false,
  },
  {
    slug: "rag-regression",
    name: "RAG Regression Detector",
    tagline: "Breaks every RAG answer into atomic claims, checks each against its source with a local NLI model, and blames retrieval or generation.",
    pillars: ["systems"],
    stack: ["Python", "NLI", "FastAPI"],
    metrics: [],
    repo: gh("rag-regression-detector"),
    tier: "card",
    published: false,
  },
  {
    slug: "neural-dj",
    name: "Neural DJ Pro",
    tagline: "Browser DJ that plans the set before you play it: BPM/key analysis, simulated-annealing ordering, MediaPipe air-mixing, Demucs stems.",
    pillars: ["perception"],
    stack: ["Python", "librosa", "MediaPipe", "Demucs"],
    metrics: [],
    repo: gh("neural-dj-pro"),
    tier: "card",
    published: false,
  },

  // ---------- archive ----------
  {
    slug: "aura-v2x",
    name: "Aura V2X",
    tagline: "V2V mesh routing that turns nearby fleet vehicles into relays for emergency vehicles in cellular dead zones.",
    pillars: ["systems"],
    stack: ["Python", "Flask", "NetworkX", "Leaflet"],
    metrics: [{ label: "Blackout vs fastest route", value: "8 s vs 47 s" }],
    team: "Team project with Bhaskar Kumar Arya",
    repo: "https://github.com/Bhaskar-kumar-arya/Aura-V2X---Autonomous-Urban-Relay-Architecture",
    tier: "archive",
    published: true,
  },
  {
    slug: "echolang",
    name: "EchoLang",
    tagline: "Real-time voice interpreter that keeps the speaker's emotion and tone in the translation.",
    pillars: ["perception"],
    stack: ["Python", "FastAPI"],
    metrics: [],
    repo: gh("Echolang"),
    tier: "archive",
    published: true,
  },
  {
    slug: "pose-bridge",
    name: "Pose Telemetry Bridge",
    tagline: "Streams pose-tracking data to web games over WebSocket with a typed message schema.",
    pillars: ["systems"],
    stack: ["TypeScript", "WebSocket"],
    metrics: [],
    repo: gh("pose-telemetry-bridge"),
    tier: "archive",
    published: true,
  },
  {
    slug: "backtester",
    name: "Stock Backtester",
    tagline: "Modular C backtesting platform: SMA/RSI strategies, risk controls, multi-user auth.",
    pillars: ["quant"],
    stack: ["C", "Make"],
    metrics: [],
    repo: gh("Stock-Back-testing-System-with-User-Management"),
    tier: "archive",
    published: true,
  },
  {
    slug: "trading-sim",
    name: "Stock Trading Simulator",
    tagline: "CLI paper-trading simulator with live Yahoo Finance prices.",
    pillars: ["quant"],
    stack: ["Python", "yfinance"],
    metrics: [],
    repo: gh("Stock-Trading-Simulator"),
    tier: "archive",
    published: true,
  },
];

export const visibleProjects = projects.filter((p) => p.published);
