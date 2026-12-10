# Buyers, channels, willingness to pay, market size, agent demand

Researcher notes for the wedge / first-100-customers / pricing decision. All pages read 2026-12-10 unless marked otherwise.

## How to read this file

Evidence tags used on every claim:

- **[HARD]** survey, platform report or measured dataset, with a named source. Vendor-run surveys are still tagged HARD but flagged "vendor" where the vendor sells the thing being measured.
- **[LIST]** a price or plan read directly off a vendor's own pricing page (a fact about what is charged, not about demand).
- **[ANECDOTE]** a thread, blog post, single founder account or marketing claim.
- **[ESTIMATE]** my own arithmetic from the cited numbers; labelled each time.
- **not found** means I searched and found nothing credible. Nothing here is invented.
- "Opened" means I read the page itself. "Search summary" means I only saw it via a search result and did not open the page; treat those as lower confidence.

The earlier notes in `C:\Users\Parth\Desktop\vid_editor_claude\docs\business\` (read-only) contain only placeholder prices (for example "$1,500 USD / month — CONFIRM" in `offer\offer-page.md`) and no market evidence. I did not reuse any of it.

---

## 0. Executive summary

1. **Demand for video is near-universal, but the buyer is mostly DIY and cost-sensitive.** Wyzowl 2026: 91% of businesses use video, 59% make it fully in-house, 10% use only an external vendor, and "too expensive" is tied for the top barrier among non-users (24%). [HARD, vendor] Source: https://wyzowl.com/video-marketing-statistics/
2. **The agent-driven DIY path is already real and cheap.** Remotion's Claude Code skills reached a reported 150K installs in about 8 weeks (March 2026, secondary source) and Remotion's own X demo reportedly passed 6M views. [ANECDOTE/secondary] This is both validation of agent-driven demand and the main substitute the product will compete against.
3. **Price anchors are very wide.** Agency/freelance launch videos run from about $190 to $15,000; one Indie Hackers poster cited $5,000 for a 60-second demo. AI video tools sell at $19 to $149 per month, with credit-based plans dominant. A subscription with an agent interface sits naturally between the $29 to $149 tools and the $1,499/month productized studios.
4. **The proof that a launch video itself lifts outcomes is weak.** No controlled data for Product Hunt, a large Unbounce dataset found no landing-page lift, Apple's own example showed a preview video losing, and the vendor figures for App Store lift (20 to 40%) are unsourced. The pitch should be speed, cost and variant testing rather than "videos convert".
5. **Volume of launches is huge and growing.** App Store new apps about 557K (2025, Appfigures) to about 600K (Sensor Tower), with about 560K in H1 2026 alone (Sensor Tower via 9to5Mac). Product Hunt total submissions are in the tens of thousands per year, but counts conflict across sources (section 4).

---

## 1. Buyer personas

Evidence quality warning: I found **no survey that segments video buyers by these exact personas**. The persona cards below combine (a) segment-agnostic hard data (Wyzowl, Wistia), (b) price lists, (c) job postings and community threads (anecdotal). Where a field is not supported I say so.

### 1.1 Cross-persona hard data

| Finding | Number | Tag | Source (opened) |
|---|---|---|---|
| Businesses using video for marketing | 91% | HARD (vendor: Wyzowl sells video) | https://wyzowl.com/video-marketing-statistics/ (read 2026-12-10). n=266, late 2025, marketers plus consumers |
| Video marketers who used AI to make or edit video | 63% (51% a year earlier) | HARD (vendor) | same |
| How videos are made | 59% in house, 32% mix, 10% external vendor only | HARD (vendor) | same |
| Marketers planning same or more spend in 2026 | 92% (49% more, 43% same, 8% less) | HARD (vendor) | same |
| Perceived cost change | 38% more expensive, 32% same, 30% cheaper | HARD (vendor) | same |
| Non-users' biggest barriers | "not needed" 24%, "too expensive" 24%, "lack of time" 19% | HARD (vendor) | same |
| Types made: social 69%, explainer 68%, product demo 39%, app demo 17% | as listed | HARD (vendor) | same |
| Best length | 51% say 30 to 60 s, 20% up to 30 s | HARD (vendor) | same |
| Companies planning to raise video spend in 2026 | 40% (57% in 2023); about half flat | HARD (Wistia survey of 900+ professionals, via HubSpot write-up) | https://blog.hubspot.com/marketing/state-of-video-marketing-new-data (read 2026-12-10) |
| Teams using AI in the video workflow | more than a third, and almost a quarter more plan to | HARD (Wistia) | same |
| Outsourcing | about a quarter also outsource to freelancers or agencies; outsourcing rose 7% year on year | HARD (Wistia) | same |
| Who shares video on LinkedIn | 8 in 10 teams (up over 30% since 2024) | HARD (Wistia) | same |

Caveat: Wyzowl's n=266 is small, and Wyzowl is itself a video vendor (it sells explainers and video subscriptions). Wyzowl shows a 2026 ROI drop (82% versus 93% in 2025), so the series is noisy.

### 1.2 Persona cards

#### A. Pre-seed to Series A founders (and solo makers / indie hackers, merged because the behaviour is the same)

- **Job to be done:** a 30 to 90 second launch asset for Product Hunt, X and LinkedIn that makes a product look real and credible, produced in hours, at near-zero cost.
- **Budget:** not found as a survey figure. Revealed by behaviour: one Indie Hackers poster contrasts agency prices of $5,000 per 60-second demo with making their own for $0 [ANECDOTE, search summary, not opened]; another successful PH launch cost one Canva subscription [ANECDOTE, search summary]. A Product Hunt maker who spent a five-figure budget over four weeks on prior launches then built a video tool to cut cost [ANECDOTE; the post is also a product pitch]. Source: https://www.producthunt.com/p/kinetiq/how-much-time-and-money-did-your-launch-video-really-take (opened). Cheap gigs exist too: a founder paid $49 to a stranger who DMed on Reddit [ANECDOTE] https://gainframe.app/blog/paid-49-for-promo-video/ (search summary).
- **Current workaround:** screen recording (Loom, Screen Studio at $29/month or $9/month annual [LIST] https://screen.studio/ opened), Canva, agency or Fiverr, and now coding agents plus Remotion. Remotion's own gallery contains a ~37 s launch video for an open-source agent product prompted via Claude Code, listed as made with Opus 4.6 [ANECDOTE] https://www.remotion.dev/prompts/launch-video-on-x (opened).
- **How they decide:** speed and cost first; Product Hunt commenters say the video's job is to show the product is real and let people see the UI without signing up. Several said it does not change their upvote but can change sign-up or purchase. Another warns they skip launches that only show animation with no product. [ANECDOTE] https://www.producthunt.com/p/general/what-type-of-video-actually-works-on-a-product-hunt-launch (opened; replies roughly 3 to 9 months old, no absolute dates shown).
- **Where they hang out:** Product Hunt, X, Indie Hackers, Reddit (r/SaaS, r/startups), Hacker News, YC launch posts. Note: I did not open any r/SaaS or r/startups thread successfully; the Reddit evidence here is second-hand (only the $49 blog).
- **Volume:** YC takes about 190 to 200 companies per batch (W26 and P26; sources disagree, section 4). Product Hunt and App Store volumes are far larger.
- **Assessment:** largest, most reachable top of funnel and the most agent-native; lowest willingness to pay per seat; high churn risk after launch (a launch video is episodic) [my inference].

#### B. Product marketers at growth-stage SaaS

- **Job to be done:** feature-launch and changelog videos, launch-week assets, landing-page hero loops, release announcements, sales enablement clips.
- **Budget:** companies broadly: almost 40% spent under $5,000 on production in 2025 and just over 30% spent more than $5,000; 41% spent under $20,000 on promotion (Wistia, via HubSpot) [HARD]. Per-video spend: not found. Wyzowl does not publish a per-video cost in the 2026 report (I read the full financials section).
- **Current workaround:** in-house design, Arcade (video and demo tool, $29 to $469 per month by credit tier [LIST] https://www.arcade.software/pricing opened), Synthesia/HeyGen for avatar video, freelancers, agencies. Job postings (search summary, not opened individually, sample not a survey) show PMMs are expected to produce or manage product videos: one posting asks the PMM to build explainer videos; another asks them to manage freelancers on videos and interactive demos; some name Arcade. A dedicated Motion & Video Designer role exists separately for animated demos and launch videos. Examples surfaced via search: https://ixdf.org/jobs/senior-product-marketing-manager-remote-dara1v , https://www.iimjobs.com/j/product-marketing-manager-saas-1644916 , https://www.mediabistro.com/jobs/3541397867-motion-video-designer [ANECDOTE: job postings are a sample, not a market survey].
- **How they decide:** brand consistency, speed per launch cycle, approval workflow, team seats. HeyGen and Arcade both price team seats ($20 per extra seat on HeyGen Business [LIST]).
- **Where they hang out:** LinkedIn (80% of Wistia-surveyed teams share video there), PMA / Product Marketing Alliance, G2 reviews. Not verified beyond Wistia's channel data.
- **Evidence gap:** no survey of PMM video tool spend; the stated purchase-price anchor comes from tool price lists only.
- **Assessment:** highest willingness to pay and team pricing, but needs brand kit and review features; slower sales cycle [my inference].

#### C. Growth and social marketers

- **Job to be done:** high-volume short vertical clips for X, LinkedIn, TikTok, Reels, in variants.
- **Budget:** not found.
- **Current workaround:** Canva, CapCut, templated tools. Creatomate-style bulk templating: Essential $45/month for 2,000 credits (about 289 30-second vertical videos) up to $274/month (Beyond) [LIST] https://creatomate.com/pricing (opened).
- **Decision basis:** cost per variant and speed. In the Product Hunt thread above, the Kinetiq founder says variant testing was skipped because a second version cost almost as much as the first [ANECDOTE and product pitch].
- **Hang-outs:** LinkedIn and Instagram (Wistia: LinkedIn, YouTube, Instagram, Facebook, TikTok order of paid promotion).
- **Assessment:** real demand for volume, but crowded with cheap tools; the agent/API angle is a differentiator only if automation is the pitch.

#### D. Mobile app developers

- **Job to be done:** App Store preview videos, store creatives, launch clips, TikTok/Reels promos.
- **Budget:** not found.
- **Market size:** see section 4. Wyzowl consumer data: 80% of consumers say they bought or downloaded an app after a demo video (2026; 81% in 2025) [HARD, vendor, consumer self-report]. Only 17% of video marketers say they make app demo videos [HARD, vendor].
- **Proof of lift:** conflicting (section 2.3). Apple's own page shows an example where the preview-video treatment lost.
- **Where they hang out:** indie dev communities, r/iOSProgramming, X, ASO tools. Not verified here.
- **Assessment:** huge unit count but low willingness to pay; lift evidence is mixed, so sell "test variants fast" rather than "more installs".

#### E. Agencies (white-label)

- **Job to be done:** produce many client videos cheaply and resell.
- **Budget / pricing revealed by competitors (all vendor claims, search summaries only):** Video on Subscription lists a single video at $497 or a monthly plan from $1,499 [https://videoexplainers.com/explainer-video-cost]; Broadcast2World starts at $2,400 per 60 seconds [https://www.b2w.tv/services/white-label-animation-for-agencies]; Breadnbeyond quotes $1,000 to $3,000 per video [https://breadnbeyond.com/partnership-white-label-service/]. Wideo markets a white-label platform with an illustrative $2 to $5 per video platform cost versus $100 agency price per video [https://wideo.co/blog/video-platform-for-agencies/]; that figure is the vendor's own illustration.
- **Not found:** agency churn, margins, or an independent benchmark of white-label plan sales.
- **Assessment:** attractive for multiplier pricing (multiple client workspaces), unproven; need real agency interviews.

#### F. DevRel teams

- **Evidence found: essentially none.** I could not find a survey of DevRel video spend or tooling. The State of DevRel report (11th edition, 2024 data) and Evans Data programs survey appeared only as landing pages without video or budget figures. **not found.**
- Indirect signal: devtool companies run launch weeks (section 4) and the "Mega Launch Week" pooled 22 developer tools on Product Hunt in 2024 [ANECDOTE/community, search summary].
- **Assessment:** plausible secondary persona; do not rely on it for the first 100 customers without interviews.

---

## 2. Channels and formats that convert

### 2.1 Product Hunt

- **Does a video help ranking? No hard evidence found.** The one quantitative study I found, Popsters (2018), reported projects with videos got more upvotes and ranked better, but it is eight years old and does not isolate video's effect [HARD but outdated; search summary, not opened]. https://thenextweb.com/insider/2018/01/19/much-needed-research-shows-effectively-launch-product-product-hunt/
- A claim that about 53% of Product of the Day winners since 2021 included a video appears in a Fliki blog attributed to PH; it is secondhand and descriptive, not a comparison [ANECDOTE; search summary]. https://fliki.ai/blog/how-to-create-a-product-hunt-launch-video
- A HackMD analysis of 2,696 YC launches said video did not help and writing did; that is YC's launch platform, not Product Hunt [ANECDOTE; search summary].
- Maker commentary (opened): the video mainly proves the product is real; several said it does not change their vote. Video is an optional field. https://www.producthunt.com/p/general/what-type-of-video-actually-works-on-a-product-hunt-launch
- Ranking mechanics advice (upvote velocity in the first hours, comments) comes from unofficial DEV Community posts that disagree with each other [ANECDOTE]. No official Product Hunt statement on video and rank was found.
- **Implication:** position as a credibility and conversion asset for the listing, never as a ranking hack.

### 2.2 X and LinkedIn native video

- **LinkedIn reach:** one marketer's 90-day self-analysis (Adweek, covered by Search Engine Journal on 2024-11-07): her weakest videos got about 3x the impressions of her best text posts; best video 774,000 impressions. No sample size or control. [ANECDOTE] https://www.searchenginejournal.com/linkedin-video-posts-generate-3x-more-reach-study-finds/532073/ (opened)
- **LinkedIn engagement rate:** Socialinsider's 2025 benchmarks (2024 data) put multi-image 6.60%, documents 6.10%, video 5.60%; the 2026 edition (2025 data) puts documents first at 7.00%. [HARD, vendor] https://www.socialinsider.io/data-geeks/linkedin_benchmarks_2026.pdf (search summary, not opened). Metricool 2025: carousels lead engagement; video is growing [HARD, vendor; search summary].
- **Wistia:** LinkedIn is the primary video channel for 8 in 10 teams and ranks first for paid video promotion; 76% adjust aspect ratio per platform [HARD, vendor] (HubSpot/Wistia link above).
- **Wyzowl 2026:** LinkedIn used by 70% of video marketers, 50% rate it effective; YouTube 82% / 69%; Instagram 69% / 56%; TikTok 40% / 29%; X 29% / 16%. [HARD, vendor] **X is the weakest-rated major channel among marketers.** (Wyzowl link above)
- **X video engagement:** studies conflict. Ordinal (87,528 posts, Jan 2024 to May 2026) puts video at about 0.53% versus threads 1.89% and images 0.99%; Adilo (3,200+ posts, 2025) puts video 1.34% average with text beating video; AutoTweet claims 1.5 to 1.7x versus baseline text without method. Definitions differ. [HARD/vendor, conflicting; search summary, not opened] https://www.tryordinal.com/blog/twitter-x-engagement-data-study
- **Implication:** video is a reach tool on LinkedIn, not an engagement-rate winner; X evidence is contradictory, yet founders still use X for launch videos (Remotion's launch demo on X, section 5).

### 2.3 Landing-page hero video

- **Unbounce (opened):** about 35,000 customer pages per time frame, three frames, late 2020 to early 2021, published 2021-08-26. Finding: video had minimal or negative impact across goals, devices, channels and most industries; background video did slightly better on form-fill pages. The article gives no numeric deltas in text. [HARD] https://unbounce.com/landing-page-optimization/video-on-landing-pages
- **Vidyard case (2011-era, single test):** 6.5% to 11% conversion (69% lift), 100% with a lightbox. [ANECDOTE/vendor case study; search summary] https://www.casestudies.com/company/unbounce/case-study/using-video-to-lift-landing-page-conversion-rate-by-100
- The widely repeated "80 to 86%" lift traces to a single EyeView claim [ANECDOTE; search summary].
- **Not found:** a 2025 or 2026 Wyzowl/Vidyard/HubSpot hero-video conversion study with sample size. Wyzowl publishes "convinced to buy by a video" (85% of consumers) which is self-reported attitude, not conversion data.
- **Implication:** do not claim hero loops lift conversion; sell them as brand/clarity assets with an A/B test built in.

### 2.4 App Store preview video

- **Apple's own page (opened):** Product Page Optimization tests up to 3 treatments, up to 90 days; the featured Simply Piano example had a first-asset app preview hypothesis, and the original without the video won over 12 days. Apple makes no general lift claim. [HARD] https://developer.apple.com/app-store/product-page-optimization/
- **Vendor numbers:** StoreMaven 2014-era case study put video at 20 to 35% install lift; SplitMetrics blog cites "up to 20%" and elsewhere "20 to 40%" without showing data; Phiture is reported at 25% average lift. A critical review notes the unsourced nature. [ANECDOTE/vendor, conflicting; search summary only]
- **Implication:** no trustworthy public lift number. The honest message: "test it with Apple's PPO; our tool makes variants cheap."

### 2.5 Changelog and feature-announcement video

- **No independent study linking video changelogs to adoption or retention was found.** Vendor claims (for example "two-thirds of users never read release notes" from Ngram) cite no sample. [ANECDOTE/vendor; search summary] https://www.ngram.com/use-cases/changelog-video
- Existing vendors sell this use case directly: Ngram, Clueso, Trainn, Arcade. That is demand evidence of a kind (supply exists) but not conversion evidence.

### 2.6 TikTok and Reels for consumer apps

- **Liftoff 2025 Mobile Ad Creative Index:** data from 2023-01-01 to 2025-06-01 (over 4.7 trillion impressions, 1.1 billion installs); trade press reports UGC-style video ads raised impression-to-install conversion by an average 152% over the past year. [HARD, vendor; search summary] https://www.newswire.ca/news-releases/liftoff-s-2025-mobile-ad-creative-index-reveals-ugc-is-a-key-differentiator-for-top-apps-837345804.html
- AppsFlyer's 2025 creative report covers 1.1 million video creative variations across 1,300 apps and $2.4B ad spend; install findings not read. [HARD, vendor; search summary]
- **Caution:** this evidence favours UGC-style content, not polished motion graphics. It is relevant to a motion-graphics tool only if the tool can imitate that format. No TikTok-specific install attribution was found.

---

## 3. Willingness to pay

### 3.1 Survey data

- Wyzowl 2026: 46% of video marketers put a third or less of marketing budget into video; 20% put 0 to 10%; 17% do not know. **No per-video spend figure published in the 2026 report.** [HARD, vendor] https://wyzowl.com/video-marketing-statistics/
- Wistia 2026 (via HubSpot): production spend in 2025: almost 40% under $5,000, just over 30% over $5,000; promotion: 41% under $20,000, 28% over $20,000. [HARD, vendor] https://blog.hubspot.com/marketing/state-of-video-marketing-new-data
- Per-video price in an independent survey: **not found**.

### 3.2 Human-made video price anchors (anecdotal / vendor listings)

| Anchor | Price | Tag | Source |
|---|---|---|---|
| Freelancer.com SaaS promo listings | $190 to $500 (1-day projects) | listings, search summary | https://www.freelancer.de/projects/motion-design/high-end-saas-promotional-video |
| Fiverr SaaS promo | from $600 | listing, search summary | https://fiverr.com/timeframe_off/create-a-product-promo-video-for-saas-or-startup |
| Contra | from $850 and from $1,500 | listings, search summary | https://contra.com/s/UlFA6YRg-promo-and-launch-video-for-saa-s-startups |
| Agency (vendor guide) | $6,000 to $15,000 for a "good SaaS agency" | vendor claim, search summary | https://autoae.online/blog/how-much-does-a-product-launch-video-cost |
| Indie Hackers poster | $5,000 per 60 s demo from agencies | anecdote | search summary |
| PH maker | five-figure, 4 weeks | anecdote | https://www.producthunt.com/p/kinetiq/how-much-time-and-money-did-your-launch-video-really-take |
| Productized studios | $497 single, $1,499+ per month | vendor listing | https://videoexplainers.com/explainer-video-cost |

### 3.3 Software price points (read from pricing pages, all [LIST])

| Tool | Entry to mid price | Model | Source (opened) |
|---|---|---|---|
| HeyGen | Free; Creator $29 ($24 annual, 600 credits); Pro $49 (1,000 credits); Business $149 (1,500 credits, $20 per extra seat); Enterprise custom | credits plus seats | https://www.heygen.com/pricing |
| Synthesia | Basic $0; Starter $19 per month ($14 annual); Pro $89 ($59 annual); Team and Enterprise not captured | credits/minutes plus editors | https://www.synthesia.io/pricing |
| Creatomate | Essential $45 (2,000 credits); Growth $108 (10,000 to 40,000); Beyond $274 (50,000 to 200,000); API on every plan | credits; API-first | https://creatomate.com/pricing |
| Arcade (video/AI, includes Claude Opus/Sonnet/Haiku model tiers) | Lite $29 (450 credits); Pro $59 for 1,000 credits up to $469 for 10,000; a 30 s AI video is about 90 credits at the top model | credits with model tiers; seats up to 10 on Pro | https://www.arcade.software/pricing |
| Screen Studio | $29 per month or $9 per month billed yearly; one-time licences closed to new buyers | subscription | https://screen.studio/ |
| Remotion (engine) | Free for individuals and companies of up to 3 people; Creators $25 per seat per month; Automators $0.01 per render with $100 monthly minimum; Enterprise from $500 per month | per-seat or per-render | https://www.remotion.dev/docs/license/pricing.md |

Observations:
- **Credits dominate.** HeyGen, Synthesia, Creatomate and Arcade all use monthly credit pools; Arcade exposes model-tier cost multipliers. Seat add-ons exist at the Business tier (HeyGen $20 per seat). API access is bundled on every Creatomate plan. [ESTIMATE of norm from these four]
- **Revenue evidence that SMBs and enterprises pay for AI video:** HeyGen says it passed $200M ARR on 2026-06-25 (company announcement); Synthesia's CFO said $150M ARR by Jan 2026 and the company expects about $200M by end of 2026; valuation $4B at the January 2026 round. [vendor claims; search summary] https://www.heygen.com/blog/heygen-surpasses-200m-arr , https://sacra.com/research/synthesia/ . These are avatar/talking-head businesses, not launch motion graphics; they show that the "credits for AI video" model works but not that launch video does.
- Median lowest listed subscription across 60 AI video apps was $14.99 per month in one third-party study [search summary, unverified methodology].
- AI-clip retries: a guide suggests budgeting an extra 30% for failed attempts [ANECDOTE; search summary]; relevant for unit economics of any generative step.
- **Cost-of-goods flag for the product:** if the product renders with Remotion and has more than 3 people, the Remotion licence is $0.01 per render with a $100 monthly minimum (or $25 per seat). Remotion 5.0 licence changes exist but I could not retrieve their terms (the pricing page did not mention them). Verify with the team's own licensing notes before fixing credit prices.

### 3.4 What people say they would pay

- No poll or thread with a "what would you pay for a launch video" consensus was found. The nearest signals: the $49 Reddit gig (blog), marketplace listings above, and the PH five-figure story. [ANECDOTE]
- [ESTIMATE, my inference] Indie/founder buyers anchor on $0 to $50 per month; PMM teams on $50 to $150 per month per seat or workspace with credits; agencies on per-client packages.

---

## 4. Market-size signals

| Signal | Number | Tag / caveat | Source |
|---|---|---|---|
| Product Hunt, launches per year (third-party tracker "Data by Product Hunt") | 2023: 41,433; 2024: 42,892; 2025: 81,656 (5,194 featured); 2026 YTD: 215,096 (7,838 featured) | Third-party; a second read of the same site (search summary) gave 82,669 for 2025 and 43,027 for 2024, so the figures drift. The 2026 figure is likely inflated by unfeatured AI-generated submissions and the page does not say how a launch is counted. | https://hunted.space/product-hunt-pulse (opened) |
| Product Hunt official Q2 report | Q2 2026: 2,345 launches versus 1,508 in Q2 2025; AI 1,111 (about 47%, +46% YoY); Dev Tools 633 (+136%) | HARD (PH). Does not say whether featured only. Matches the scale of the "featured" column above, so probably curated launches. | https://www.producthunt.com/p/general/product-hunt-s-state-of-tech-discovery-q2-2026 (opened) |
| PH average upvotes | 190 all launches; 252 AI | HARD (PH, means not medians) | same |
| PH first-time makers | 61%+ of AI builders | HARD (PH) | same |
| App Store new apps 2025 | about 557K (+24%; 2024: 448K) | HARD (Appfigures, estimated) | https://appfigures.com/resources/insights/20251205/2-the-app-store-just-logged-its-biggest-release-year-in-nearly-a-decade (opened) |
| App Store new apps (Sensor Tower via NYT, reported 2026-07-20) | about 600K in 2025 (+30%); about 560K in H1 2026, roughly double pace | HARD (Sensor Tower, reported secondhand) | https://9to5mac.com/2026/07/20/report-app-store-added-nearly-as-many-new-apps-in-h1-2026-as-in-all-of-2025 (opened) |
| App Store monthly average | about 46K per month for 2025 at 557K [ESTIMATE: 557,000 / 12]; about 93K per month for H1 2026 at 560K [ESTIMATE: 560,000 / 6] | ESTIMATE | derived |
| YC batch size | W26 about 190 to 199; P26 about 193 to 196; one source says 80 (outlier) | sources disagree; search summary | https://techcrunch.com/2026/03/26/16-of-the-most-interesting-startups-from-yc-w26-demo-day/ , https://crustdata.com/tools/yc-companies/batch/w26 |
| Launch weeks | no count exists. A community list (about 29 launch weeks as of late 2023) is a partial record; Supabase popularised the format; 22 dev tools ran a joint week on PH in 2024 | ANECDOTE; search summary | https://github.com/fmerian/launch-weeks |
| Launch-video relevance | Wyzowl: 39% of video marketers make product demos, 17% app demos, 69% social | HARD (vendor) | Wyzowl link |

Net: **the top of the funnel (people launching something) is very large: tens of thousands of PH submissions and about half a million new App Store apps per year**; the paying fraction is unknown. A "number of SaaS/AI startup launches per year" figure independent of PH was **not found**.

---

## 5. Agent-driven demand

- **Remotion (engine vendor) shipped Agent Skills for Claude Code in early January 2026.** Reported: the official X demo (2026-01-20) passed 6M views within days; the skills package topped Vercel's skills.sh with 25,000+ installs in days; user anecdotes of a video in 30 to 60 minutes. Article published 2026-01-22, updated 2026-06-10; claims are secondhand from cited posts. [ANECDOTE/secondary] https://www.startuphub.ai/ai-news/general/2026/remotion-ai-video-makes-production-code-from-plain-prompts (opened)
- **Later install figure:** about 150K installs in 8 weeks as of roughly March 2026 on skills.sh [search summary; one unverifiable claim of about 528K elsewhere]. Main Remotion repo about 25,300 GitHub stars (March 2026 industry report) and npm weekly downloads about 1.1M to 1.28M in mid-2026 (Socket; Snyk's older 12-month average was 47,350) [search summary, window mismatch]. https://socket.dev/npm/package/remotion
- **Remotion also runs an MCP server** (skills access, Stripe checkout for a licence, project members) and a prompt gallery with launch-video prompts "by" Claude Code and Opus 4.5/4.6. https://www.remotion.dev/docs/agents/mcp and https://www.remotion.dev/prompts/launch-video-on-x (latter opened) [ANECDOTE: product docs]. This implies Remotion itself will compete for the "agent makes my launch video" slot.
- **Other MCP video entrants (search summary):** HeyGen's official MCP server (remote, OAuth) for Claude.ai/Desktop and a ChatGPT plugin, with a skills path for Claude Code (blog last updated 2026-04-22) https://www.heygen.com/docs/mcp/overview ; community Remotion MCPs (mcp-use remotion-mcp-app, chuk-mcp-remotion, terminalgravity video-mcp); a hosted renderer ("Animation Machine") for Claude, ChatGPT and Cursor. Note: local Remotion MCPs need a local project and do not work in claude.ai or ChatGPT web, which leaves a hosted-render gap [vendor claim].
- **Tutorials and playbooks** for Claude Code, Codex and Opus launch videos (Analytics Vidhya 2026-11; Tella; Aident; ClaudeCodeHQ "agentic product demo" aimed at founders, PMs, indie hackers) [ANECDOTE: SEO and tutorial content] https://analyticsvidhya.com/blog/2026/11/product-launch-videos-with-claude-opus-5-5 .
- **Arcade's pricing page lists Claude Opus 5.5, Sonnet 5.5 and Haiku 5.5 as selectable AI tiers**, showing agent-model-driven video editing is already a priced product feature. https://www.arcade.software/pricing (opened) [LIST]
- **MCP ecosystem size:** official registry about 52,042 servers (latest versions, 2026-10-28 analysis) and 53,075 distinct names (2026-11-01 API Tracker snapshot); earlier 9,652 on 2026-05-24; third-party indexers higher. Counts are listings, not active use; one analysis found most servers stop updating. [HARD-ish, third-party; search summary] https://apitracker.io/mcp-statistics/2026-11-01
- **Gaps:** no survey asking marketers whether they want an AI agent to produce videos end to end; no paid-conversion data for any MCP video tool; no Reddit or X threads were successfully opened. The Wyzowl 63% AI-use figure and Wistia "more than a third use AI in the video workflow" are the only hard adoption data and they do not distinguish agent-driven from tool-driven use.

---

## 6. What this suggests for the wedge, first 100 and pricing (inference, not evidence)

1. **Wedge candidate:** founders and indie makers launching on PH / X / App Store who already use coding agents. Evidence: huge launch volume, DIY dominance (59% in-house), the Remotion + Claude Code trend, and no strong evidence that agencies at $5,000 are being bought at scale by this segment.
2. **First-100 channels:** Product Hunt itself (makers read the Q2 report: 61%+ first-time AI makers), X launch threads, Remotion/Claude Code skill community, skills.sh and MCP registries. Not tested.
3. **Pricing shape:** credit pool with model/length multipliers (like Arcade, HeyGen), a seat add-on for teams (HeyGen $20 per seat), API included (Creatomate precedent), and a per-launch or "launch week" pack for episodic buyers. Anchors: $19 to $49 for solo, $100 to $150 for teams or agencies, versus $497 to $1,499 productized studios.
4. **Do not lead with conversion-lift claims.** The data above does not support them.

---

## 7. Gaps and doubts

- No per-video spend survey; Wyzowl 2026 has none.
- No segmented persona survey. DevRel, agency and mobile-developer budgets: not found.
- Product Hunt counts are third-party and inconsistent (81,656 vs 82,669 for 2025; 215,096 for 2026 looks inflated). The official Q2 numbers are about 3% of the "total" scale, so "featured only" is my inference.
- Product Hunt, X and LinkedIn video evidence is anecdotal or conflicting; App Store lift figures are unsourced vendor claims; the one Apple example went against video.
- Many entries marked "search summary" were not opened (Socialinsider, Ordinal, Liftoff, freelancer listings, agency sites, MCP stats). Reverify before quoting externally.
- Wyzowl and Wistia are video-industry surveyors with promotional interests; Wyzowl n=266.
- Reddit and Indie Hackers threads were reached only through search snippets; direct "what would you pay" polls were not found.
- Remotion's 5.0 licence terms were not retrieved; the cost-of-goods section depends on them.
- HeyGen and Synthesia revenue figures are company announcements.
