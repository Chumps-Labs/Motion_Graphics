"""Build the Phase 1 corpus selection from the discovery agents' candidate lists.

Curation decisions live here, with reasons, so the corpus can be rebuilt and audited:
  KEEP      candidate ids taken as they are (or with overrides)
  OVERRIDE  per-id fixes (trimmed keynote sections, extra URLs, control flags)
  ADD       videos the lead found directly (official channel listings / yt-dlp search, 2026-12-10)

Writes docs/research/_work/selection.json (input to metrics.py and analyze.py batch).
Run: python tools/research/build_selection.py
"""

import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
CAND = REPO / "docs" / "research" / "_work" / "candidates"
OUT = REPO / "docs" / "research" / "_work" / "selection.json"
YT = "https://www.youtube.com/watch?v="

KEEP = [
    # ai-launches
    "openai-gpt-4o-2024", "openai-sora-reveal-2024", "openai-sora-2-launch-2025", "openai-gpt-5-launch-2025",
    "figure-01-openai-speech-2024", "anthropic-claude-code-launch-2025", "anthropic-keep-thinking-brand-2025",
    "google-gemini-era-io-2024", "google-project-astra-io-2024", "google-veo-3-reveal-2025",
    "google-notebooklm-video-overviews-2025", "cognition-devin-launch-2024", "runway-gen-4-reveal-2025",
    "pika-1-0-idea-to-video-2023", "1x-neo-home-robot-order-2025", "perplexity-comet-launch-2025",
    "cluely-cheat-on-everything-2025", "elevenlabs-eleven-v4-2026", "suno-v5-launch-2025",
    "omi-pendant-launch-2025",
    # hardware-dtc
    "apple-wwdc-2023-vision-pro", "apple-event-2020-m1-macs-one-more-thing", "tesla-cybertruck-unveil-2019",
    "tesla-cybercab-the-future-is-autonomous-2024", "tesla-optimus-gen-2-2023", "nothing-phone-1-2022",
    "teenage-engineering-op-1-field-2022", "rabbit-r1-introducing-2024", "playdate-say-hello-2021",
    "friend-pendant-reveal-2024", "meta-ray-ban-collection-2023", "framework-laptop-13-pro-2026",
    "dji-osmo-pocket-3-2023",
    # saas-devtools
    "linear-linear-agent-2026", "the-browser-company-arc-1-0-2023", "the-browser-company-arc-max-2023",
    "the-browser-company-dia-2025", "notion-notion-ai-2023", "notion-notion-3-0-agents-2025",
    "replit-replit-agent-3-2025", "replit-replit-agent-4-2026", "lovable-lovable-2-0-2025",
    "lovable-growth-tools-2026", "framer-framer-3-0-2026", "figma-config-2024-keynote", "granola-recipes-2025",
    "raycast-raycast-focus-2025", "attio-ask-attio-2026", "stripe-sessions-2025-product-keynote",
    "github-copilot-coding-agent-2025", "warp-warp-2-0-2025", "vercel-v0-generative-ui-2023",
    # longtail-ph-yc
    "screen-studio-4-0-2026", "screen-studio-3-0-2025", "langfuse-1-0-producthunt-2023",
    "resend-launch-week-6-wrap-2026", "resend-6-new-features-2024", "cardboard-yc-w26-launch-2026",
    "wispr-flow-iphone-2025",
    # controls
    "typeface-introducing-anything-imagined-2023",
]

OVERRIDE = {
    # Keynote chapters are 10-45 min; analyse only the reveal block. Keynote views belong to the
    # whole event, so these are craft references, not hype data points.
    "apple-wwdc-2023-vision-pro": {"section": "4848-5100", "hype_measurable": False},
    "apple-event-2020-m1-macs-one-more-thing": {"section": "279-560", "hype_measurable": False},
    "tesla-cybertruck-unveil-2019": {"section": "303-600", "hype_measurable": False},
    "figma-config-2024-keynote": {"section": "0-240", "hype_measurable": False},
    "stripe-sessions-2025-product-keynote": {"section": "0-177", "hype_measurable": False},
    "rabbit-r1-introducing-2024": {"hype_measurable": False},
    # X is where these launched; add the official posts (from the social bucket's fxtwitter checks).
    "cluely-cheat-on-everything-2025": {"add_urls": [{"platform": "x", "url": "https://x.com/im_roy_lee/status/1914061483149001132"}]},
    "the-browser-company-dia-2025": {"add_urls": [{"platform": "x", "url": "https://x.com/joshm/status/1922639507033149597"}]},
    # Survivorship controls (a first cut; metrics add within-brand low performers later).
    "typeface-introducing-anything-imagined-2023": {"control": True, "control_kind": "cross-brand"},
    "resend-6-new-features-2024": {"control": True, "control_kind": "within-brand"},
    "cardboard-yc-w26-launch-2026": {"control": True, "control_kind": "cross-brand"},
    "screen-studio-3-0-2025": {"control": True, "control_kind": "within-brand"},
    "omi-pendant-launch-2025": {"control": True, "control_kind": "cross-brand"},
}


def add(id_, title, company, category, fmt, date, url, why, **kw):
    item = {"id": id_, "title": title, "company": company, "category": category, "format": fmt,
            "release_date": date, "urls": [{"platform": "youtube" if "youtu" in url else "x", "url": url,
                                            "primary": True}],
            "why_notable": why, "bucket": "lead-added", "confidence": "high"}
    item.update(kw)
    return item


ADD = [
    # Apple keeps only ~120 recent uploads; these are its standalone launch films on the official channel.
    add("apple-iphone-18-pro-2026", "Introducing the new iPhone 18 Pro", "Apple", "hardware", "launch-film",
        None, YT + "Q3zwkxqh1t0", "Standalone iPhone 18 Pro launch film (178 s); 20x the channel median"),
    add("apple-iphone-duo-2026", "Introducing the new iPhone Duo", "Apple", "hardware", "launch-film",
        None, YT + "FUfGcZ092b0", "Standalone launch film for a new iPhone form factor (187 s)"),
    add("apple-hello-macbook-neo-2026", "Hello, MacBook Neo", "Apple", "hardware", "launch-film",
        None, YT + "u3SIKAmPXY4", "New Mac line launch film (230 s); 30x the channel median"),
    add("apple-ios-26-liquid-glass-2025", "iOS 26: Introducing Liquid Glass", "Apple", "consumer-app",
        "feature-announcement", None, YT + "jGztGfRujSE", "Software UI launch film: a new design language in motion"),
    add("apple-airpods-pro-3-2025", "AirPods Pro 3", "Apple", "hardware", "launch-film", None,
        YT + "EMmKs8vMKhU", "48 s product film; 2.8x the channel median"),
    add("apple-iphone-17-pro-2025", "iPhone 17 Pro: The most powerful iPhone ever", "Apple", "hardware",
        "launch-film", None, YT + "TNhX1uR2vO8", "60 s product film at 0.67x the channel median",
        control=True, control_kind="within-brand"),
    add("apple-airpods-max-2-2026", "AirPods Max 2: The ultimate over-ear listening experience", "Apple",
        "hardware", "launch-film", None, YT + "RrfJVP-6Quw", "39 s product film at 0.63x the channel median",
        control=True, control_kind="within-brand"),
    # DTC hardware: the discovery buckets found none.
    add("oura-ring-4-2024", "Introducing Oura Ring 4", "Oura", "dtc", "launch-film", None, YT + "lCE7dmBojyg",
        "DTC wearable launch film (31 s)"),
    add("dyson-zone-2022", "Dyson launches new Dyson Zone noise-cancelling headphones", "Dyson", "dtc",
        "launch-film", None, YT + "KW0nyPCQbjY", "Big-budget DTC launch that drew ridicule (backlash case)"),
    add("peak-design-travel-tripod-2019", "Travel Tripod by Peak Design", "Peak Design", "dtc", "launch-film",
        None, YT + "P4h2YDgACqE", "Kickstarter campaign film for one of the largest-funded camera products"),
    add("nothing-phone-3-2025", "Phone (3): Come to Play", "Nothing", "hardware", "teaser", None,
        YT + "MHGQRnvE9GQ", "Within-brand comparison for Nothing Phone (1)", control=True,
        control_kind="within-brand"),
    # Consumer apps and within-brand comparisons for Linear and Arc.
    add("superlist-1-0", "Superlist 1.0 - the new home to all your lists", "Superlist", "consumer-app",
        "launch-film", None, YT + "37qvcjmE51w", "Polished consumer-app launch film with modest reach",
        control=True, control_kind="cross-brand"),
    add("linear-releases-2025", "Introducing Linear Releases", "Linear", "saas", "feature-announcement", None,
        YT + "6dIwFoQ0eVg", "One-take 3D UI film; within-brand comparison for Linear"),
    add("linear-intro-to-linear", "Intro to Linear", "Linear", "saas", "launch-film", None, YT + "9Q5BoiIFBiY",
        "Linear's most-viewed product video"),
    add("the-browser-company-arc-act-ii-2024", "Arc Act II launch video", "The Browser Company",
        "consumer-app", "social-post", "2024-02-01", "https://x.com/joshm/status/1753129075487478157",
        "X-native launch video; 1.9M views on X per fxtwitter (2026-12-10)"),
    # Spec films: same craft, no launch or audience. Craft-only references, excluded from hype stats.
    add("spec-linear-launch-film-bhaskar", "Linear - Product Launch Film (spec)", "Bhaskar Visuals (spec)",
        "saas", "launch-film", None, YT + "lKwyrKUEPS4", "Freelancer spec film for Linear; not an official launch",
        control=True, control_kind="spec", hype_measurable=False),
    add("spec-linear-concept-kroma", "Linear App - SaaS Product Video Concept (spec)", "Kroma Studio (spec)",
        "saas", "launch-film", None, YT + "KpOIJ5rGmmY", "Studio spec film for Linear; not an official launch",
        control=True, control_kind="spec", hype_measurable=False),
]


def main():
    cands = {}
    for f in sorted(CAND.glob("*.json")):
        for c in json.loads(f.read_text(encoding="utf-8")).get("candidates", []):
            c["bucket"] = f.stem
            cands[c["id"]] = c
    videos, missing = [], []
    for cid in KEEP:
        if cid not in cands:
            missing.append(cid)
            continue
        c = dict(cands[cid])
        o = OVERRIDE.get(cid, {})
        c["urls"] = [u for u in c.get("urls", []) if u.get("platform") in ("youtube", "x", "vimeo")]
        c["urls"] += o.get("add_urls", [])
        for k in ("section", "control", "control_kind", "hype_measurable"):
            if k in o:
                c[k] = o[k]
        c.setdefault("control", bool(c.get("control_candidate")) and cid in OVERRIDE)
        videos.append(c)
    videos += ADD
    for v in videos:
        v.setdefault("hype_measurable", True)
        v.setdefault("control", False)
        if v.get("urls"):
            v["urls"][0]["primary"] = True
    ids = [v["id"] for v in videos]
    assert len(ids) == len(set(ids)), "duplicate ids"
    OUT.write_text(json.dumps({"version": 1, "built": "2026-12-10", "count": len(videos), "videos": videos},
                              indent=1, ensure_ascii=False), encoding="utf-8")
    by = {}
    for v in videos:
        by[v["category"]] = by.get(v["category"], 0) + 1
    print(f"{len(videos)} videos -> {OUT}")
    print("by category:", by)
    print("controls:", sum(v["control"] for v in videos), "| hype-measurable:", sum(v["hype_measurable"] for v in videos))
    if missing:
        print("MISSING candidate ids:", missing)


if __name__ == "__main__":
    main()
