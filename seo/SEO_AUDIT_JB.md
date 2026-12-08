# Jerome Baker SEO audit before cutover

Date: Dec 7, 2026. Branch `seo/toolbox-audit`, based on main at e324287 (the cutover build). Cutover happens only after this branch has been reviewed and merged.

## Verdict

The cutover build is clean for search:
- Every old URL that Google sends traffic to lands on its new page in one 301. That is 170 paths, and all 1,755 literal redirect rules were tested the same way.
- No 302s, 404s or loops on any of them.
- One canonical per page, on the page's own URL.
- All 409 JSON-LD blocks are valid.
- Every indexable page has a title and a description.

Four decisions are needed at cutover; they are listed at the end.

## What was installed

- **SEO toolbox:** Drive `Claude Toolboxes/seo-toolbox`, linked into `~/.claude/skills/seo-toolbox` and pinned for offline use. It has a routing line in `~/.claude/CLAUDE.md` and in the router master on Drive.
- **Marketing skills:** coreyhaines31/marketingskills at **b985a4d730746020a35e0cc5b40b41ce09b296d4** (hash confirmed). Eight folders were copied: seo-audit, schema, ai-seo, site-architecture, programmatic-seo, link-building, directory-submissions and competitors.
  - I read them first. They contain only markdown, eval JSON and one CSV template, with no scripts and no hooks.
  - The old seo-audit and schema (c836332) are kept in `~/.claude/skills-backup/c836332-20261207`.
- **Claude SEO:** AgriciDaniel/claude-seo at **b209a0976b2bf5b1363c537c2505a53c2680316f**. It was cloned and read but is **not installed**; it goes in after cutover, at project scope.
  - **Hooks it would register:**
    - Before every Read, Write, Edit, Grep and Glob: blocks reads of its own key store.
    - After HTML edits: a schema check.
    - Around DataForSEO calls: a budget gate.
    - Around PostHog: a read-only gate.
  - **Network:** no telemetry. Outbound calls go only to Google APIs, Bing, IndexNow, Common Crawl, Moz and optional paid APIs.

## Access

- **Search Console:** works. The service account `jb-search-console@jbd-glass.iam.gserviceaccount.com` owns `sc-domain:jeromebaker.com`, verified by a DNS TXT record that must stay in place. Its key is in the vault as `google-search-console`.
- **PageSpeed Insights:** keyless; enough for spot checks.
- **Bing Webmaster Tools:** not set up. At cutover: David's sign-in, then "Import from Google Search Console".

## Commits on the branch

| Commit | What it does |
|---|---|
| 70f8c02 | **One self-canonical plus a matching og:url on every page.** The 16 glass type pages carried two canonicals (the Glass page's and their own), so Google could fold /glass/bongs/ into /glass/. /glass/bongs/ is the landing page for /collections/bongs, with 346 clicks in 90 days. The fix is in `tools/build_seo.py` and `tools/build_categories.py`, so a rebuild can't undo it. |
| 9e68919, 8ce1dec | **Home and Glass titles.** "Jerome Baker. Weird since 1991." becomes "Jerome Baker Designs: Hand-Blown Bongs, Pipes and Dab Rigs", and "The Glass. Jerome Baker" becomes "Jerome Baker Glass: Hand-Blown Bongs, Pipes and Dab Rigs". The share-card titles keep the brand line. |
| d122d0e | **Keiki redirects.** 24 old Keiki URLs go to /glass/keikis/ instead of /glass/bongs/. |
| 257c7c3 | **3D viewers out of the index.** The 36 3D viewer files get `X-Robots-Tag: noindex`. |
| e3ce23f | **Merch redirects.** `netlify/shop-redirects.txt` was never copied into the deployed redirects, so 49 old merch product URLs would have landed on /glass/. `netlify/build.sh` now puts them first, and they are 301, not 302. |
| ddd2ee8, 80b4036, 470835f | **Shop pages rebuilt from tonight's feed:** the 24 merch items added today, titles within 65 characters, descriptions within 160, and twin products told apart. **Five stale pages retired with 301s.** Two duplicates go to their live twin. Three linked to the dead jeromebaker.shop store and now go to /shop/hats/. |
| 4c9d592 | **One hop through collections.** `/collections/<any>/products/<merch>` reaches its page in one hop. |
| 65f204f, 9841169 | **Sitemap.** 243 URLs, each with a lastmod. |

## Before and after

| | Old Shopify pages (baseline Dec 7, 178 URLs with traffic) | New cutover build |
|---|---|---|
| Home title | Jerome Baker Designs | Jerome Baker Designs: Hand-Blown Bongs, Pipes and Dab Rigs |
| JSON-LD | none in the HTML | 409 valid blocks: Organization, WebSite, CollectionPage, ItemList, BreadcrumbList, Product and Offer |
| Pages missing a meta description | 63 of 173 | 0 |
| Canonical | Shopify default | One per page, `https://jeromebaker.com/.../` |
| AI crawlers | Shopify default robots | All allowed, with the sitemap listed |

The baseline data is `seo/old-site-baseline.json`: title, description, H1, canonical, robots tag, JSON-LD types and word count for each old URL. It is the "before" for checking rankings after the move.

## Proposals still open

1. **shop.jeromebaker.com.** After cutover it still serves /collections/bongs, /pages/about-us and the rest with the same content as the new site. Add `noindex` to every Shopify template except product and cart, **on cutover day, not before**: until DNS moves, those pages are what jeromebaker.com redirects to. This is a Shopify theme edit and needs David's yes.
2. **The staging host, `jeromebaker.cannacrypted.com`, appears in 189 pages and 4 builders.** Swap it for `jeromebaker.com` in the cutover PR, not before: until DNS moves, the staging host is where those images resolve.
   - **og:image:** in comics (7), crew (36), glass (17), shop (119) and the hand-written pages.
   - **Builders:** `ASSET_HOST` in `tools/build_shop_pages.py`, plus the host in `tools/build_crew.py` and `tools/build_comic_slides.py` (including the "jeromebaker.cannacrypted.com/comics" text drawn on the slide).
   - **`tools/build_legal.py`:** the privacy and terms pages say "This site, jeromebaker.cannacrypted.com, is run by…". That legal text must name jeromebaker.com once it is live.
3. **llms.txt.** A draft is at `seo/proposals/llms.txt`.
4. **Long titles.** 34 titles are still over 65 characters because the product names alone are long (for example "Bandeau Bikini NY Drop 1 Hybrid Style Solid Color"). Shorten the names in Shopify or Woo if wanted.
5. **Week-one copy work**, from `seo/gsc-opportunities.csv` (80 rows):
   - "tommy chong bong" (position 10.6, 147 impressions): use the plain phrase in the /glass/tommy-chong/ copy.
   - "vintage jerome baker bongs" (11.8, 64): a history line on /glass/limited-edition/.
   - "designer bongs" (18): /glass/bongs/ copy.
   - "jerome baker cannabis" and "jerome baker weed" can't go in body copy, because the scrub rule swaps those words there. Leave them.

## Where a tool disagreed with the brief

- I couldn't find the Dopestr brief in this repo, so titles and descriptions were checked against Search Console and the toolbox rules. Proposals 4 and 5 need a look against the brief.
- Plain words versus stylized: `tools/scrub.py` keeps plain words in title, description, H1, alt text and JSON-LD, and swaps them only in og: tags and body copy. That matches the toolbox, so there is no conflict.

## Redirect verification

A Netlify `_redirects` simulator (first match wins, splats and placeholders, a real file shadows a non-forced rule, trailing slash normalized) was run against the cutover `dist/`, built exactly as `netlify/build.sh` builds it:

- 170 old URLs with Google traffic: 167 reach a page, and 3 (cart, login, register) go to shop.jeromebaker.com. All take 1 hop and all are 301.
- 1,755 literal redirect sources: all take 1 hop and all are 301. 1,751 reach a page and 4 go to the shop.
- Only a URL that never existed and falls to the last catch-all takes 2 hops. That is intentional.
- `tools/verify_redirects.py` doesn't exist in this repo; the simulator stood in for it.

## Not done, and why

- **Link reclamation:** the Ahrefs and Search Console link exports (`migration/inputs/*.csv`) aren't in this repo. Point me to them and I'll build `seo/outreach-targets.csv`. No outreach goes out either way.
- **Claude SEO `/seo audit` and drift:** after cutover.

## Cutover-day checklist

1. Merge this branch after review, then the MODE=cutover PR, with the `ASSET_HOST` flip.
2. Move DNS. Rerun the redirect simulator against the live site, plus a real fetch of the top 30 URLs.
3. Add noindex to the shop.jeromebaker.com templates (David's yes).
4. Submit `https://jeromebaker.com/sitemap.xml` in Search Console (the service account can do it). Request indexing for /, /glass/bongs/, /glass/, /story/ and /glass/tubes/.
5. Import the site into Bing Webmaster Tools from Search Console, then submit the sitemap and IndexNow.
6. Every day for two weeks: check Search Console for 404s and redirect errors, and fix them within a day.
