"""Which craft patterns go with hype? Phase 1 statistics over corpus.json.

Population: hype-measurable launch videos that are not spec films, <= 240 s (long events are a different
format). Outcome: hype_score (v1, see build_corpus.py). Reported:
  1. scorecard ratings (blind craft ratings from the sheets): Spearman rho, and rho with channel size held
     constant (partial rank correlation on log followers)
  2. measured features (duration, pacing, loudness, brightness, beat lock): the same two rhos
  3. pattern tags used on >= 5 videos: median hype with vs without, Mann-Whitney p, Benjamini-Hochberg q
  4. within-brand sets: videos from one company side by side

Run with the research venv:  python tools/research/correlate.py
Writes docs/research/_work/correlations.{json,md}
"""

import json
import math
import statistics as st
from pathlib import Path

import numpy as np
from scipy import stats

REPO = Path(__file__).resolve().parents[2]
RES = REPO / "docs" / "research"
OUT_JSON = RES / "_work" / "correlations.json"
OUT_MD = RES / "_work" / "correlations.md"

SCORES = ["overall_craft", "hook", "clarity", "motion", "product_shown", "typography", "sound", "pacing", "ending"]
MEASURED = ["duration_s", "cuts_per_min", "median_shot_s", "visual_changes_per_min", "instant_changes_per_min",
            "cuts_first_5s", "lufs_integrated", "tempo_bpm", "music_share", "speech_share", "luma_median",
            "edit_beat_lift"]
MAX_LEN_S = 240


def followers(v):
    return next((m["value"] for m in v["metrics"] if m["metric"] == "channel_followers" and m["value"]), None)


def partial_spearman(x, y, z):
    """Spearman correlation of x and y after removing the (rank-linear) effect of z."""
    rx, ry, rz = (stats.rankdata(a) for a in (x, y, z))
    design = np.column_stack([np.ones_like(rz), rz])
    res = [r - design @ np.linalg.lstsq(design, r, rcond=None)[0] for r in (rx, ry)]
    return float(np.corrcoef(res[0], res[1])[0, 1])


def correlate(rows, getter):
    pts = [(getter(v), v["derived"]["hype_score"], followers(v)) for v in rows]
    pts = [p for p in pts if isinstance(p[0], (int, float))]
    if len(pts) < 8 or len({p[0] for p in pts}) < 2:
        return {"n": len(pts)}
    x, y = [p[0] for p in pts], [p[1] for p in pts]
    rho, p = stats.spearmanr(x, y)
    out = {"n": len(pts), "rho": round(float(rho), 3), "p": float(f"{p:.2g}")}
    z = [(a, b, c) for a, b, c in pts if c]
    if len(z) >= 8:
        out["rho_given_followers"] = round(partial_spearman([a for a, _, _ in z], [b for _, b, _ in z],
                                                            [math.log10(c) for _, _, c in z]), 3)
    top = [p[0] for p, v in zip(pts, rows) if p[1] >= 60]
    bot = [p[0] for p in pts if p[1] < 40]
    if top and bot:
        out["median_top"], out["median_bottom"] = round(st.median(top), 2), round(st.median(bot), 2)
    return out


def bh_q(ps):
    """Benjamini-Hochberg adjusted p-values (false-discovery rate)."""
    order = np.argsort(ps)
    n = len(ps)
    q = np.empty(n)
    running = 1.0
    for rank, i in enumerate(order[::-1]):
        k = n - rank
        running = min(running, ps[i] * n / k)
        q[i] = running
    return q


def main():
    corpus = json.loads((RES / "corpus.json").read_text(encoding="utf-8"))["videos"]
    rows = [v for v in corpus if v.get("hype_measurable") and v.get("control_kind") != "spec"
            and v["derived"].get("hype_score") is not None
            and (v.get("measured") or {}).get("duration_s", 0) <= MAX_LEN_S]
    carded = [v for v in rows if v.get("scorecard")]
    out = {"population": len(rows), "with_sheets": len(carded), "max_len_s": MAX_LEN_S}

    out["scorecard"] = {k: correlate(carded, lambda v, k=k: v["scorecard"].get(k)) for k in SCORES}
    out["measured"] = {k: correlate(rows, lambda v, k=k: (v.get("measured") or {}).get(k)) for k in MEASURED}

    tags = sorted({t for v in carded for t in v.get("patterns", [])})
    tag_rows = []
    for t in tags:
        yes = [v["derived"]["hype_score"] for v in carded if t in v.get("patterns", [])]
        no = [v["derived"]["hype_score"] for v in carded if t not in v.get("patterns", [])]
        if len(yes) < 5 or len(no) < 5:
            continue
        p = float(stats.mannwhitneyu(yes, no, alternative="two-sided").pvalue)
        tag_rows.append({"tag": t, "n": len(yes), "median_with": round(st.median(yes), 1),
                         "median_without": round(st.median(no), 1),
                         "diff": round(st.median(yes) - st.median(no), 1), "p": p})
    if tag_rows:
        for r, q in zip(tag_rows, bh_q([r["p"] for r in tag_rows])):
            r["p"], r["q"] = float(f"{r['p']:.2g}"), float(f"{q:.2g}")
    out["tags"] = sorted(tag_rows, key=lambda r: -r["diff"])

    brands = {}
    for v in corpus:
        if v.get("hype_measurable") and v["derived"].get("hype_score") is not None:
            brands.setdefault(v["company"], []).append(v)
    out["within_brand"] = {
        b: [{"id": v["id"], "hype": v["derived"]["hype_score"],
             "eng_outperf": v["derived"].get("engagement_outperformance"),
             "overall_craft": (v.get("scorecard") or {}).get("overall_craft"),
             "duration_s": (v.get("measured") or {}).get("duration_s")}
            for v in sorted(vs, key=lambda v: -v["derived"]["hype_score"])]
        for b, vs in sorted(brands.items()) if len(vs) >= 2}
    OUT_JSON.write_text(json.dumps(out, indent=1), encoding="utf-8")

    md = [f"# Correlations (generated by tools/research/correlate.py)", "",
          f"Population: {out['population']} short launch videos with hype data; {out['with_sheets']} have sheets.",
          ""]
    for title, block in (("Blind craft ratings vs hype", out["scorecard"]), ("Measured features vs hype", out["measured"])):
        md += [f"## {title}", "", "| Feature | n | rho | p | rho, followers held constant | median top (≥60) | median bottom (<40) |",
               "|---|---|---|---|---|---|---|"]
        for k, r in sorted(block.items(), key=lambda kv: -abs(kv[1].get("rho", 0))):
            md.append(f"| {k} | {r['n']} | {r.get('rho', '')} | {r.get('p', '')} | {r.get('rho_given_followers', '')} | "
                      f"{r.get('median_top', '')} | {r.get('median_bottom', '')} |")
        md.append("")
    md += ["## Pattern tags (>= 5 videos with and without)", "",
           "| Tag | n | median hype with | without | diff | p | q (BH) |", "|---|---|---|---|---|---|---|"]
    md += [f"| `{r['tag']}` | {r['n']} | {r['median_with']} | {r['median_without']} | {r['diff']:+} | {r['p']} | {r['q']} |"
           for r in out["tags"]]
    md += ["", "## Within-brand sets", "", "| Brand | Video | hype | eng. outperf. | craft (blind) | duration s |",
           "|---|---|---|---|---|---|"]
    for b, vs in out["within_brand"].items():
        md += [f"| {b} | {v['id']} | {v['hype']} | {v['eng_outperf']} | {v['overall_craft']} | {v['duration_s']} |"
               for v in vs]
    OUT_MD.write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"population {len(rows)}, with sheets {len(carded)}, tags tested {len(tag_rows)} -> {OUT_MD}")


if __name__ == "__main__":
    main()
