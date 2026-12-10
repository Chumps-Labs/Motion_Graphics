"""Uniform hype metrics for the corpus: one script, one day, every video measured the same way.

  python metrics.py pull    --selection docs/research/_work/selection.json [--only ID ...] [--refresh]
  python metrics.py channel --url https://www.youtube.com/@handle [--tab videos] [--limit 60]

YouTube: yt-dlp metadata (views, likes, comments, upload date, channel followers) plus a channel
baseline: the median views of the ~30 uploads around the video in the channel's own list (videos,
then streams tab). "Outperformance" = views / that median, so a video is compared with what its own
channel normally gets at that time, which separates the video from the brand's usual reach.

X: the public FxTwitter API (views, likes, reposts, replies, author followers). Author followers are
today's count, not the count at posting time; the derived reach multiple says so.

Run with the research venv python. Writes docs/research/_work/metrics/<id>.json and metrics.json.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import statistics
import subprocess
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(r"D:\MotionSaaS")
CACHE = ROOT / "cache"
YTDLP = CACHE / "venv-research" / "Scripts" / "yt-dlp.exe"
CHANNELS = CACHE / "channels"
REPO = Path(__file__).resolve().parents[2]
OUT = REPO / "docs" / "research" / "_work" / "metrics"
TODAY = dt.date(2026, 12, 10)
os.environ["TEMP"] = os.environ["TMP"] = str(ROOT / "tmp")


def ytdlp(args: list, timeout=600) -> str:
    p = subprocess.run([str(YTDLP), "--cache-dir", str(CACHE / "yt-dlp"), *map(str, args)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
    if p.returncode != 0 and not p.stdout.strip():
        raise RuntimeError(p.stderr.strip()[-400:])
    return p.stdout


def yt_id(url: str) -> str | None:
    m = re.search(r"(?:v=|youtu\.be/|shorts/|live/|embed/)([A-Za-z0-9_-]{11})", url)
    return m.group(1) if m else None


def yt_meta(url: str) -> dict:
    out = ytdlp(["--js-runtimes", "node", "--skip-download", "--no-playlist", "--dump-json", url])
    j = json.loads(out[out.find("{"):])
    return {"url": url, "video_id": j.get("id"), "title": j.get("title"), "channel": j.get("channel"),
            "channel_id": j.get("channel_id"), "channel_url": j.get("channel_url"),
            "channel_followers": j.get("channel_follower_count"), "upload_date": j.get("upload_date"),
            "duration": j.get("duration"), "views": j.get("view_count"), "likes": j.get("like_count"),
            "comments": j.get("comment_count"), "live_status": j.get("live_status"),
            "was_live": j.get("was_live")}


def channel_list(channel_id: str, tab: str, refresh=False, limit=2500) -> list[dict]:
    CHANNELS.mkdir(parents=True, exist_ok=True)
    cache = CHANNELS / f"{channel_id}_{tab}.json"
    if cache.exists() and not refresh:
        return json.loads(cache.read_text(encoding="utf-8"))
    try:
        out = ytdlp(["--flat-playlist", "--dump-json", "--playlist-end", limit,
                     f"https://www.youtube.com/channel/{channel_id}/{tab}"], timeout=1800)
    except RuntimeError:
        out = ""
    rows = []
    for line in out.splitlines():
        if line.startswith("{"):
            e = json.loads(line)
            rows.append({"id": e.get("id"), "title": e.get("title"), "views": e.get("view_count"),
                         "duration": e.get("duration")})
    cache.write_text(json.dumps(rows), encoding="utf-8")
    return rows


def baseline(meta: dict, refresh=False, k=15) -> dict:
    cid, vid = meta.get("channel_id"), meta.get("video_id")
    if not cid or not vid:
        return {"found": False, "note": "no channel id"}
    for tab in ("videos", "streams", "shorts"):
        rows = channel_list(cid, tab, refresh)
        ids = [r["id"] for r in rows]
        if vid in ids:
            p = ids.index(vid)
            neigh = [r["views"] for r in rows[max(0, p - k):p] + rows[p + 1:p + 1 + k] if r.get("views")]
            if len(neigh) < 5:
                return {"found": True, "tab": tab, "position": p, "neighbours": len(neigh),
                        "note": "too few neighbours with view counts"}
            return {"found": True, "tab": tab, "position": p, "channel_uploads_listed": len(rows),
                    "neighbours": len(neigh), "median_views": int(statistics.median(neigh)),
                    "p25_views": int(statistics.quantiles(neigh, n=4)[0]),
                    "p75_views": int(statistics.quantiles(neigh, n=4)[2])}
    return {"found": False, "note": "video not in the channel's videos/streams/shorts listing"}


def x_status(url: str) -> dict:
    m = re.search(r"(?:x|twitter)\.com/([^/]+)/status/(\d+)", url)
    if not m:
        return {"url": url, "error": "not an X status URL"}
    req = urllib.request.Request(f"https://api.fxtwitter.com/{m.group(1)}/status/{m.group(2)}",
                                 headers={"User-Agent": "Mozilla/5.0 (research script)"})
    for attempt in range(4):  # the service times out and drops TLS handshakes now and then
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                j = json.loads(r.read().decode("utf-8"))
            break
        except OSError:
            if attempt == 3:
                raise
            time.sleep(3 * (attempt + 1))
    t = j.get("tweet") or {}
    a = t.get("author") or {}
    return {"url": url, "views": t.get("views"), "likes": t.get("likes"), "reposts": t.get("retweets"),
            "replies": t.get("replies"), "quotes": t.get("quotes"), "bookmarks": t.get("bookmarks"),
            "created_at": t.get("created_at"), "author": a.get("screen_name"),
            "author_followers_today": a.get("followers"),
            "has_video": bool((t.get("media") or {}).get("videos"))}


def derive(m: dict) -> dict:
    d = {}
    y = m.get("youtube") or {}
    if y.get("views"):
        v = y["views"]
        if y.get("upload_date"):
            up = dt.datetime.strptime(y["upload_date"], "%Y%m%d").date()
            d["days_since_publish"] = (TODAY - up).days
            d["views_per_day"] = round(v / max(1, d["days_since_publish"]), 1)
        if y.get("likes") is not None:
            d["like_rate"] = round(y["likes"] / v, 5)
        if y.get("comments") is not None:
            d["comment_rate"] = round(y["comments"] / v, 6)
        b = y.get("baseline") or {}
        if b.get("median_views"):
            d["outperformance"] = round(v / b["median_views"], 2)
        if y.get("channel_followers"):
            d["views_per_follower_today"] = round(v / y["channel_followers"], 3)
        # Heuristic, labelled as such: advertised views arrive with very few likes.
        if v >= 500_000 and d.get("like_rate") is not None and d["like_rate"] < 0.0025:
            d["paid_views_suspected"] = "like rate below 0.25% on 500k+ views (heuristic)"
    x = m.get("x") or {}
    if x.get("views"):
        d["x_like_rate"] = round((x.get("likes") or 0) / x["views"], 5)
        d["x_repost_rate"] = round((x.get("reposts") or 0) / x["views"], 6)
        if x.get("author_followers_today"):
            d["x_views_per_follower_today"] = round(x["views"] / x["author_followers_today"], 3)
    return d


def cmd_pull(a) -> int:
    sel = json.loads(Path(a.selection).read_text(encoding="utf-8"))
    items = [v for v in sel["videos"] if not a.only or v["id"] in a.only]
    OUT.mkdir(parents=True, exist_ok=True)

    def one(v):
        m = {"id": v["id"], "retrieved": TODAY.isoformat(), "errors": []}
        for u in v.get("urls", []):
            url = u["url"]
            try:
                if yt_id(url) and "youtube" not in m:
                    m["youtube"] = yt_meta(url)
                elif re.search(r"(x|twitter)\.com/.+/status/", url) and "x" not in m:
                    m["x"] = x_status(url)
            except Exception as e:  # record and continue
                m["errors"].append(f"{url}: {str(e)[:200]}")
        return m

    with ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(one, items))
    for m in results:  # channel listings are cached per channel, so do baselines sequentially
        if m.get("youtube"):
            try:
                m["youtube"]["baseline"] = baseline(m["youtube"], a.refresh)
            except Exception as e:
                m["errors"].append(f"baseline: {str(e)[:200]}")
        m["derived"] = derive(m)
        (OUT / f"{m['id']}.json").write_text(json.dumps(m, indent=1, ensure_ascii=False), encoding="utf-8")
        y, d = m.get("youtube") or {}, m["derived"]
        print(f"{m['id'][:42]:42} views={y.get('views')} likes={y.get('likes')} "
              f"outperf={d.get('outperformance')} like%={round(100 * d['like_rate'], 2) if 'like_rate' in d else None} "
              f"x_views={(m.get('x') or {}).get('views')} {'PAID?' if 'paid_views_suspected' in d else ''} "
              f"{'ERR ' + m['errors'][0][:80] if m['errors'] else ''}", flush=True)
    allm = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(OUT.glob("*.json"))}
    (OUT.parent / "metrics.json").write_text(json.dumps(allm, indent=1, ensure_ascii=False), encoding="utf-8")
    return 0


def cmd_channel(a) -> int:
    out = ytdlp(["--flat-playlist", "--dump-json", "--playlist-end", a.limit, f"{a.url.rstrip('/')}/{a.tab}"])
    rows = [json.loads(l) for l in out.splitlines() if l.startswith("{")]
    views = [r.get("view_count") for r in rows if r.get("view_count")]
    med = statistics.median(views) if views else None
    print(f"{len(rows)} uploads listed; median views {med}")
    for i, r in enumerate(rows):
        vc = r.get("view_count")
        rel = f"{vc / med:5.2f}x" if vc and med else "  ?  "
        print(f"{i:3d} {r.get('id')} {str(vc):>10} {rel} {str(r.get('duration')):>6}s  {r.get('title', '')[:80]}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("pull")
    p.add_argument("--selection", required=True)
    p.add_argument("--only", nargs="*")
    p.add_argument("--refresh", action="store_true", help="re-fetch cached channel listings")
    c = sub.add_parser("channel")
    c.add_argument("--url", required=True)
    c.add_argument("--tab", default="videos")
    c.add_argument("--limit", type=int, default=60)
    a = ap.parse_args()
    return {"pull": cmd_pull, "channel": cmd_channel}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
