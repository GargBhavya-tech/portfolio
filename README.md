# Bhavya Garg: portfolio

**Live: https://gargbhavya-tech.github.io/portfolio/**

A LiDAR-scanned city you can skate, with projects that run in the browser.

- **Drive:** `W`/`S` or arrows push the skater, `Space` ollies, `E` opens the district you are in. Scrolling works too.
- **Command bar:** press `/` or `Ctrl K`, then try `chronos`, `causal` or `help`.
- **Live demos:** a browser port of ChronosFeed's ring buffer and gap recovery, and an interactive causal graph for UrbanPulse.
- **Recruiter mode:** the same content as one fast, plain page.

## Run locally

```bash
npm install
npm run dev
```

Built with Next.js, React Three Fiber, Motion, Lenis and Tailwind CSS. Design notes are in [DESIGN.md](DESIGN.md); all site content lives in `src/content/profile.ts`.

Every push to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`.
