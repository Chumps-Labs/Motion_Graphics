"""Assemble docs/research/corpus.json from selection + metrics + analysis + sheets, and score hype.

Hype score v1 (only for hype-measurable, non-spec videos):
  views can be bought (ads), likes much less so, so the score leans on earned engagement:
    35%  percentile of log(likes)                       reach that was earned
    40%  percentile of log(engagement outperformance)   likes vs what this channel normally reaches:
                                                        likes / (channel neighbour median views x
                                                        corpus median organic like rate)
    25%  percentile of log(likes per day since publish) velocity
  X-only videos use X likes the same way (no channel baseline: their outperformance term uses
  likes / (author followers today x corpus median X like-per-follower)).
  Tiers: S = top 15%, A = next 25%, B = next 35%, C = bottom 25%.

Run: python tools/research/build_corpus.py   (stdlib only)
"""

import json
import math
import re
import statistics
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
RES = REPO / "docs" / "research"
SEL = RES / "_work" / "selection.json"
MET = RES / "_work" / "metrics"
ANA = RES / "_work" / "analysis"
SHEETS = RES / "sheets"
OUT = RES / "corpus.json"
TODAY = "2026-12-10"


def pctile(values: dict) -> dict:
    """Percentile rank (0-100) of each key's value among all non-None values."""
    items = sorted((v, k) for k, v in values.items() if v is not None)
    n = len(items)
    out = {}
    for i, (v, k) in enumerate(items):
        # average rank for ties
        lo = i
        while lo > 0 and items[lo - 1][0] == v:
            lo -= 1
        hi = i
        while hi < n - 1 and items[hi + 1][0] == v:
            hi += 1
        out[k] = 100.0 * ((lo + hi) / 2) / max(1, n - 1)
    return out


def sheet_info(vid: str) -> dict:
    p = SHEETS / f"{vid}.md"
    if not p.exists():
        return {}
    t = p.read_text(encoding="utf-8")
    m = re.search(r"## 8\. Pattern tags(.*?)(?=\n## )", t, re.S)
    tags, proposed = [], []
    if m:  # tags may or may not be in backticks; only vocabulary tags count, others are proposals
        vocab = set(re.findall(r"`([a-z0-9]+:[a-z0-9-]+)`", (RES / "patterns.md").read_text(encoding="utf-8")))
        for tag in re.findall(r"(?:new:)?([a-z0-9]+:[a-z0-9-]+)", m.group(1)):
            (tags if tag in vocab else proposed).append(tag)
    made = re.search(r"^made_by:\s*\"?(.*?)\"?\s*$", t, re.M)
    out = {"patterns": sorted(set(tags)), "proposed_patterns": sorted(set(proposed)),
           "made_by": made.group(1) if made else None, "sheet": f"docs/research/sheets/{vid}.md"}
    sc = re.search(r"## 10\. Scorecard.*?```json\s*(\{.*?\})\s*```", t, re.S)
    if sc:
        try:
            out["scorecard"] = json.loads(sc.group(1))
        except json.JSONDecodeError as e:
            out["scorecard_error"] = str(e)
    return out


def hype_block(rec: dict) -> str:
    """The §2 table of a sheet, generated from the record so analysts never handle popularity numbers."""
    d = rec.get("derived", {})
    rows = ["| Metric | Value | Platform | Source | Retrieved |", "|---|---|---|---|---|"]
    for m in rec.get("metrics", []):
        if m.get("value") is None:
            continue
        v = f"{m['value']:,}" if isinstance(m["value"], (int, float)) else str(m["value"])
        src = "yt-dlp metadata" if "yt-dlp" in str(m.get("source", "")) else \
              "fxtwitter API" if "fxtwitter" in str(m.get("source", "")) else str(m.get("source", ""))
        rows.append(f"| {m['metric']} | {v} | {m.get('platform', '')} | {src} | {m.get('retrieved', '')} |")
    derived = []
    for key, label in (("outperformance", "views / channel median"),
                       ("engagement_outperformance", "likes vs what the channel's reach would earn"),
                       ("like_rate", "likes / views"), ("hype_score", "hype score (0-100, v1)"),
                       ("hype_tier", "tier"), ("hype_confidence", "confidence")):
        if d.get(key) is not None:
            derived.append(f"{label}: **{d[key]}**")
    if d.get("paid_views_suspected"):
        derived.append(f"paid views suspected ({d['paid_views_suspected']})")
    return "\n".join(rows) + ("\n\nDerived: " + "; ".join(derived) + "." if derived else "")


def fill_hype(rec: dict) -> bool:
    """Write the §2 table into the record's sheet (idempotent: rewrites between the AUTO markers)."""
    p = SHEETS / f"{rec['id']}.md"
    if not p.exists():
        return False
    t = p.read_text(encoding="utf-8")
    if "<!-- HYPE:AUTO -->" not in t:
        return False
    block = f"<!-- HYPE:AUTO -->\n{hype_block(rec)}\n<!-- /HYPE:AUTO -->\n"
    new = re.sub(r"<!-- HYPE:AUTO -->.*?(?=\n## |\Z)", lambda _: block, t, count=1, flags=re.S)
    if new != t:
        p.write_text(new, encoding="utf-8", newline="\n")
    return True


def metric(name, value, platform, source, method="script", note=None):
    m = {"metric": name, "value": value, "platform": platform, "source": source, "retrieved": TODAY,
         "method": method}
    if note:
        m["note"] = note
    return m


def main():
    sel = json.loads(SEL.read_text(encoding="utf-8"))["videos"]
    records, likes, eng_out, velocity = [], {}, {}, {}
    organic_like_rates, x_like_per_follower = [], []
    mets = {v["id"]: json.loads((MET / f"{v['id']}.json").read_text(encoding="utf-8"))
            for v in sel if (MET / f"{v['id']}.json").exists()}
    for m in mets.values():
        d = m.get("derived", {})
        if d.get("like_rate") and "paid_views_suspected" not in d:
            organic_like_rates.append(d["like_rate"])
        x = m.get("x") or {}
        if x.get("likes") and x.get("author_followers_today"):
            x_like_per_follower.append(x["likes"] / x["author_followers_today"])
    med_lr = statistics.median(organic_like_rates) if organic_like_rates else 0.01
    med_xl = statistics.median(x_like_per_follower) if x_like_per_follower else 0.01

    for v in sel:
        vid = v["id"]
        m = mets.get(vid, {})
        y, x, d = m.get("youtube") or {}, m.get("x") or {}, dict(m.get("derived") or {})
        rec = {k: v.get(k) for k in ("id", "title", "company", "product", "category", "format", "release_date",
                                     "section", "control", "control_kind", "hype_measurable", "why_notable")}
        rec["urls"] = v.get("urls", [])
        if not rec.get("release_date") and y.get("upload_date"):
            u = y["upload_date"]
            rec["release_date"] = f"{u[:4]}-{u[4:6]}-{u[6:]}"
        mets_out = []
        if y:
            src = f"yt-dlp metadata of {y.get('url')}"
            for name, key in (("views", "views"), ("likes", "likes"), ("comments", "comments"),
                              ("channel_followers", "channel_followers")):
                if y.get(key) is not None:
                    mets_out.append(metric(name, y[key], "youtube", src))
            b = y.get("baseline") or {}
            if b.get("median_views"):
                mets_out.append(metric("channel_median_views", b["median_views"], "youtube",
                                       f"yt-dlp flat listing of the channel's {b.get('tab')} tab",
                                       note=f"median of {b.get('neighbours')} uploads around this one; "
                                            "YouTube's listing rounds counts"))
        if x:
            src = f"fxtwitter API for {x.get('url')}"
            for name, key in (("views", "views"), ("likes", "likes"), ("reposts", "reposts"),
                              ("comments", "replies"), ("quotes", "quotes"), ("bookmarks", "bookmarks")):
                if x.get(key) is not None:
                    mets_out.append(metric(name, x[key], "x", src))
        for cm in v.get("metrics", []):  # agent-found numbers (Product Hunt, press, pre-orders...)
            if cm.get("metric") in ("views", "likes", "comments"):
                continue  # superseded by the scripted pull
            cm = dict(cm)
            if cm.get("metric") not in ("ph_rank_day", "ph_rank_week", "ph_rank_month", "ph_upvotes",
                                        "ph_comments", "press_mentions", "signups", "waitlist",
                                        "first_24h_views", "first_week_views", "reposts", "quotes", "shares"):
                cm["note"] = f"{cm.get('metric')}: {cm.get('note', '')}".strip(": ")
                cm["metric"] = "other"
            cm.setdefault("retrieved", TODAY)
            cm.setdefault("method", "page")
            mets_out.append(cm)
        rec["metrics"] = mets_out

        # hype inputs
        lk = y.get("likes") or 0
        base = (y.get("baseline") or {}).get("median_views")
        days = d.get("days_since_publish")
        if not lk and x.get("likes"):
            lk = x["likes"]
            if x.get("author_followers_today"):
                d["engagement_outperformance"] = round(lk / (x["author_followers_today"] * med_xl), 3)
        elif lk and base:
            d["engagement_outperformance"] = round(lk / (base * med_lr), 3)
        if lk and days:
            d["likes_per_day"] = round(lk / max(1, days), 2)
        measurable = v.get("hype_measurable", True) and v.get("control_kind") != "spec"
        if measurable and lk:
            likes[vid] = math.log10(lk)
            if d.get("engagement_outperformance"):
                eng_out[vid] = math.log10(d["engagement_outperformance"])
            if d.get("likes_per_day"):
                velocity[vid] = math.log10(d["likes_per_day"])
        rec["derived"] = d

        a_path = ANA / f"{vid}.json"
        if a_path.exists():
            a = json.loads(a_path.read_text(encoding="utf-8"))
            sh, sc, au, sy, sp = (a.get("shots", {}), a.get("ffmpeg_scene", {}), a.get("audio", {}),
                                  a.get("sync", {}), a.get("speech", {}))
            rec["measured"] = {
                "duration_s": a.get("video", {}).get("duration_s"), "fps": a.get("video", {}).get("fps"),
                "aspect": a.get("video", {}).get("aspect"), "active_aspect": a.get("video", {}).get("active_aspect"),
                "shots": sh.get("shots"), "cuts_per_min": sh.get("cuts_per_min"),
                "median_shot_s": (sh.get("shot_len_s") or {}).get("median"),
                "cuts_first_5s": sh.get("cuts_first_5s"), "first_cut_s": sh.get("first_cut_s"),
                "visual_changes_per_min": (sc.get("visual_changes_010") or {}).get("per_min"),
                "luma_median": sc.get("luma_median"),
                "silent_track": au.get("silent_track"), "lufs_integrated": au.get("lufs_integrated"),
                "tempo_bpm": au.get("tempo_bpm"), "beat_regularity_cv": au.get("beat_regularity_cv"),
                "music_share": au.get("music_share"), "speech_share": au.get("speech_share"),
                "genre_top": [g["label"] for g in (au.get("genre_top") or [])[:3]],
                "cut_beat_lift": ((sy.get("cuts_vs_beats_100ms") or {}).get("lift")),
                "cut_beat_rayleigh_p": ((sy.get("cut_beat_phase") or {}).get("rayleigh_p")),
                "visual_beat_lift": ((sy.get("visual_events_vs_beats_100ms") or {}).get("lift")),
                "hit_sync_lift": ((sy.get("hits_vs_visual_events_100ms") or {}).get("lift")),
                "words": sp.get("words"), "wpm": sp.get("wpm_over_video"),
                "instant_changes_per_min": (a.get("edits") or {}).get("per_min"),
                "instant_change_median_s": ((a.get("edits") or {}).get("segment_len_s") or {}).get("median"),
                "instant_changes_first_5s": (a.get("edits") or {}).get("edits_first_5s"),
                "edit_beat_lift": (sy.get("edits_vs_beats_100ms") or {}).get("lift"),
                "edit_beat_rayleigh_p": (sy.get("edit_beat_phase") or {}).get("rayleigh_p"),
                "analysis": f"docs/research/_work/analysis/{vid}.json",
            }
        rec.update(sheet_info(vid))
        records.append(rec)

    p_l, p_o, p_v = pctile(likes), pctile(eng_out), pctile(velocity)
    scores = {}
    for vid in likes:
        parts = [(p_l.get(vid), 0.35), (p_o.get(vid), 0.40), (p_v.get(vid), 0.25)]
        parts = [(p, w) for p, w in parts if p is not None]
        scores[vid] = round(sum(p * w for p, w in parts) / sum(w for _, w in parts), 1)
    ranked = sorted(scores, key=lambda k: -scores[k])
    n = len(ranked)
    for i, vid in enumerate(ranked):
        q = i / max(1, n - 1)
        tier = "S" if q < 0.15 else "A" if q < 0.40 else "B" if q < 0.75 else "C"
        for r in records:
            if r["id"] == vid:
                r["derived"]["hype_score"] = scores[vid]
                r["derived"]["hype_tier"] = tier
    for r in records:
        d = r["derived"]
        d.setdefault("hype_score", None)
        d.setdefault("hype_tier", None)
        if d["hype_score"] is not None:
            lk = next((m["value"] for m in r["metrics"] if m["metric"] == "likes" and m.get("platform") == "youtube"), 0)
            xl = next((m["value"] for m in r["metrics"] if m["metric"] == "likes" and m.get("platform") == "x"), 0)
            # low: too few likes anywhere to tell hype from noise; medium: advertised views; else high.
            d["hype_confidence"] = ("low" if max(lk or 0, xl or 0) < 500 else
                                    "medium" if d.get("paid_views_suspected") else "high")
    filled = sum(fill_hype(r) for r in records)
    OUT.write_text(json.dumps({"version": 1, "updated": TODAY,
                               "method": {"hype_score": "v1: 35% likes, 40% engagement outperformance, "
                                                        "25% likes/day (percentile ranks); see build_corpus.py",
                                          "median_organic_like_rate": round(med_lr, 5),
                                          "median_x_likes_per_follower": round(med_xl, 5)},
                               "videos": records}, indent=1, ensure_ascii=False), encoding="utf-8")
    sheets = sum(1 for r in records if r.get("sheet"))
    carded = sum(1 for r in records if r.get("scorecard"))
    bad = [r["id"] for r in records if r.get("scorecard_error")]
    print(f"{len(records)} records -> {OUT}; scored {n}; sheets {sheets}, scorecards {carded}, §2 filled {filled}; "
          f"median organic like rate {med_lr:.4f}" + (f"; BAD SCORECARDS {bad}" if bad else ""))
    for vid in ranked[:12]:
        r = next(r for r in records if r["id"] == vid)
        print(f"  {r['derived']['hype_tier']} {scores[vid]:5.1f}  {vid}")
    print("  ...")
    for vid in ranked[-6:]:
        r = next(r for r in records if r["id"] == vid)
        print(f"  {r['derived']['hype_tier']} {scores[vid]:5.1f}  {vid}")


if __name__ == "__main__":
    main()
