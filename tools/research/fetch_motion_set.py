"""The short, craft-led research films for measuring motion (M5.5 T1), fetched again at 720p and measured.

Downloaded with the owner's OK (2026-12-15), for research only: each video stays in D:\\MotionSaaS\\research\\videos\\<id>
and is deleted after it is measured unless --keep is given; motion.json stays.

    venv-research/Scripts/python tools/research/fetch_motion_set.py [--keep]
"""
import json, os, subprocess, sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
VIDEOS = Path('D:/MotionSaaS/research/videos')
CACHE = Path('D:/MotionSaaS/cache')
YTDLP = CACHE / 'venv-research' / 'Scripts' / 'yt-dlp.exe'
PY = CACHE / 'venv-research' / 'Scripts' / 'python.exe'

# Product films, motion-design films and launch films with little speech: where motion carries the film.
MOTION_SET = [
    'apple-airpods-pro-3-2025', 'apple-airpods-max-2-2026', 'apple-iphone-17-pro-2025', 'apple-hello-macbook-neo-2026',
    'oura-ring-4-2024', 'nothing-phone-1-2022', 'nothing-phone-3-2025', 'teenage-engineering-op-1-field-2022',
    'notion-notion-3-0-agents-2025', 'linear-linear-agent-2026', 'linear-releases-2025', 'framer-framer-3-0-2026',
    'lovable-lovable-2-0-2025', 'lovable-growth-tools-2026', 'the-browser-company-arc-1-0-2023',
    'the-browser-company-arc-max-2023', 'the-browser-company-dia-2025', 'raycast-raycast-focus-2025',
    'openai-gpt-5-launch-2025', 'anthropic-keep-thinking-brand-2025', 'screen-studio-4-0-2026',
    'github-copilot-coding-agent-2025', 'pika-1-0-idea-to-video-2023', 'superlist-1-0', 'meta-ray-ban-collection-2023',
    'google-gemini-era-io-2024', 'tesla-cybercab-the-future-is-autonomous-2024', 'spec-linear-concept-kroma',
    'spec-linear-launch-film-bhaskar', 'dji-osmo-pocket-3-2023', 'attio-ask-attio-2026', 'vercel-v0-generative-ui-2023',
]


def main():
    keep = '--keep' in sys.argv
    corpus = {v['id']: v for v in json.load(open(REPO / 'docs/research/corpus.json', encoding='utf-8'))['videos']}
    env = {**os.environ, 'TEMP': 'D:\\MotionSaaS\\tmp', 'TMP': 'D:\\MotionSaaS\\tmp', 'UV_CACHE_DIR': str(CACHE / 'uv'), 'PIP_CACHE_DIR': str(CACHE / 'pip')}
    done, failed = [], []
    for id in MOTION_SET:
        d = VIDEOS / id
        if (d / 'motion.json').exists():
            done.append(id); print(id, 'measured already', flush=True); continue
        url = next((u['url'] for u in corpus[id]['urls'] if u.get('primary')), corpus[id]['urls'][0]['url'])
        video = d / 'video.mp4'
        if not video.exists():
            p = subprocess.run([str(YTDLP), '--cache-dir', str(CACHE / 'yt-dlp'), '--js-runtimes', 'node', '--no-playlist', '--no-progress',
                                '-o', str(d / 'video.%(ext)s'), '-f', 'bv*[height<=720]+ba/b[height<=720]/bv*+ba/b',
                                '-S', 'res:720,vcodec:h264,acodec:m4a', '--merge-output-format', 'mp4', url],
                               capture_output=True, text=True, env=env, timeout=1800)
            if not video.exists():
                failed.append(id); print(id, 'download failed:', p.stderr.strip()[-300:], flush=True); continue
        print(id, f'{video.stat().st_size / 1e6:.1f} MB', flush=True)
        m = subprocess.run([str(PY), str(REPO / 'tools/research/motion.py'), str(d)], capture_output=True, text=True, env=env)
        print(' ', (m.stdout or m.stderr).strip()[-300:], flush=True)
        if (d / 'motion.json').exists():
            done.append(id)
            if not keep:
                video.unlink()
    print(f'measured {len(done)}, failed {len(failed)}: {", ".join(failed)}', flush=True)


if __name__ == '__main__':
    main()
