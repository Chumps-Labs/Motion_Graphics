# Interleaved repeats so thermal drift hits every engine equally. bash repeat.sh
source env.sh
REMO="$REM render hosts/remotion/index.tsx scene"; RF="--gl=angle --crf=16 --jpeg-quality=95 --color-space=bt709"
for r in 1 2 3; do
 $PY run.py own-w6-$r $B node hosts/own/render.mjs $O/own.mp4 --workers 6
 $PY run.py hf-auto-$r $B $HF render $W/html -o $O/hf.mp4
 $PY run.py remotion-c8-$r $B $REMO $O/remotion.mp4 $RF --concurrency=8
done
for w in 1 3 8 10; do $PY run.py own-w$w $B node hosts/own/render.mjs $O/own_w.mp4 --workers $w; done
for w in 1 3 8; do $PY run.py hf-w$w $B $HF render $W/html -o $O/hf_w.mp4 --workers $w; done
for w in 1 4 12; do $PY run.py remotion-c$w $B $REMO $O/remotion_w.mp4 $RF --concurrency=$w; done
$PY run.py own-png-w6 $B node hosts/own/render.mjs $O/own_png.mp4 --workers 6 --png
$PY run.py own-blur8-w6 $B node hosts/own/render.mjs $O/own_blur8.mp4 --workers 6 --blur 8
$PY run.py remotion-blur8-c8 $B $REMO $O/remotion_blur8.mp4 $RF --concurrency=8 --props='{"blur":8}'
$PY run.py own-soft-w6 $B node hosts/own/render.mjs $O/own_soft.mp4 --workers 6 --gl swiftshader
$PY run.py hf-soft $B $HF render $W/html -o $O/hf_soft.mp4 --no-browser-gpu
$PY run.py remotion-soft-c8 $B $REMO $O/remotion_soft.mp4 --crf=16 --jpeg-quality=95 --color-space=bt709 --concurrency=8 --gl=swangle
