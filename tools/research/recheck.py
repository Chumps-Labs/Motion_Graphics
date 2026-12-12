"""Stress-test the rubric's evidence before Phase 3 designs against it.

correlate.py reports one number per rating over all short videos. This asks whether those numbers survive:
  1. sampling noise: bootstrap 95% intervals
  2. category mix: software-only and hardware-only subsets, and a partial rank correlation that holds
     followers, duration and hardware/software constant together
  3. selection: the same correlations without the controls (films picked because they did badly)
  4. fitting: repeated 5-fold cross-validation of the weighted composite (weights refitted in each fold)

Run with the research venv:  python tools/research/recheck.py
Writes docs/research/_work/recheck.{json,md}
"""

import json
import math
from pathlib import Path

import numpy as np
from scipy import stats

REPO = Path(__file__).resolve().parents[2]
RES = REPO / "docs" / "research"
ITEMS = ["product_shown", "ending", "sound", "motion", "clarity", "overall_craft", "hook", "typography", "pacing"]
COMPOSITE = ["ending", "product_shown", "overall_craft", "sound", "motion", "clarity"]
V0 = {"ending": .257, "product_shown": .212, "overall_craft": .178, "sound": .150, "motion": .115, "clarity": .088}
HARD = {"hardware", "dtc"}
RNG = np.random.default_rng(7)


def followers(v):
    return next((m["value"] for m in v["metrics"] if m["metric"] == "channel_followers" and m["value"]), None)


def rho(x, y):
    return float(stats.spearmanr(x, y).statistic) if len(x) >= 6 and len(set(x)) > 1 else float("nan")


def boot(x, y, n=4000):
    x, y = np.asarray(x, float), np.asarray(y, float)
    out = []
    for _ in range(n):
        i = RNG.integers(0, len(x), len(x))
        if len(set(x[i])) > 1:
            out.append(stats.spearmanr(x[i], y[i]).statistic)
    return [round(float(q), 2) for q in np.nanpercentile(out, [2.5, 97.5])]


def partial(x, y, zs):
    r = lambda a: stats.rankdata(a)
    d = np.column_stack([np.ones(len(x))] + [r(z) for z in zs])
    res = [r(a) - d @ np.linalg.lstsq(d, r(a), rcond=None)[0] for a in (x, y)]
    return float(np.corrcoef(*res)[0, 1])


def item(v, k):
    s = v["scorecard"].get(k)
    if not isinstance(s, (int, float)):
        return None
    return s / 2 if k == "overall_craft" else s


def composite(v, w):
    pairs = [(item(v, k), w[k]) for k in w if item(v, k) is not None and w[k] > 0]
    tot = sum(b for _, b in pairs)
    return sum(a * b for a, b in pairs) / tot if tot else None


def rows_xy(rows, k):
    p = [(item(v, k), v["derived"]["hype_score"]) for v in rows if item(v, k) is not None]
    return [a for a, _ in p], [b for _, b in p]


def fit_weights(rows):
    """v0's recipe: partial correlation given followers, floored at zero, normalised."""
    w = {}
    for k in COMPOSITE:
        p = [(item(v, k), v["derived"]["hype_score"], math.log10(followers(v))) for v in rows
             if item(v, k) is not None and followers(v)]
        c = partial([a for a, _, _ in p], [b for _, b, _ in p], [[c for _, _, c in p]])
        w[k] = max(0.0, c if not math.isnan(c) else 0.0)
    s = sum(w.values()) or 1
    return {k: x / s for k, x in w.items()}


def cv(rows, reps=200, k=5):
    fitted, equal = [], []
    n = len(rows)
    y = np.array([v["derived"]["hype_score"] for v in rows])
    eq = {i: 1 / len(COMPOSITE) for i in COMPOSITE}
    for _ in range(reps):
        order = RNG.permutation(n)
        pred = np.empty(n)
        for f in range(k):
            test = order[f::k]
            train = [rows[i] for i in order if i not in set(test)]
            w = fit_weights(train)
            for i in test:
                pred[i] = composite(rows[i], w)
        fitted.append(rho(pred, y))
    equal = rho([composite(v, eq) for v in rows], y)
    return {"cv_fitted_mean": round(float(np.mean(fitted)), 3), "equal_weights": round(equal, 3)}


def main():
    vids = json.loads((RES / "corpus.json").read_text(encoding="utf-8"))["videos"]
    rows = [v for v in vids if v.get("hype_measurable") and v.get("control_kind") != "spec"
            and v["derived"].get("hype_score") is not None and v.get("scorecard")
            and (v.get("measured") or {}).get("duration_s", 0) <= 240]
    soft = [v for v in rows if v["category"] not in HARD]
    hard = [v for v in rows if v["category"] in HARD]
    noctl = [v for v in rows if not v.get("control")]
    out = {"n": {"all": len(rows), "software": len(soft), "hardware": len(hard), "no_controls": len(noctl)},
           "items": {}}
    hw = {g: float(np.median([v["derived"]["hype_score"] for v in r])) for g, r in (("software", soft), ("hardware", hard))}
    out["median_hype"] = hw
    for k in ITEMS:
        x, y = rows_xy(rows, k)
        z = [(item(v, k), v["derived"]["hype_score"], math.log10(followers(v)), v["measured"]["duration_s"],
              float(v["category"] in HARD)) for v in rows if item(v, k) is not None and followers(v)]
        c = list(zip(*z))
        out["items"][k] = {
            "n": len(x), "rho": round(rho(x, y), 2), "ci95": boot(x, y),
            "software": round(rho(*rows_xy(soft, k)), 2), "software_ci95": boot(*rows_xy(soft, k)),
            "hardware": round(rho(*rows_xy(hard, k)), 2), "no_controls": round(rho(*rows_xy(noctl, k)), 2),
            "partial_all3": round(partial(c[0], c[1], [c[2], c[3], c[4]]), 2)}
    for name, r in (("all", rows), ("software", soft), ("no_controls", noctl)):
        y = [v["derived"]["hype_score"] for v in r]
        comp = [composite(v, V0) for v in r]
        out[f"composite_{name}"] = {"v0_in_sample": round(rho(comp, y), 3), "ci95": boot(comp, y), **cv(r),
                                    "refit_weights": {a: round(b, 2) for a, b in fit_weights(r).items()},
                                    "quartiles": [round(float(q), 2) for q in np.percentile(comp, [25, 50, 75, 90])],
                                    "equal_quartiles": [round(float(q), 2) for q in np.percentile(
                                        [composite(v, dict.fromkeys(COMPOSITE, 1 / 6)) for v in r], [25, 50, 75, 90])]}
        out[f"composite_{name}"]["at_or_above_bar_3_6"] = sum(composite(v, dict.fromkeys(COMPOSITE, 1 / 6)) >= 3.6 for v in r)
    dur = [v["measured"]["duration_s"] for v in soft]
    out["software_duration_rho"] = round(rho(dur, [v["derived"]["hype_score"] for v in soft]), 2)

    md = ["# Re-check of the rubric evidence (generated by tools/research/recheck.py)", "",
          f"Videos: {out['n']}. Median hype: software {hw['software']}, hardware and DTC {hw['hardware']}.", "",
          "| Item | n | rho all | 95% CI | software only | 95% CI | hardware only | no controls | partial (followers + duration + hardware) |",
          "|---|---|---|---|---|---|---|---|---|"]
    for k, r in out["items"].items():
        md.append(f"| {k} | {r['n']} | {r['rho']} | {r['ci95']} | {r['software']} | {r['software_ci95']} | "
                  f"{r['hardware']} | {r['no_controls']} | {r['partial_all3']} |")
    md += ["", "| Composite | v0 in-sample | 95% CI | refitted, 5-fold CV | equal weights | v0 quartiles 25/50/75/90 | equal-weight quartiles | at or above 3.6 |",
           "|---|---|---|---|---|---|---|---|"]
    for name in ("all", "software", "no_controls"):
        c = out[f"composite_{name}"]
        md.append(f"| {name} | {c['v0_in_sample']} | {c['ci95']} | {c['cv_fitted_mean']} | {c['equal_weights']} | {c['quartiles']} | {c['equal_quartiles']} | {c['at_or_above_bar_3_6']} |")
    spread = {k: {s: sum(v["scorecard"].get(k) == s for v in soft) for s in range(1, 6)} for k in ("sound", "product_shown")}
    out["software_score_counts"] = spread
    md += ["", f"Duration vs hype, software only: rho {out['software_duration_rho']}.",
           f"How many software videos got each score (1-5): {spread}."]
    (RES / "_work" / "recheck.json").write_text(json.dumps(out, indent=1), encoding="utf-8")
    (RES / "_work" / "recheck.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print("\n".join(md))


if __name__ == "__main__":
    main()
