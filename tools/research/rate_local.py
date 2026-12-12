"""Second, independent blind craft rating of every corpus video by the local model (free).

Same inputs as the Sonnet analysts (the packet's digest and transcript excerpt, the tag list, the scorecard
anchors and the frame contact sheets); no popularity numbers. Used to check the ratings against a second
rater, to rate videos uniformly, and to see whether a local model could serve as the product's QA scorer.

  python tools/research/rate_local.py --id ID [ID ...]        rate these
  python tools/research/rate_local.py --all                   rate every analysed video (sheets first)

Writes docs/research/_work/local_ratings/<id>.json and skips ids already rated. The server is the owner's
llama.cpp instance on 127.0.0.1:8081; only per-request options are sent, its settings are never changed.
"""

import argparse
import base64
import io
import json
import re
import time
import urllib.request
from pathlib import Path

from PIL import Image

REPO = Path(__file__).resolve().parents[2]
VIDEOS = Path(r"D:\MotionSaaS\research\videos")
OUT = REPO / "docs" / "research" / "_work" / "local_ratings"
SHEETS = REPO / "docs" / "research" / "sheets"
URL = "http://127.0.0.1:8081/v1/chat/completions"
MODEL = "qwen4-35b-a3b"
FIELDS = ["hook", "clarity", "motion", "product_shown", "typography", "sound", "pacing", "ending", "overall_craft"]


def images(d: Path) -> list[Path]:
    fdir = d / "frames"
    names = ["hook_01", "shots_01", "shots_02", "timeline_01", "timeline_02", "ending_01"]
    return [p for p in (fdir / f"{n}.jpg" for n in names) if p.exists()]


def data_url(path: Path) -> str:
    im = Image.open(path).convert("RGB")
    if im.width > 1152:
        im = im.resize((1152, round(im.height * 1152 / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def prompt_for(vid: str) -> list:
    packet = (VIDEOS / vid / "packet.md").read_text(encoding="utf-8")
    anchors = packet.split("## Scorecard anchors", 1)[1].split("\n---", 1)[0]
    tags = packet.split("## Tags", 1)[1].split("\n---", 1)[0]
    digest = packet.split("## Digest", 1)[1]
    text = ("Judge this launch video from its measurements and frame contact sheets (labels are timestamps). "
            "Judge the video, not the brand. You cannot hear it: judge sound from the numbers and visible cues.\n\n"
            "## Scorecard anchors" + anchors + "\n\n## Tags" + tags + "\n\n## Measurements" + digest +
            "\n\nReply with ONLY a JSON object with these keys: " + ", ".join(FIELDS) +
            ", style, best_moment_s, weakest, tags (array, only from the Tags list), observations (array of 3 short "
            "sentences about the craft, each citing a timestamp). Scores are integers; use null only where the "
            "anchors say so.")
    content = [{"type": "text", "text": text}]
    for p in images(VIDEOS / vid):
        content.append({"type": "text", "text": f"Contact sheet: {p.stem}"})
        content.append({"type": "image_url", "image_url": {"url": data_url(p)}})
    return [{"role": "system", "content": "You are a senior motion designer reviewing product launch videos."},
            {"role": "user", "content": content}]


def ask(messages: list) -> dict:
    body = {"model": MODEL, "messages": messages, "temperature": 0.2, "top_p": 0.9, "max_tokens": 6000,
            "reasoning_effort": "low", "response_format": {"type": "json_object"}, "stream": False}
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=1500) as r:
        return json.loads(r.read().decode())


def rate(vid: str) -> str:
    out = OUT / f"{vid}.json"
    if out.exists():
        return f"{vid}: already rated"
    t0 = time.time()
    res = ask(prompt_for(vid))
    msg = res["choices"][0]["message"]
    content = msg.get("content") or ""
    m = re.search(r"\{.*\}", content, re.S)
    rec = {"id": vid, "model": MODEL, "seconds": round(time.time() - t0, 1), "usage": res.get("usage"),
           "finish_reason": res["choices"][0].get("finish_reason")}
    try:
        rating = json.loads(m.group(0)) if m else None
        if not rating or not isinstance(rating.get("overall_craft"), (int, float)):
            raise ValueError("no overall_craft")
        rec["rating"] = rating
    except (ValueError, AttributeError) as e:
        rec["error"], rec["raw"] = str(e), content[-2000:]
    OUT.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(rec, indent=1, ensure_ascii=False), encoding="utf-8", newline="\n")
    r = rec.get("rating", {})
    return (f"{vid}: craft {r.get('overall_craft')} hook {r.get('hook')} motion {r.get('motion')} "
            f"({rec['seconds']}s, {(rec['usage'] or {}).get('completion_tokens')} out tokens)"
            + (f" ERROR {rec['error']}" if "error" in rec else ""))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--id", nargs="*", default=[])
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    ids = list(a.id)
    if a.all:
        have = sorted(p.parent.name for p in VIDEOS.glob("*/packet.md") if p.parent.name != "test-linear-releases")
        ids += sorted(have, key=lambda v: (not (SHEETS / f"{v}.md").exists(), v))
    for vid in ids:
        try:
            print(rate(vid), flush=True)
        except Exception as e:  # keep going; a single video must not stop the run
            print(f"{vid}: FAILED {type(e).__name__}: {e}", flush=True)


if __name__ == "__main__":
    main()
