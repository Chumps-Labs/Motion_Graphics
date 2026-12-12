"""Launch-video analysis for the Phase 1 hype corpus.

Downloads one video (<=720p) to D:\\MotionSaaS\\research\\videos\\<id>\\ and measures what a breakdown
sheet needs, so sheets rest on numbers instead of eyeballing:

  pacing  shots (PySceneDetect AdaptiveDetector); ffmpeg scene-score events at 0.30 ("hard cuts") and
          0.10 ("visual changes") -- the dual threshold comes from Chumps Lab Studio's style study
          (vid_editor_claude/docs/blueprint/evidence/cutrate.py); per-second visual activity
  audio   loudness (EBU R128 via ffmpeg loudnorm); tempo and beats (librosa); strong onsets ("hits");
          cut-to-beat alignment vs chance (shift test) and beat-phase concentration (Rayleigh);
          audio-visual hit sync; AudioSet tags per second (PANNs CNN14), so sound can be described
          by agents that cannot listen
  speech  YouTube captions -> words, words per minute, first word
  frames  hook strip (0-3 s at 4 fps), one tile per shot, evenly spaced timeline, ending strip

Commands (run with the research venv):
  python analyze.py run     --id ID --url URL [--section START-END] [--max-height 720] [--force]
  python analyze.py strip   --id ID --start S --end E [--fps N]    dense frames + speed graph (easing)
  python analyze.py edits   --id ID                                  add edit events (cuts + instant swaps)
  python analyze.py palette --id ID [--k 8]                          dominant colours (hex, share, luminance)
  python analyze.py frame   --id ID --t SECONDS                      one full-resolution still
  python analyze.py cleanup --id ID                                  delete raw media, keep frames + json
  python analyze.py batch   --manifest FILE [--workers 2]            run many: [{"id","url","section"?}]
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import shutil
import statistics
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(r"D:\MotionSaaS")
VIDEOS = ROOT / "research" / "videos"
TMP = ROOT / "tmp"
CACHE = ROOT / "cache"
YTDLP = CACHE / "venv-research" / "Scripts" / "yt-dlp.exe"
PANNS_DIR = CACHE / "models" / "panns"
PANNS_HOME = CACHE / "home"  # panns_inference reads its label CSV from ~/panns_data
REPO = Path(__file__).resolve().parents[2]
REPO_ANALYSIS = REPO / "docs" / "research" / "_work" / "analysis"
TOOL_VERSION = "0.1.0"

# Keep every temp file on D: (the brief: a renderer once filled C: with leftover temp folders).
os.environ["TEMP"] = os.environ["TMP"] = str(TMP)
tempfile.tempdir = str(TMP)
TMP.mkdir(parents=True, exist_ok=True)

ASPECTS = {"16:9": 16 / 9, "9:16": 9 / 16, "1:1": 1.0, "4:5": 4 / 5, "4:3": 4 / 3, "3:4": 3 / 4,
           "21:9": 21 / 9, "2.39:1": 2.39, "2:1": 2.0, "1.85:1": 1.85}

GENRE_WORDS = ("music", "techno", "dubstep", "electronica", "drum and bass", "trance", "funk", "disco",
               "jazz", "soul", "rhythm and blues", "reggae", "orchestra", "ambient", "synthesizer", "piano",
               "hip hop", "rock", "pop", "beatboxing", "drum machine", "choir", "string section")
SFX_LABELS = ("Whoosh, swoosh, swish", "Click", "Tick", "Beep, bleep", "Ding", "Chime", "Ping", "Bang",
              "Thump, thud", "Thunk", "Boom", "Rumble", "Swoosh", "Tap", "Typing", "Computer keyboard",
              "Clicking", "Sound effect", "Zing", "Sine wave", "Pulse", "Glass", "Explosion", "Slam")


# ----------------------------------------------------------------------------------------- helpers

def run(args: list, timeout: int = 900, check: bool = True) -> subprocess.CompletedProcess:
    p = subprocess.run([str(a) for a in args], capture_output=True, text=True, encoding="utf-8",
                       errors="replace", timeout=timeout)
    if check and p.returncode != 0:
        raise RuntimeError(f"{Path(str(args[0])).name} failed ({p.returncode}): {p.stderr[-800:]}")
    return p


def pct(values, q):
    if not values:
        return None
    s = sorted(values)
    k = (len(s) - 1) * q
    f, c = math.floor(k), math.ceil(k)
    return s[f] if f == c else s[f] + (s[c] - s[f]) * (k - f)


def r3(x):
    return None if x is None else round(float(x), 3)


def nearest_aspect(w, h):
    if not w or not h:
        return None
    ratio = w / h
    return min(ASPECTS, key=lambda k: abs(math.log(ASPECTS[k] / ratio)))


def parse_section(section: str | None):
    if not section:
        return None
    def secs(s):
        parts = [float(p) for p in s.strip().split(":")]
        return sum(p * 60 ** i for i, p in enumerate(reversed(parts)))
    a, b = section.split("-")
    return secs(a), secs(b)


def vid_dir(vid: str) -> Path:
    return VIDEOS / vid


def find_video(d: Path) -> Path | None:
    for ext in ("mp4", "mkv", "webm", "mov"):
        p = d / f"video.{ext}"
        if p.exists():
            return p
    return None


# ----------------------------------------------------------------------------------------- download

def download(d: Path, url: str, section, max_height: int, notes: list) -> dict:
    d.mkdir(parents=True, exist_ok=True)
    base = [YTDLP, "--cache-dir", CACHE / "yt-dlp", "--js-runtimes", "node", "--no-playlist", "--no-progress",
            "-o", str(d / "video.%(ext)s")]
    args = base + ["-f", f"bv*[height<={max_height}]+ba/b[height<={max_height}]/bv*+ba/b",
                   "-S", f"res:{max_height},vcodec:h264,acodec:m4a", "--merge-output-format", "mp4",
                   "--write-info-json", url]
    if section:
        args[1:1] = ["--download-sections", f"*{section[0]}-{section[1]}", "--force-keyframes-at-cuts"]
    p = run(args, timeout=1800, check=False)
    if find_video(d) is None and section:
        # Section downloads go through ffmpeg, which can time out against YouTube's streams. Fall back to
        # fetching the whole video natively (<=480p to bound size), cutting locally, and deleting it.
        run(base[:-2] + ["-o", str(d / "full.%(ext)s"), "-f", "bv*[height<=480]+ba/b[height<=480]",
                         "-S", "res:480,vcodec:h264,acodec:m4a", "--merge-output-format", "mp4", url],
            timeout=1800, check=False)
        full = next((d / f"full.{e}" for e in ("mp4", "mkv", "webm") if (d / f"full.{e}").exists()), None)
        if full:
            run(["ffmpeg", "-hide_banner", "-y", "-ss", f"{section[0]:.3f}", "-i", full, "-t",
                 f"{section[1] - section[0]:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20",
                 "-c:a", "aac", d / "video.mp4"], timeout=1800)
            full.unlink()
            notes.append("section cut locally from a <=480p full download (ffmpeg section download failed)")
    if find_video(d) is None:
        raise RuntimeError(f"download failed: {p.stderr[-600:]}")
    if p.returncode != 0 and not section:
        notes.append(f"yt-dlp exit {p.returncode} (video present): {p.stderr.strip()[-200:]}")
    # Captions are optional, so they are fetched separately and their failure is ignored. Exact language
    # codes only: a wildcard such as "en.*" also matches auto-translated tracks (en-zh-Hans), which
    # YouTube answers with HTTP 429, and that used to abort the whole download.
    run(base + ["--skip-download", "--write-subs", "--write-auto-subs", "--sub-langs", "en,en-orig,en-US,en-GB",
                "--sub-format", "vtt", "--sleep-subtitles", "1", url], timeout=600, check=False)
    info = {}
    ij = d / "video.info.json"
    if ij.exists():
        full = json.loads(ij.read_text(encoding="utf-8"))
        # Popularity numbers are left out on purpose: analysts rate videos blind, and metrics.py pulls them.
        keep = ("id", "title", "channel", "channel_id", "channel_url", "uploader", "uploader_id",
                "upload_date", "timestamp", "duration", "webpage_url", "extractor", "width", "height", "fps",
                "format_note", "vcodec", "acodec", "description")
        info = {k: full.get(k) for k in keep if full.get(k) is not None}
        if info.get("description"):
            info["description"] = info["description"][:1500]
        (d / "info.json").write_text(json.dumps(info, indent=1, ensure_ascii=False), encoding="utf-8")
        ij.unlink()
    return info


def probe(video: Path) -> dict:
    p = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", video])
    j = json.loads(p.stdout)
    v = next((s for s in j["streams"] if s.get("codec_type") == "video"), {})
    a = next((s for s in j["streams"] if s.get("codec_type") == "audio"), None)
    num, den = (v.get("avg_frame_rate") or "0/1").split("/")
    fps = float(num) / float(den) if float(den) else None
    w, h = v.get("width"), v.get("height")
    return {"duration_s": r3(float(j["format"].get("duration", 0))), "width": w, "height": h,
            "fps": r3(fps), "vcodec": v.get("codec_name"), "has_audio": a is not None,
            "aspect": nearest_aspect(w, h)}


def active_area(video: Path, dur: float) -> dict:
    """Letterbox detection: the active picture's aspect (cinematic films are often 2.39:1 inside 16:9)."""
    crops = []
    for t in (dur * 0.25, dur * 0.5, dur * 0.75):
        p = run(["ffmpeg", "-hide_banner", "-ss", f"{t:.2f}", "-i", video, "-vf", "cropdetect=24:2:0",
                 "-frames:v", "12", "-f", "null", "-"], check=False)
        m = re.findall(r"crop=(\d+):(\d+):(\d+):(\d+)", p.stderr)
        if m:
            crops.append(tuple(int(x) for x in m[-1]))
    if not crops:
        return {}
    w = max(c[0] for c in crops)
    h = max(c[1] for c in crops)
    return {"active_w": w, "active_h": h, "active_aspect": nearest_aspect(w, h)}


# ----------------------------------------------------------------------------------------- pacing

def interval_stats(times: list[float], dur: float) -> dict:
    bounds = [0.0] + sorted(times) + [dur]
    iv = [b - a for a, b in zip(bounds, bounds[1:]) if b - a > 0.04]
    return {"events": len(times), "per_min": r3(len(times) / dur * 60) if dur else None,
            "median_gap_s": r3(statistics.median(iv)) if iv else None,
            "p10_gap_s": r3(pct(iv, 0.10)), "p90_gap_s": r3(pct(iv, 0.90)),
            "pct_gaps_le_1s": r3(100 * sum(x <= 1 for x in iv) / len(iv)) if iv else None,
            "pct_gaps_gt_4s": r3(100 * sum(x > 4 for x in iv) / len(iv)) if iv else None}


def ffmpeg_scene(video: Path, dur: float) -> dict:
    """One pass at a fixed 24 fps (so 60 fps sources aren't scored as calmer than 24 fps ones):
    scene score, luma and saturation per frame -> events, per-second curves, fades through black."""
    p = run(["ffmpeg", "-hide_banner", "-nostats", "-i", video, "-vf",
             "fps=24,scale=640:-2,signalstats,select='gte(scene,0)',metadata=print:file=-",
             "-an", "-f", "null", "-"], timeout=1800)
    frames, cur = [], None
    for line in p.stdout.splitlines():
        m = re.search(r"pts_time:([\d.]+)", line)
        if m:
            if cur and "s" in cur:
                frames.append(cur)
            cur = {"t": float(m.group(1))}
            continue
        if cur is None:
            continue
        for key, name in (("lavfi.signalstats.YAVG=", "y"), ("lavfi.signalstats.SATAVG=", "sat"),
                          ("lavfi.scene_score=", "s")):
            if line.startswith(key):
                cur[name] = float(line[len(key):])
    if cur and "s" in cur:
        frames.append(cur)
    n = int(dur) + 1
    acc = {k: [0.0] * n for k in ("s", "y", "sat")}
    cnt = [0] * n
    for f in frames:
        i = min(int(f["t"]), n - 1)
        cnt[i] += 1
        for k in acc:
            acc[k][i] += f.get(k, 0.0)
    curve = lambda k, scale: [r3(a / c / scale) if c else None for a, c in zip(acc[k], cnt)]
    hard = [f["t"] for f in frames if f["s"] >= 0.30]
    visual = [f["t"] for f in frames if f["s"] >= 0.10]
    # Fades through black: luma drops near black (limited range: 16 = black) between brighter frames.
    fades, k = [], 0
    while k < len(frames):
        if frames[k].get("y", 255) < 22:
            j = k
            while j + 1 < len(frames) and frames[j + 1].get("y", 255) < 22:
                j += 1
            before = frames[k - 1].get("y", 0) if k > 0 else 0
            after = frames[j + 1].get("y", 0) if j + 1 < len(frames) else 0
            if k > 0 and j + 1 < len(frames) and max(before, after) > 30:
                fades.append(r3((frames[k]["t"] + frames[j]["t"]) / 2))
            k = j + 1
        else:
            k += 1
    ys = [f.get("y") for f in frames if f.get("y") is not None]
    return {"sampled_fps": 24, "hard_cuts_030": interval_stats(hard, dur),
            "visual_changes_010": interval_stats(visual, dur),
            "hard_cut_times": [r3(t) for t in hard], "visual_change_times": [r3(t) for t in visual],
            "fade_black_times": fades,
            "activity_per_s": curve("s", 1), "luma_per_s": curve("y", 255), "saturation_per_s": curve("sat", 128),
            "luma_median": r3(statistics.median(ys) / 255) if ys else None,
            "_frames": [(f["t"], f["s"]) for f in frames]}


def shots_adaptive(video: Path, dur: float) -> dict:
    from scenedetect import AdaptiveDetector, detect

    scenes = detect(str(video), AdaptiveDetector(min_scene_len=5), show_progress=False)

    def secs(tc):
        s = getattr(tc, "seconds", None)
        return float(s() if callable(s) else s) if s is not None else float(tc.get_seconds())

    bounds = [(secs(a), secs(b)) for a, b in scenes] or [(0.0, dur)]
    cuts = [b[0] for b in bounds[1:]]
    lens = [b - a for a, b in bounds]
    return {"shots": len(bounds), "cuts": len(cuts), "cuts_per_min": r3(len(cuts) / dur * 60) if dur else None,
            "shot_len_s": {"median": r3(statistics.median(lens)), "mean": r3(statistics.mean(lens)),
                           "p10": r3(pct(lens, 0.1)), "p90": r3(pct(lens, 0.9)),
                           "min": r3(min(lens)), "max": r3(max(lens))},
            "first_cut_s": r3(cuts[0]) if cuts else None,
            "cuts_first_5s": sum(c < 5 for c in cuts),
            "shot_bounds": [[r3(a), r3(b)] for a, b in bounds]}


# ----------------------------------------------------------------------------------------- audio

def extract_audio(video: Path, d: Path) -> Path:
    wav = d / "audio_32k.wav"
    run(["ffmpeg", "-hide_banner", "-y", "-i", video, "-vn", "-ac", "1", "-ar", "32000", wav])
    return wav


def loudness(wav: Path) -> dict:
    p = run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "loudnorm=print_format=json",
             "-f", "null", "-"], check=False)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p.stderr, re.S)
    if not m:
        return {}
    j = json.loads(m.group(0))
    f = lambda k: r3(float(j[k])) if j.get(k) not in (None, "-inf", "inf") else None
    return {"lufs_integrated": f("input_i"), "true_peak_dbtp": f("input_tp"), "lra_lu": f("input_lra")}


def nearest_dist(events, grid):
    import numpy as np
    grid = np.asarray(grid)
    ev = np.asarray(events)
    i = np.clip(np.searchsorted(grid, ev), 1, len(grid) - 1)
    return np.minimum(np.abs(ev - grid[i - 1]), np.abs(ev - grid[i]))


def alignment(events, grid, tol=0.1, shifts=400):
    """Share of events within +/-tol of the grid vs chance (same events shifted by random offsets)."""
    import numpy as np
    if len(grid) < 8:
        return None
    lo, hi = grid[0], grid[-1]
    ev = np.asarray([e for e in events if lo <= e <= hi])
    if len(ev) < 3:
        return {"n": int(len(ev)), "note": "too few events inside the beat range"}
    actual = float(np.mean(nearest_dist(ev, grid) <= tol))
    ibi = float(np.median(np.diff(grid)))
    rng = np.random.default_rng(0)
    chance = float(np.mean([np.mean(nearest_dist(ev + s, grid) <= tol)
                            for s in rng.uniform(-ibi / 2, ibi / 2, shifts)]))
    return {"n": int(len(ev)), "tol_ms": int(tol * 1000), "on_grid_pct": r3(100 * actual),
            "chance_pct": r3(100 * chance), "lift": r3(actual / chance) if chance > 0 else None}


def phase_concentration(events, beats):
    """Rayleigh test on each event's phase within its beat: are cuts locked to the beat grid?"""
    import numpy as np
    b = np.asarray(beats)
    phases = []
    for e in events:
        k = np.searchsorted(b, e) - 1
        if 0 <= k < len(b) - 1:
            phases.append(2 * math.pi * (e - b[k]) / (b[k + 1] - b[k]))
    n = len(phases)
    if n < 5:
        return None
    z = np.exp(1j * np.asarray(phases)).mean()
    R = float(abs(z))
    Rn = n * R
    p = math.exp(math.sqrt(1 + 4 * n + 4 * (n * n - Rn * Rn)) - (1 + 2 * n))  # Zar's approximation
    ibi = float(np.median(np.diff(b)))
    off = (math.atan2(z.imag, z.real) / (2 * math.pi)) * ibi
    off = off - ibi if off > ibi / 2 else off
    return {"n": n, "R": r3(R), "rayleigh_p": float(f"{min(p, 1.0):.2g}"), "mean_offset_ms": int(off * 1000)}


def beats_and_onsets(wav: Path) -> dict:
    import librosa
    import numpy as np
    y, sr = librosa.load(str(wav), sr=22050, mono=True)
    env = librosa.onset.onset_strength(y=y, sr=sr)
    tempo, beat_frames = librosa.beat.beat_track(onset_envelope=env, sr=sr)
    beats = librosa.frames_to_time(beat_frames, sr=sr)
    tempo = float(np.atleast_1d(tempo)[0])
    on_frames = librosa.onset.onset_detect(onset_envelope=env, sr=sr)
    strengths = env[on_frames] if len(on_frames) else np.array([])
    hits = []
    if len(on_frames):
        thr = float(np.mean(env) + 2.5 * np.std(env))
        hits = [float(t) for t, s in zip(librosa.frames_to_time(on_frames, sr=sr), strengths) if s >= thr]
    ibi = np.diff(beats)
    return {"tempo_bpm": r3(tempo), "beat_count": int(len(beats)),
            "beat_regularity_cv": r3(float(np.std(ibi) / np.mean(ibi))) if len(ibi) > 2 else None,
            "beat_strength": r3(float(np.mean(env[beat_frames]) / np.mean(env))) if len(beat_frames) else None,
            "beat_times": [r3(b) for b in beats], "hit_times": [r3(h) for h in hits],
            "onsets_per_min": r3(len(on_frames) / (len(y) / sr) * 60)}


def audioset_tags(wav: Path, dur: float) -> dict:
    import numpy as np
    import soundfile as sf
    os.environ["USERPROFILE"] = str(PANNS_HOME)
    os.environ["HOME"] = str(PANNS_HOME)
    import torch
    torch.set_num_threads(max(1, (os.cpu_count() or 4) // 2))
    from panns_inference import AudioTagging, SoundEventDetection
    try:
        from panns_inference import labels
    except ImportError:
        from panns_inference.config import labels
    audio, sr = sf.read(str(wav), dtype="float32")
    if audio.ndim > 1:
        audio = audio.mean(axis=1)
    at = AudioTagging(checkpoint_path=str(PANNS_DIR / "Cnn14_mAP=0.431.pth"), device="cpu")
    clip, _ = at.inference(audio[None, :])
    clip = clip[0]
    top = [{"label": labels[i], "p": r3(clip[i])} for i in np.argsort(clip)[::-1][:15]]
    genres = [t for t in ({"label": labels[i], "p": r3(clip[i])} for i in np.argsort(clip)[::-1][:60])
              if any(w in t["label"].lower() for w in GENRE_WORDS) and t["label"] != "Music"][:6]
    sed = SoundEventDetection(checkpoint_path=str(PANNS_DIR / "Cnn14_DecisionLevelMax_mAP=0.385.pth"),
                              device="cpu")
    fw = sed.inference(audio[None, :])[0]  # (frames, 527), ~100 frames/s
    fps_a = fw.shape[0] / max(dur, 1e-6)
    idx = {name: labels.index(name) for name in ("Music", "Speech") if name in labels}
    sfx_idx = [labels.index(n) for n in SFX_LABELS if n in labels]
    timeline, events = [], []
    for s in range(int(math.ceil(dur))):
        win = fw[int(s * fps_a):max(int((s + 1) * fps_a), int(s * fps_a) + 1)]
        if not len(win):
            break
        mx = win.max(axis=0)
        row = {"t": s, "music": r3(mx[idx["Music"]]), "speech": r3(mx[idx["Speech"]])}
        best = max(sfx_idx, key=lambda i: mx[i]) if sfx_idx else None
        if best is not None and mx[best] >= 0.15:
            row["sfx"] = [labels[best], r3(mx[best])]
        timeline.append(row)
    for i in sfx_idx:  # event onsets: rising edges above 0.3
        on = fw[:, i] >= 0.3
        starts = np.flatnonzero(on & ~np.r_[False, on[:-1]])
        for f in starts[:40]:
            events.append({"t": r3(f / fps_a), "label": labels[i], "p": r3(fw[f:f + 20, i].max())})
    events.sort(key=lambda e: e["t"])
    music_share = float(np.mean([r["music"] >= 0.3 for r in timeline])) if timeline else None
    speech_share = float(np.mean([r["speech"] >= 0.3 for r in timeline])) if timeline else None
    return {"tags_top": top, "genre_top": genres, "music_share": r3(music_share),
            "speech_share": r3(speech_share), "timeline_1s": timeline, "sfx_events": events[:120]}


# ----------------------------------------------------------------------------------------- speech

def transcript(d: Path, section, dur: float) -> dict:
    vtts = sorted(d.glob("video*.vtt"), key=lambda p: (".en." not in p.name, "orig" in p.name))
    if not vtts:
        return {"captions": "none"}
    vtt = vtts[0]
    kind = "auto" if any(s in vtt.name for s in ("-orig", ".en-")) else "track"
    cues, lines_out, last = [], [], None
    offset = section[0] if section else 0.0
    ts = re.compile(r"(\d+):(\d+):(\d+)\.(\d+) --> (\d+):(\d+):(\d+)\.(\d+)")
    cur = None
    for raw in vtt.read_text(encoding="utf-8", errors="replace").splitlines():
        m = ts.search(raw)
        if m:
            g = [int(x) for x in m.groups()]
            cur = (g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000 - offset)
            continue
        text = re.sub(r"<[^>]+>", "", raw).strip()
        if not text or cur is None or text.startswith(("WEBVTT", "Kind:", "Language:")):
            continue
        if text == last:
            continue
        last = text
        if section and not (0 <= cur <= dur):
            continue
        lines_out.append((cur, text))
    words = []
    seen = set()
    for t, text in lines_out:  # rolling auto-captions repeat text; keep each (time, line) once
        key = text.lower()
        if key in seen:
            continue
        seen.add(key)
        words.extend((t, w) for w in text.split() if not re.fullmatch(r"\[.*\]", w))
    plain = "\n".join(f"[{t:6.1f}] {text}" for t, text in lines_out)
    (d / "transcript.txt").write_text(plain, encoding="utf-8")
    n = len(words)
    return {"captions": vtt.name, "words": n, "wpm_over_video": r3(n / dur * 60) if dur else None,
            "first_word_s": r3(words[0][0]) if words else None,
            "music_markers": sum("[Music]" in t for _, t in lines_out)}


# ----------------------------------------------------------------------------------------- frames

def grab_frames(video: Path, times: list[float]) -> dict:
    """Sequential decode; returns {t: BGR frame} for the nearest frame to each requested time."""
    import cv2
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    want = {}
    for t in times:
        want.setdefault(max(0, int(round(t * fps))), []).append(t)
    out, i, last_needed = {}, 0, max(want) if want else -1
    while i <= last_needed:
        ok, frame = cap.read()
        if not ok:
            break
        if i in want:
            for t in want[i]:
                out[t] = frame
        i += 1
    cap.release()
    return out


def contact_sheet(frames: list, labels: list[str], path: Path, cols=4, tile_long=380):
    from PIL import Image, ImageDraw, ImageFont
    import cv2
    if not frames:
        return None
    h0, w0 = frames[0].shape[:2]
    if w0 >= h0:
        tw, th = tile_long, int(tile_long * h0 / w0)
    else:
        th, tw = tile_long, int(tile_long * w0 / h0)
    rows = math.ceil(len(frames) / cols)
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * 4, rows * th + (rows + 1) * 4), (40, 40, 40))
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\arial.ttf", 15)
    except OSError:
        font = ImageFont.load_default()
    for k, (fr, lab) in enumerate(zip(frames, labels)):
        img = Image.fromarray(cv2.cvtColor(cv2.resize(fr, (tw, th), interpolation=cv2.INTER_AREA),
                                           cv2.COLOR_BGR2RGB))
        dr = ImageDraw.Draw(img)
        bx = dr.textbbox((0, 0), lab, font=font)
        dr.rectangle([0, th - (bx[3] - bx[1]) - 8, bx[2] - bx[0] + 8, th], fill=(0, 0, 0))
        dr.text((4, th - (bx[3] - bx[1]) - 6), lab, fill=(255, 230, 0), font=font)
        r, c = divmod(k, cols)
        sheet.paste(img, (4 + c * (tw + 4), 4 + r * (th + 4)))
    sheet.save(path, quality=82)
    return path


def make_sheets(video: Path, d: Path, dur: float, shot_bounds: list) -> dict:
    fdir = d / "frames"
    fdir.mkdir(exist_ok=True)
    hook_t = [round(i * 0.25, 2) for i in range(12) if i * 0.25 < dur]
    end_t = [round(max(0, dur - 4 + i * 0.5), 2) for i in range(8)]
    n_tl = 32 if dur > 32 else max(8, int(dur))
    tl_t = [round((i + 0.5) * dur / n_tl, 2) for i in range(n_tl)]
    shots = list(enumerate(shot_bounds, 1))
    if len(shots) > 48:
        step = len(shots) / 48
        shots = [shots[int(i * step)] for i in range(48)]
    shot_t = [round(a + (b - a) * 0.5, 2) for _, (a, b) in shots]
    grabbed = grab_frames(video, sorted(set(hook_t + end_t + tl_t + shot_t)))
    out = {}

    def build(name, times, labels):
        fr = [grabbed[t] for t in times if t in grabbed]
        lb = [l for t, l in zip(times, labels) if t in grabbed]
        paths = []
        for k in range(0, len(fr), 16):
            p = fdir / f"{name}_{k // 16 + 1:02d}.jpg"
            contact_sheet(fr[k:k + 16], lb[k:k + 16], p)
            paths.append(str(p))
        return paths

    out["hook_strip"] = build("hook", hook_t, [f"{t:.2f}s" for t in hook_t])
    out["shot_sheets"] = build("shots", shot_t, [f"#{n} {t:.1f}s" for (n, _), t in zip(shots, shot_t)])
    out["timeline_sheets"] = build("timeline", tl_t, [f"{t:.1f}s" for t in tl_t])
    out["ending_strip"] = build("ending", end_t, [f"{t:.1f}s" for t in end_t])
    if len(shot_bounds) > 48:
        out["note"] = f"{len(shot_bounds)} shots; shot sheets sample 48 evenly"
    return out


# ----------------------------------------------------------------------------------------- commands

def cmd_run(a) -> int:
    """Per-video lock, so two batches working the same manifest never process one video twice."""
    d = vid_dir(a.id)
    d.mkdir(parents=True, exist_ok=True)
    lock = d / ".lock"
    try:
        fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
        os.write(fd, str(os.getpid()).encode())
        os.close(fd)
    except FileExistsError:
        print(f"{a.id}: locked by another run; skipped")
        return 0
    try:
        return _run(a)
    finally:
        lock.unlink(missing_ok=True)


def _run(a) -> int:
    d = vid_dir(a.id)
    section = parse_section(a.section)
    notes: list[str] = []
    res: dict = {"id": a.id, "url": a.url, "section": a.section, "tool_version": TOOL_VERSION,
                 "analysed": time.strftime("%Y-%m-%d"), "notes": notes}
    t0 = time.time()
    video = find_video(d)
    if video is None or a.force:
        if d.exists() and a.force:
            for p in d.glob("video*"):
                p.unlink()
        res["source"] = download(d, a.url, section, a.max_height, notes)
        video = find_video(d)
    elif (d / "info.json").exists():
        res["source"] = json.loads((d / "info.json").read_text(encoding="utf-8"))
    res["video"] = probe(video)
    dur = res["video"]["duration_s"]
    stages = [
        ("active_area", lambda: active_area(video, dur)),
        ("ffmpeg_scene", lambda: ffmpeg_scene(video, dur)),
        ("shots", lambda: shots_adaptive(video, dur)),
    ]
    for name, fn in stages:
        try:
            res[name] = fn()
        except Exception as e:  # keep going; record what failed
            notes.append(f"{name} failed: {e}")
    if res.get("active_area"):
        res["video"].update(res.pop("active_area"))
    scene = res.get("ffmpeg_scene", {})
    frames_scores = scene.pop("_frames", None)
    cuts = [b[0] for b in res.get("shots", {}).get("shot_bounds", [])[1:]]
    if res["video"]["has_audio"]:
        try:
            wav = extract_audio(video, d)
            import soundfile as sf
            import numpy as np
            samples, _ = sf.read(str(wav), dtype="float32")
            if samples.size == 0 or float(np.max(np.abs(samples))) < 1e-4:
                res["audio"] = {"silent_track": True}
                notes.append("audio track present but silent (the video has no sound)")
                raise StopIteration
            res["audio"] = loudness(wav)
            res["audio"]["silent_track"] = False
            try:
                res["audio"].update(beats_and_onsets(wav))
            except Exception as e:
                notes.append(f"beats failed: {e}")
            beats = res["audio"].get("beat_times") or []
            hits = res["audio"].get("hit_times") or []
            # Visual events = cuts + big visual changes + fades, thinned to one per 0.25 s, so one-take
            # motion pieces (no hard cuts) still get a sync measurement.
            visual = []
            for t in sorted(set(cuts) | set(scene.get("visual_change_times", [])) |
                            set(scene.get("fade_black_times", []))):
                if not visual or t - visual[-1] >= 0.25:
                    visual.append(t)
            res["sync"] = {}
            if beats and cuts:
                res["sync"].update({"cuts_vs_beats_100ms": alignment(cuts, beats, 0.10),
                                    "cuts_vs_beats_50ms": alignment(cuts, beats, 0.05),
                                    "cut_beat_phase": phase_concentration(cuts, beats)})
            if beats and visual:
                res["sync"].update({"visual_events_vs_beats_100ms": alignment(visual, beats, 0.10),
                                    "visual_event_beat_phase": phase_concentration(visual, beats)})
            if hits and len(visual) >= 8:
                res["sync"]["hits_vs_visual_events_100ms"] = alignment(hits, visual, 0.10)
            if not a.no_tags:
                try:
                    res["audio"].update(audioset_tags(wav, dur))
                except Exception as e:
                    notes.append(f"audioset tags failed: {e}")
        except StopIteration:
            pass
        except Exception as e:
            notes.append(f"audio failed: {e}")
    try:
        res["speech"] = transcript(d, section, dur)
    except Exception as e:
        notes.append(f"transcript failed: {e}")
    try:
        res["frames"] = make_sheets(video, d, dur, res.get("shots", {}).get("shot_bounds") or [[0, dur]])
    except Exception as e:
        notes.append(f"frames failed: {e}")
    res["elapsed_s"] = round(time.time() - t0, 1)
    (d / "analysis.json").write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
    if frames_scores:
        (d / "scene_scores.json").write_text(json.dumps([[r3(t), r3(s)] for t, s in frames_scores]))
    REPO_ANALYSIS.mkdir(parents=True, exist_ok=True)
    compact = json.loads(json.dumps(res))
    compact.get("source", {}).pop("description", None)
    (REPO_ANALYSIS / f"{a.id}.json").write_text(json.dumps(compact, indent=1, ensure_ascii=False),
                                                encoding="utf-8")
    print(summary_line(res))
    return 0


def summary_line(res: dict) -> str:
    v, s, au, sy = res.get("video", {}), res.get("shots", {}), res.get("audio", {}), res.get("sync", {})
    cb = (sy.get("cuts_vs_beats_100ms") or {})
    return (f"{res['id']}: {v.get('duration_s')}s {v.get('width')}x{v.get('height')} {v.get('aspect')}"
            f"/{v.get('active_aspect')} | shots {s.get('shots')} cuts/min {s.get('cuts_per_min')}"
            f" median {s.get('shot_len_s', {}).get('median')}s | bpm {au.get('tempo_bpm')}"
            f" cut-on-beat {cb.get('on_grid_pct')}% vs {cb.get('chance_pct')}% | LUFS {au.get('lufs_integrated')}"
            f" | genre {[g['label'] for g in au.get('genre_top', [])[:2]]} | notes {len(res.get('notes', []))}"
            f" | {res.get('elapsed_s')}s")


def cmd_strip(a) -> int:
    """Dense frames over a short window plus a per-frame 'speed graph' (mean abs frame difference)."""
    import cv2
    import numpy as np
    from PIL import Image, ImageDraw
    d = vid_dir(a.id)
    video = find_video(d)
    if video is None:
        print("raw video already deleted; re-run `run --force` to fetch it again", file=sys.stderr)
        return 2
    cap = cv2.VideoCapture(str(video))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(fps / a.fps))) if a.fps else 1
    cap.set(cv2.CAP_PROP_POS_MSEC, max(0.0, a.start - 1.0) * 1000)
    frames, labels, diffs, prev = [], [], [], None
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        t = cap.get(cv2.CAP_PROP_POS_MSEC) / 1000 - 1 / fps
        if t < a.start - 1e-3:
            continue
        if t > a.end:
            break
        small = cv2.cvtColor(cv2.resize(fr, (160, int(160 * fr.shape[0] / fr.shape[1]))), cv2.COLOR_BGR2GRAY)
        diffs.append((round(t, 3), float(np.mean(cv2.absdiff(small, prev))) if prev is not None else 0.0))
        prev = small
        if len(diffs) % step == 1 or step == 1:
            frames.append(fr)
            labels.append(f"{t:.3f}s")
    cap.release()
    fdir = d / "frames"
    fdir.mkdir(exist_ok=True)
    tag = f"{a.start:.2f}-{a.end:.2f}"
    sheet = fdir / f"strip_{tag}.jpg"
    contact_sheet(frames[:36], labels[:36], sheet, cols=6, tile_long=300)
    vals = [v for _, v in diffs[1:]] or [0]
    W, H = 30 * len(vals) + 20, 220
    img = Image.new("RGB", (W, H), (20, 20, 20))
    dr = ImageDraw.Draw(img)
    mx = max(vals) or 1
    for k, v in enumerate(vals):
        bh = int(180 * v / mx)
        dr.rectangle([10 + 30 * k, 200 - bh, 10 + 30 * k + 22, 200], fill=(80, 200, 255))
    graph = fdir / f"speed_{tag}.png"
    img.save(graph)
    peak = int(np.argmax(vals))
    out = {"id": a.id, "window": [a.start, a.end], "fps": round(fps, 3), "frames": len(diffs),
           "speed_per_frame": [[t, round(v, 2)] for t, v in diffs[1:]],
           "peak_at_fraction": round(peak / max(1, len(vals) - 1), 2), "strip": str(sheet), "graph": str(graph),
           "hint": "peak near 0 with a long tail = ease-out; centred = ease-in-out; near 1 = ease-in; flat = linear"}
    print(json.dumps(out))
    return 0


def cmd_palette(a) -> int:
    """Dominant colours across ~40 evenly spaced frames (median-cut on downscaled pixels)."""
    from PIL import Image
    import cv2
    d = vid_dir(a.id)
    video = find_video(d)
    if video is None:
        print("raw video already deleted", file=sys.stderr)
        return 2
    dur = probe(video)["duration_s"]
    times = [round((i + 0.5) * dur / 40, 2) for i in range(40)]
    frames = grab_frames(video, times)
    tiles = [Image.fromarray(cv2.cvtColor(cv2.resize(f, (96, 54)), cv2.COLOR_BGR2RGB)) for f in frames.values()]
    canvas = Image.new("RGB", (96, 54 * len(tiles)))
    for k, t in enumerate(tiles):
        canvas.paste(t, (0, 54 * k))
    import colorsys
    n = max(a.k, 16)  # quantise finely, so a small accent isn't merged into the background
    q = canvas.quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()[:n * 3]
    counts = sorted(q.getcolors(), reverse=True)
    total = sum(c for c, _ in counts)
    rows = []
    for c, idx in counts:
        r, g, b = pal[idx * 3:idx * 3 + 3]
        lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
        sat = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)[1]
        rows.append({"hex": f"#{r:02x}{g:02x}{b:02x}", "share": round(c / total, 3), "luminance": round(lum, 2),
                     "saturation": round(sat, 2)})
    dark = sum(r["share"] for r in rows if r["luminance"] < 0.2)
    accents = sorted([r for r in rows if r["share"] >= 0.005 and r["saturation"] >= 0.35 and r["luminance"] > 0.08],
                     key=lambda r: -r["saturation"])[:4]
    print(json.dumps({"id": a.id, "frames_sampled": len(tiles), "dominant": rows[:a.k], "accents": accents,
                      "dark_share": round(dark, 2), "light_share": round(sum(r["share"] for r in rows
                                                                              if r["luminance"] > 0.75), 2)},
                     indent=1))
    return 0


def cmd_frame(a) -> int:
    """One full-resolution still (for reading type, UI detail, logos)."""
    import cv2
    d = vid_dir(a.id)
    video = find_video(d)
    if video is None:
        print("raw video already deleted", file=sys.stderr)
        return 2
    got = grab_frames(video, [a.t])
    if a.t not in got:
        print("time beyond end of video", file=sys.stderr)
        return 2
    out = d / "frames" / f"frame_{a.t:.2f}.jpg"
    out.parent.mkdir(exist_ok=True)
    cv2.imwrite(str(out), got[a.t], [cv2.IMWRITE_JPEG_QUALITY, 90])
    print(str(out))
    return 0


def detect_swaps(video: Path) -> tuple[list[float], float]:
    """Instant edits the global detectors miss (e.g. text cards swapping on a plain background):
    per sampled frame (~24 fps, 160 px wide, grey), the fraction of pixels that changed by > 24 levels;
    an isolated spike (>= 1.5% of pixels and >= 4x its neighbours' median + 1%) is an edit."""
    import cv2
    import numpy as np
    cap = cv2.VideoCapture(str(video))
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step = max(1, int(round(src_fps / 24)))
    prev, fracs, times, i = None, [], [], 0
    while True:
        if not cap.grab():
            break
        if i % step == 0:
            ok, fr = cap.retrieve()
            if ok:
                h, w = fr.shape[:2]
                g = cv2.cvtColor(cv2.resize(fr, (160, max(1, int(160 * h / w))), interpolation=cv2.INTER_AREA),
                                 cv2.COLOR_BGR2GRAY)
                if prev is not None:
                    fracs.append(float((cv2.absdiff(g, prev) > 24).mean()))
                    times.append(i / src_fps)
                prev = g
        i += 1
    cap.release()
    f = np.asarray(fracs)
    out = []
    for k in range(len(f)):
        neigh = np.concatenate([f[max(0, k - 2):k], f[k + 1:k + 3]])
        base = float(np.median(neigh)) if len(neigh) else 0.0
        if f[k] >= 0.015 and f[k] >= 4 * base + 0.01:
            if not out or times[k] - out[-1] > 0.1:
                out.append(round(times[k], 3))
    return out, src_fps


def cmd_edits(a) -> int:
    """Add an `edits` block (adaptive cuts + instant swaps) and its beat sync to an existing analysis."""
    d = vid_dir(a.id)
    ap = d / "analysis.json"
    video = find_video(d)
    if not ap.exists() or video is None:
        print(f"{a.id}: needs analysis.json and the raw video", file=sys.stderr)
        return 2
    res = json.loads(ap.read_text(encoding="utf-8"))
    dur = res["video"]["duration_s"]
    swaps, _ = detect_swaps(video)
    cuts = [b[0] for b in res.get("shots", {}).get("shot_bounds", [])[1:]]
    merged = []
    for t in sorted(set(r3(c) for c in cuts) | set(swaps)):
        if not merged or t - merged[-1] > 0.15:
            merged.append(t)
    swap_only = [t for t in swaps if all(abs(t - c) > 0.15 for c in cuts)]
    bounds = [0.0] + merged + [dur]
    segs = [b - x for x, b in zip(bounds, bounds[1:]) if b - x > 0.04]
    res["edits"] = {
        "method": "adaptive cuts + instant swaps (isolated pixel-change spikes); dissolves not included",
        "events": len(merged), "per_min": r3(len(merged) / dur * 60) if dur else None,
        "swap_only": len(swap_only), "segment_len_s": {"median": r3(statistics.median(segs)) if segs else None,
                                                     "p10": r3(pct(segs, 0.1)), "p90": r3(pct(segs, 0.9))},
        "first_edit_s": merged[0] if merged else None, "edits_first_5s": sum(t < 5 for t in merged),
        "times": merged, "swap_only_times": swap_only}
    beats = (res.get("audio") or {}).get("beat_times") or []
    if beats and merged:
        res.setdefault("sync", {})
        res["sync"]["edits_vs_beats_100ms"] = alignment(merged, beats, 0.10)
        res["sync"]["edit_beat_phase"] = phase_concentration(merged, beats)
    au = res.get("audio") or {}
    if res["video"].get("has_audio") and "silent_track" not in au and au.get("lufs_integrated") is None:
        wav = d / "audio_32k.wav"
        if wav.exists():
            import soundfile as sf
            import numpy as np
            s, _ = sf.read(str(wav), dtype="float32")
            if s.size == 0 or float(np.max(np.abs(s))) < 1e-4:
                res["audio"] = {"silent_track": True}
                res.setdefault("notes", []).append("audio track present but silent (the video has no sound)")
    ap.write_text(json.dumps(res, indent=1, ensure_ascii=False), encoding="utf-8")
    compact = json.loads(json.dumps(res))
    compact.get("source", {}).pop("description", None)
    (REPO_ANALYSIS / f"{a.id}.json").write_text(json.dumps(compact, indent=1, ensure_ascii=False), encoding="utf-8")
    e = res["edits"]
    print(f"{a.id}: edits {e['events']} ({e['per_min']}/min, {e['swap_only']} swap-only) vs cuts {len(cuts)}; "
          f"median segment {e['segment_len_s']['median']}s; first edit {e['first_edit_s']}")
    return 0


def cmd_digest(a) -> int:
    """Compact, hype-blind summary of one video for the sheet analysts: no view, like or rank numbers
    (so craft ratings are not biased by popularity), and a fraction of the size of analysis.json."""
    d = vid_dir(a.id)
    ap = d / "analysis.json"
    if not ap.exists():
        print(f"{a.id}: no analysis.json", file=sys.stderr)
        return 2
    res = json.loads(ap.read_text(encoding="utf-8"))
    sel = json.loads((REPO / "docs" / "research" / "_work" / "selection.json").read_text(encoding="utf-8"))
    v = next((x for x in sel["videos"] if x["id"] == a.id), {})
    out: list[str] = []
    add = out.append
    vi, sh, e = res.get("video", {}), res.get("shots", {}), res.get("edits")
    sc, au, sy, sp = res.get("ffmpeg_scene", {}), res.get("audio") or {}, res.get("sync") or {}, res.get("speech") or {}
    add(f"# Digest: {a.id}")
    released = v.get("release_date") or ""
    if not released and (d / "info.json").exists():
        up = json.loads((d / "info.json").read_text(encoding="utf-8")).get("upload_date") or ""
        released = f"{up[:4]}-{up[4:6]}-{up[6:]} (upload date)" if len(up) == 8 else ""
    add(f"title: {v.get('title')} | company: {v.get('company')} | product: {v.get('product') or ''} | "
        f"category: {v.get('category')} | format: {v.get('format')} | release_date: {released}")
    add(f"primary_url: {(v.get('urls') or [{}])[0].get('url', res.get('url'))} | section: {v.get('section') or ''}")
    add(f"video: {vi.get('duration_s')} s, {vi.get('width')}x{vi.get('height')}, {vi.get('fps')} fps, "
        f"container {vi.get('aspect')}, active picture {vi.get('active_aspect')}")
    sl = sh.get("shot_len_s") or {}
    add(f"hard cuts: {sh.get('shots')} shots, {sh.get('cuts_per_min')} cuts/min, shot length median {sl.get('median')} "
        f"p10 {sl.get('p10')} p90 {sl.get('p90')} s; first cut {sh.get('first_cut_s')} s; "
        f"cuts in first 5 s: {sh.get('cuts_first_5s')}")
    if e:
        seg = e.get("segment_len_s") or {}
        add(f"instant picture changes (cuts, text swaps, instant UI state changes): {e.get('events')} events, "
            f"{e.get('per_min')}/min, segment median "
            f"{seg.get('median')} s (p10 {seg.get('p10')}, p90 {seg.get('p90')}); first edit {e.get('first_edit_s')} s; "
            f"edits in first 5 s: {e.get('edits_first_5s')}")
        t = e.get("times") or []
        add(f"edit times (s): {t[:70]}" + (f" ... ({len(t) - 70} more)" if len(t) > 70 else ""))
    vc = sc.get("visual_changes_010") or {}
    add(f"visual changes (incl. footage/camera motion): {vc.get('per_min')}/min; fades through black at (s): "
        f"{sc.get('fade_black_times')}; median frame brightness {sc.get('luma_median')} (0-1)")
    act = sc.get("activity_per_s") or []
    peaks = sorted((i for i in range(len(act)) if act[i] is not None), key=lambda i: -act[i])[:8]
    add("activity peaks (second=value): " + ", ".join(f"{i}={act[i]}" for i in sorted(peaks)))
    if au.get("silent_track"):
        add("AUDIO: the track is silent (the video has no sound at all).")
    elif au:
        add(f"audio: {au.get('lufs_integrated')} LUFS, true peak {au.get('true_peak_dbtp')} dBTP; tempo "
            f"{au.get('tempo_bpm')} BPM (librosa; may be half or double); beat regularity CV "
            f"{au.get('beat_regularity_cv')} (<0.05 = steady); beat strength {au.get('beat_strength')} "
            f"(>1.5 = clear pulse); onsets/min {au.get('onsets_per_min')}")
        add(f"music in {round(100 * (au.get('music_share') or 0))}% of seconds, speech in "
            f"{round(100 * (au.get('speech_share') or 0))}%")
        add("AudioSet top tags: " + ", ".join(f"{t['label']} {t['p']}" for t in (au.get("tags_top") or [])[:8]))
        ev = au.get("sfx_events") or []
        add(f"sound-effect-like events ({len(ev)}): " + "; ".join(f"{x['t']}s {x['label']}" for x in ev[:30]))
        add(f"strong audio hits (s): {(au.get('hit_times') or [])[:30]}")
    else:
        add("audio: no audio data")
    for key, label in (("cuts_vs_beats_100ms", "hard cuts"), ("edits_vs_beats_100ms", "edits"),
                       ("visual_events_vs_beats_100ms", "visual events"),
                       ("hits_vs_visual_events_100ms", "audio hits near a visual event")):
        x = sy.get(key)
        if x and "on_grid_pct" in x:
            add(f"sync: {label} within 100 ms of the target: {x['on_grid_pct']}% (chance {x['chance_pct']}%), "
                f"lift {x['lift']}")
    ph = sy.get("edit_beat_phase") or sy.get("cut_beat_phase")
    if ph:
        add(f"sync: edit-to-beat phase lock R={ph['R']}, p={ph['rayleigh_p']}, mean offset {ph['mean_offset_ms']} ms")
    add(f"captions: {sp.get('captions')}; words {sp.get('words')}; wpm {sp.get('wpm_over_video')}; "
        f"first word at {sp.get('first_word_s')} s")
    if (d / "transcript.txt").exists():
        add(f"transcript file: {d / 'transcript.txt'}")
    frames = res.get("frames") or {}
    for k in ("hook_strip", "shot_sheets", "timeline_sheets", "ending_strip"):
        add(f"{k}: " + ", ".join(frames.get(k) or []))
    print("\n".join(out))
    return 0


PACKET_RULES = """# Sheet packet: {id}

You are a motion-design analyst. Write ONE breakdown sheet of this launch video from this packet and the
frame images it lists. The lead correlates many sheets to find which craft patterns matter, so judge the
video, not the brand, and be precise.

## Tool budget (usage is limited: follow exactly)
1. Your next message Reads every image path listed in the Digest under hook_strip, shot_sheets,
   timeline_sheets and ending_strip, all in that one message.
2. Then Write the sheet to `{sheet}`.
3. Then reply in at most 40 words: file written and overall_craft.
No other tools: no scripts, no extra frames, no web, no other files (some hold popularity numbers you must
not see).

## Writing rules
- Follow the template's headings in order. Leave section 2 exactly as it is (filled automatically).
- 600-900 words; tables where they fit. Cite timestamps. Copy measured values from the Digest.
- You cannot hear the video: describe sound only from the Digest's numbers, the transcript and visible cues.
- Never name a typeface, song or artist you are not sure of (give the class). Write "not determinable from
  these frames" rather than guess, especially about easing.
- Tags (section 8): only from the Tags list, comma-separated; new ones on a "Proposed tags:" line.
- Front matter: analyst "sonnet subagent", section "" for a whole video, made_by "unknown" unless the end
  card credits someone. Quotes of on-screen copy or speech stay under 15 words.

## Scorecard anchors (section 10; 1-5, null only if not applicable)
hook (first 3 s): 5 impossible to scroll past, motion or a clear promise within 1 s; 3 competent; 1 static,
logo card or dead time. clarity: 5 a stranger gets what and why within 10 s; 1 unclear. motion: 5 custom
easing, layered choreography, motion carries meaning; 3 standard fades and slides; 1 static or jerky.
product_shown: 5 real product crisp and working; 3 shown plainly; 1 barely (null: nothing to show).
typography: 5 deliberate hierarchy, always legible; 1 unreadable (null: no text). sound: 5 designed to
picture; 3 a music bed; 1 clashing (null: silent). pacing: 5 rhythm with intent; 3 steady; 1 drags or
frantic. ending: 5 memorable sting and clear next step; 3 plain logo card; 1 just stops.
overall_craft 1-10 (10 top-agency showpiece, 6 solid in-house, 3 amateur). style: motion-graphics |
live-action | cg-render | ui-demo | talking-head | keynote | generated | mixed. best_moment_s: seconds.
weakest: 12 words at most.
"""


def cmd_packet(a) -> int:
    """One file with everything an analyst needs, so a sheet costs one read, one image read, one write."""
    import contextlib
    import io
    d = vid_dir(a.id)
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        if cmd_digest(a) != 0:
            return 2
    digest = buf.getvalue()
    template = (REPO / "docs" / "research" / "sheets" / "_TEMPLATE.md").read_text(encoding="utf-8")
    tags = (REPO / "docs" / "research" / "patterns.md").read_text(encoding="utf-8")
    sheet_path = str(REPO / "docs" / "research" / "sheets" / f"{a.id}.md")
    parts = [PACKET_RULES.format(id=a.id, sheet=sheet_path),"\n\n---\n\n## Template\n\n", template,
             "\n\n---\n\n## Tags\n\n", tags.split("\n", 1)[1], "\n\n---\n\n## Digest\n\n", digest]
    tr = d / "transcript.txt"
    if tr.exists():
        lines = tr.read_text(encoding="utf-8").splitlines()
        parts += ["\n## Transcript excerpt\n\n", "\n".join(lines[:60]),
                  f"\n(... {len(lines) - 60} more lines omitted)" if len(lines) > 60 else ""]
    (d / "packet.md").write_text("".join(parts), encoding="utf-8")
    print(f"{a.id}: packet {len(''.join(parts)) // 4} tokens approx")
    return 0


def cmd_cleanup(a) -> int:
    d = vid_dir(a.id)
    freed = 0
    for p in list(d.glob("video.*")) + list(d.glob("audio_*.wav")):
        if p.suffix in (".mp4", ".mkv", ".webm", ".mov", ".wav", ".m4a", ".part"):
            freed += p.stat().st_size
            p.unlink()
    print(f"{a.id}: freed {freed / 1e6:.1f} MB; kept frames, transcript and analysis")
    return 0


def cmd_batch(a) -> int:
    items = json.loads(Path(a.manifest).read_text(encoding="utf-8"))
    log = TMP / f"batch-{time.strftime('%H%M%S')}.log"

    def one(it):
        if (vid_dir(it["id"]) / "analysis.json").exists() and not a.force:
            return f"{it['id']}: already analysed"
        args = [sys.executable, __file__, "run", "--id", it["id"], "--url", it["url"]]
        if it.get("section"):
            args += ["--section", it["section"]]
        p = subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace")
        line = (p.stdout.strip().splitlines() or [""])[-1] if p.returncode == 0 else \
            f"{it['id']}: FAILED {p.stderr.strip()[-300:]}"
        with open(log, "a", encoding="utf-8") as f:
            f.write(line + "\n")
        return line

    with ThreadPoolExecutor(max_workers=a.workers) as ex:
        for line in ex.map(one, items):
            print(line, flush=True)
    print(f"log: {log}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run")
    r.add_argument("--id", required=True)
    r.add_argument("--url", required=True)
    r.add_argument("--section", help="START-END in seconds or mm:ss, for keynote segments")
    r.add_argument("--max-height", type=int, default=720)
    r.add_argument("--force", action="store_true", help="re-download even if the video is present")
    r.add_argument("--no-tags", action="store_true", help="skip the AudioSet tagger")
    s = sub.add_parser("strip")
    s.add_argument("--id", required=True)
    s.add_argument("--start", type=float, required=True)
    s.add_argument("--end", type=float, required=True)
    s.add_argument("--fps", type=float, help="sample rate for the strip (default: every frame)")
    c = sub.add_parser("cleanup")
    c.add_argument("--id", required=True)
    pl = sub.add_parser("palette")
    pl.add_argument("--id", required=True)
    pl.add_argument("--k", type=int, default=8)
    fr = sub.add_parser("frame")
    fr.add_argument("--id", required=True)
    fr.add_argument("--t", type=float, required=True)
    ed = sub.add_parser("edits")
    ed.add_argument("--id", required=True)
    dg = sub.add_parser("digest")
    dg.add_argument("--id", required=True)
    pk = sub.add_parser("packet")
    pk.add_argument("--id", required=True)
    b = sub.add_parser("batch")
    b.add_argument("--manifest", required=True)
    b.add_argument("--workers", type=int, default=2)
    b.add_argument("--force", action="store_true")
    a = ap.parse_args()
    return {"run": cmd_run, "strip": cmd_strip, "cleanup": cmd_cleanup, "batch": cmd_batch,
            "palette": cmd_palette, "frame": cmd_frame, "edits": cmd_edits, "digest": cmd_digest,
            "packet": cmd_packet}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
