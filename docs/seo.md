# SEO and public/private boundary

## Rules

- `/` is the only public, indexable URL. It is prerendered with the app in its
  default empty state, so its content never depends on a visitor's session.
- Sessions, drafts, imported JSON and API keys exist only in the browser
  (memory and `localStorage`). They have no routes and must never be added to
  the sitemap or rendered into `<head>`.
- Unknown paths: GitHub Pages serves `404.html` with HTTP 404; the client then
  renders `src/routes/+error.svelte`, which adds `noindex`.
- If a new public page is added, give it its own title, description and
  canonical in `<svelte:head>` and add it to `static/sitemap.xml` by hand.

## GSC-20261023 record

Owner split: Claude (Opus 5.5) did code, tests and deploy. Codex owns the Search
Console property, sitemap submission and Google-side checks.

**Root cause.** The homepage shipped only `<title>StanceLab</title>` from
`src/app.html`: no meta description, no canonical. There was no
`static/sitemap.xml` (`/sitemap.xml` returned 404), and robots.txt had no
`Sitemap:` line. The indexable text was only the form prompts.

**Fix.** Commit `8f449a0`:

- `src/routes/+page.svelte`: unique title, description, HTTPS self-canonical
  and OG tags. The static `<title>` was removed from `app.html` so there is
  only one.
- `src/lib/components/StartScreen.svelte`: a short "關於 StanceLab" intro
  below the form. The form, autofocus, demo mode and BYOK modal are unchanged.
- `static/sitemap.xml` (1 URL) and the `Sitemap:` line in `static/robots.txt`.
- `src/routes/+error.svelte`: `noindex` plus a link home.

**Tests (local).**

- `pnpm check`: 0 errors, 0 warnings.
- `DEPLOY_TARGET=github-pages BASE_PATH="" pnpm build`: OK.
- Prettier and ESLint are clean on the changed files. `pnpm lint` still fails
  on errors that were already there: Prettier in 4 untouched files, unused
  `FEELINGS`/`toggleFeeling`, and an `any` in `+page.svelte`.
- Built `index.html` has exactly 1 `<title>`, a description and a canonical,
  and no API key strings.
- Browser preview: after hydration there is 1 title and 1 canonical. The BYOK
  modal opens, demo mode works, and the workspace starts with the opinion in
  the notepad. Opinion text never appears in `<head>`; the URL stays `/`.
  `/session/abc123` renders `noindex` with no canonical.

**Deploy.** GitHub Actions run `39928127967` ("Deploy to GitHub Pages")
succeeded at 2026-10-23T08:56:25Z. Pages `last-modified`:
Fri, 23 Oct 2026 08:56:18 GMT.

**Production evidence (2026-10-23).**

| URL                                        | Result                                                                     |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| `https://stancelab.observe.tw/`            | 200, title/description/canonical present, intro present, no `X-Robots-Tag` |
| `http://stancelab.observe.tw/`             | 301 → `https://stancelab.observe.tw/`                                      |
| `https://skyhong2002.github.io/StanceLab/` | 301 → `https://stancelab.observe.tw/`                                      |
| `https://stancelab.observe.tw/index.html`  | 200, canonical → `/`                                                       |
| `https://stancelab.observe.tw/robots.txt`  | 200, allows all, `Sitemap: https://stancelab.observe.tw/sitemap.xml`       |
| `https://stancelab.observe.tw/sitemap.xml` | 200 `application/xml`, valid, **1 URL**: `https://stancelab.observe.tw/`   |
| `https://stancelab.observe.tw/session/abc` | 404                                                                        |
| `www.stancelab.observe.tw`                 | no DNS record (not used)                                                   |

Production metadata:

- Title: `StanceLab｜用三種 AI 角色把初步意見整理成清楚立場`
- Description: `StanceLab 是立場整理工具：寫下初步意見，由提問者、導師與對手三種 AI 角色協助你釐清、組織並挑戰想法，再把重點收進記事本整理成草稿。可用示範模式免金鑰試用，或自帶 OpenRouter API 金鑰。`
- Canonical: `https://stancelab.observe.tw/`

**Google side (Codex, 2026-10-23).**

- Search Console URL-prefix property `https://stancelab.observe.tw/` was
  created and verified automatically.
- Sitemap `https://stancelab.observe.tw/sitemap.xml` submitted. GSC shows
  Last read 10/23, status Success, Discovered pages 1.
- Live test of `https://stancelab.observe.tw/` with Google Inspection Tool
  (smartphone) at 17:15:51: Successful, Crawl allowed Yes, Indexing allowed
  Yes. Google read the self-referencing canonical
  `https://stancelab.observe.tw/`.
- Request indexing confirmed: "Indexing requested", "URL added to priority
  crawl queue".
- This only queues the page for crawling. It is **not** confirmed indexed yet.
  Do not submit again or re-request indexing.

**Still open.**

- Wait for Google to crawl the page, then check in URL Inspection whether it
  is indexed. Nothing beyond the queue has been confirmed.
- The 404 status comes from GitHub Pages. `noindex` is added only after JS
  hydration; the static `404.html` shell has no `<title>` or `noindex`.
- No `og:image` yet (optional).
