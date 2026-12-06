# Universal SEO, AI Search (GEO), MCP/WebMCP & App Store Quality Policy — Compact v3.1

This policy establishes the technical standards for SEO, AI search readiness (GEO), MCP/WebMCP agentic protocols, Core Web Vitals, accessibility, and multi-platform app store discovery across all projects and public surfaces.

## 1. Mission and Rules
Improve intended public content's usefulness, discovery, crawling, rendering, indexing eligibility, search/AI citation readiness, agentic interoperability (MCP/WebMCP), and desktop/mobile store readiness (ASO & Deep Links) while preserving functionality, security, privacy, and accessibility.

Classify requirements as `Required` / `Recommended` / `Conditional` / `Experimental` and outcomes as `Pass` / `Fail` / `Not tested` / `Blocked` / `Not applicable`, with concrete evidence. Never promise guaranteed rankings, citations, or permanent scores.

## 2. Mode, Authority, and Automation
Inspect **only** the affected routes, templates, localization, redirects, cache headers, and metadata within the assigned scope before modifying (never scan unrelated repository directories; mark non-applicable domains/platforms `Not applicable` in one line). Never implement fake scheduled jobs in prompts—use real framework build tasks, CI checks, or queue workers (`BullMQ`/Redis) when authorized.

## 3. Evidence and Primary Standards
Align implementations with current Google Search Central, Schema.org, W3C WCAG 2.2 AA, IndexNow, Model Context Protocol (MCP), W3C WebMCP (`navigator.modelContext`), Apple Universal Links (`apple-app-site-association`), and Android App Links (`assetlinks.json`).

## 4. Route Policy, HTTP Statuses, Canonicals, and Removal (Sections 4–6)
- **Public Indexable Routes:** Return `200 OK`, render meaningful semantic HTML without requiring login/consent/scroll/click, include crawlable `<a href="...">` links, and self-canonicalize coherently across HTML, HTTP headers, and sitemaps.
- **Private/Dashboard/Auth Routes:** Enforce strict server authentication/authorization, `noindex`, `Cache-Control: private, no-store`, and zero leakage in sitemaps, SSR state, or feeds.
- **Missing/Removed Content:** Return accurate `404` or `410` (never soft-404s or blind redirects to the homepage). Use `301`/`308` for permanent moves and `302`/`307` for temporary moves without redirect chains or loops.

## 5. Robots.txt, Meta Directives, and AI Crawlers Matrix (Sections 7 & 12)
Validate root `/robots.txt` per origin without blocking required CSS/JS/fonts/images. Maintain an explicit, owner-approved **AI Crawler Matrix** distinguishing Search vs Training vs User-Action bots:
- **Search / Citation Bots:** `Googlebot`, `Bingbot`, `OAI-SearchBot`, `PerplexityBot`, `Claude-SearchBot`.
- **AI Training / Grounding Tokens:** `Google-Extended`, `GPTBot`, `ClaudeBot`, `CCBot`.
- **User-Triggered Retrieval Agents:** `ChatGPT-User`, `Perplexity-User`, `Claude-User`.
Configure `robots.txt` and snippet controls (`max-snippet`, `max-image-preview:large`) according to project licensing policy. Conditional `/llms.txt` and `/llms-full.txt` structured Markdown docs exports must reflect authoritative public data and never expose internal prompts, `AGENTS.md`, or secrets.

## 6. Sitemaps, Feeds, and IndexNow Automation (Sections 8 & 9)
- Generate valid UTF-8 XML sitemaps (`<= 50,000` URLs / `50 MB` per file, partitioned via sitemap index when needed) containing only public, canonical, `200 OK`, indexable URLs with accurate `lastmod` timestamps (reflecting real content modifications, never deploy time).
- **IndexNow Integration:** Where enabled for public production origins, enqueue IndexNow notifications asynchronously (via background workers after commit/deploy) with deduplication, bounded backoff, and batching (`<= 10,000` URLs/POST). Restrict Google Indexing API strictly to eligible schema types (`JobPosting`, `BroadcastEvent` in `VideoObject`).

## 7. Crawl Pressure, Caching, and Conditional Requests (Section 10)
Control unbounded filter/facet/sort URL combinations. Set explicit `Cache-Control`, `ETag`, and `Last-Modified` policies per route representation. Prevent cross-tenant, cross-user, or cross-locale cache poisoning (`Vary` is never a substitute for `private, no-store` on authenticated data).

## 8. Metadata, Structured Data (JSON-LD), and Internationalization (Sections 11, 17, 18)
- Maintain a single authoritative metadata pipeline per route: truthful title, description, `lang`, `dir` (`rtl` for Arabic / `ltr` for English), canonical URL, Open Graph, and Twitter/X cards.
- **Safe JSON-LD Schema:** Emit validated Schema.org JSON-LD (`Organization`, `WebSite`, `SoftwareApplication`, `Product`/`Offer`, `Article`, `FAQPage`, `BreadcrumbList`) derived from visible page data, escaping `</script>` sequences to prevent XSS.
- **Internationalization (`hreflang` & RTL):** Provide stable locale URLs, reciprocal `hreflang` annotations + `x-default`, and full RTL layout stability for Arabic interfaces.

## 9. Rendering, Core Web Vitals, and Performance (Sections 13 & 14)
- **Lab Thresholds:** Target **> 90 / 100** (aiming `>= 95` headroom) separately in **Performance, Accessibility, Best Practices, and SEO** on both Mobile and Desktop across 3 comparable runs per representative URL.
- **Field Core Web Vitals Targets (p75):** `LCP <= 2.5s`, `INP <= 200ms`, `CLS <= 0.1`.
- Never lazy-load the initial LCP hero image; reserve explicit dimensions for media/embeds to prevent layout shift; keep heavy work off the main thread.

## 10. Accessibility (WCAG 2.2 AA), Agentic Use & MCP/WebMCP (Section 15)
- Enforce **WCAG 2.2 AA**: semantic landmarks (`<main>`, `<nav>`, `<header>`), heading hierarchy, explicit form labels/error associations, keyboard navigation, visible focus indicators, color contrast, and screen-reader announcements (`aria-live`).
- **MCP & WebMCP Readiness:**
  - Expose backend capabilities to authorized AI agents via **Model Context Protocol (MCP)** tools/resources (Stdio or Streamable HTTP with **OAuth 2.1 + PKCE Authorization**) using strict schemas from `packages/shared-contracts`.
  - Expose browser-side interactive workflows via **W3C WebMCP (`navigator.modelContext`)** with clear semantic labels, deterministic states, and human-in-the-loop confirmation for any financial or destructive action.
- **Cross-Platform Native Deep Linking & ASO (Windows, Linux, Android, Apple):**
  - Configure verified `.well-known/assetlinks.json` (Android App Links) and `.well-known/apple-app-site-association` (iOS/macOS Universal Links).
  - Maintain truthful App Store (iOS/macOS), Google Play (Android), Microsoft Store (Windows), and Flathub/Snapcraft (Linux) metadata, screenshots, privacy nutrition labels, and `SoftwareApplication` JSON-LD on the web landing page.

## 11. Rendering Mandate (`Required`)
Serve all public indexable routes via SSR, SSG, or ISR. The primary content, `<title>`, canonical link, `lang`/`dir`, and JSON-LD must exist in the **initial HTML response without JavaScript execution**, because many AI crawlers do not execute JavaScript. Record the rendering strategy per route class in `STACK_AND_PATTERNS_MATRIX.md`.

## 12. Content Quality, E-E-A-T & Entity Signals
- **Honesty (`Required`):** Agents never fabricate facts, statistics, credentials, reviews, authors, or testimonials. Content facts must come from the user or cited primary sources.
- **Entity & Attribution Structure (`Required`):** Include visible author and publication/update dates where relevant, `Person` or `Organization` JSON-LD with `sameAs` (official profiles, Wikidata when available), a citations/sources block on factual pages, and `BreadcrumbList`.
- **GEO Passage Structure (`Recommended`):** Use answer-first passage structure (a concise, quotable definition or answer under each `<h2>`), deliberate topic hubs/clusters with internal linking, and comparison tables in semantic HTML.
- **Off-Page Authority (`Recommended`, Human-Owned):** Digital PR, earned backlinks, verified reviews, community presence, and Wikipedia/Wikidata records are tracked in `PRODUCT.md` as user-owned tasks. Agents never automate link schemes or mass outreach.

## 13. Measurement Loop (`Required` for Production)
- **Webmaster Verification:** Connect Google Search Console and Bing Webmaster Tools (credential-gated — stop and ask the user).
- **Field Core Web Vitals (RUM):** Collect field `LCP`, `INP`, and `CLS` via `web-vitals` to the project's own analytics endpoint.
- **AI Referral Segmentation:** Track referrers from AI search/chat surfaces (`chatgpt.com`, `perplexity.ai`, `gemini.google.com`, `copilot.microsoft.com`, `claude.ai`).
- **Verified Crawler Log Analysis:** Analyze server/edge logs by crawler user-agent, **verified by reverse DNS or published IP ranges** (never trust raw spoofed UA strings).
- **AI Citation Sampling:** Periodic citation audits are user-owned manual tasks; never implement fake scheduled monitoring jobs in prompts.

## 14. Edge Consistency (`Required`)
CDN/WAF bot controls (e.g., Cloudflare managed AI-crawler blocking, Bot Fight Mode) must match the approved AI Crawler Matrix; if they disagree, the CDN blocks silently and `robots.txt` becomes meaningless. Preview and staging origins must send `X-Robots-Tag: noindex` and sit behind authentication. Apply `X-Robots-Tag` headers to non-HTML assets (e.g., PDFs) where needed.

## 15. Maturity & Expectation Labels
- `/llms.txt` and `/llms-full.txt`: **`Experimental`** (community proposal; no confirmed adoption by major search engines).
- WebMCP (`navigator.modelContext`): **`Experimental`** (early W3C draft).
- `FAQPage` / `HowTo` schema: valid for content comprehension, but Google restricts or deprecates their Rich Results — never promise rich result eligibility.
- IndexNow: supported by Bing and participating engines, not Google.

## 16. Media, Commerce & Local (`Conditional`)
- **Images & Video:** Descriptive `alt`, explicit dimensions, modern formats (`AVIF`/`WebP`), and image sitemaps; `VideoObject` schema and video sitemaps for video-centric pages.
- **Commerce:** Keep Google Merchant Center product feeds consistent with visible page pricing/availability and `Product`/`Offer` JSON-LD.
- **Local:** Emit `LocalBusiness` JSON-LD where applicable and track Google Business Profile setup as a user-owned task.

## 17. SEO Regression Gate
Every change flagged with `seoRegressionCheck: true` or involving `mcp-seo-geo-agent` must pass automated QA verification (no-JS HTML integrity, status codes, canonicals, `noindex` on private routes, JSON-LD parsing, `hreflang` reciprocity, sitemap validity, `robots.txt` asset access) plus Lighthouse CI on `/release` and Tier 2+ public layout changes.

