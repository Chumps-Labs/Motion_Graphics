# Lossless PNG sequences, each engine twice with different worker counts, to test determinism. bash frames.sh
source env.sh; F=$W/frames; mkdir -p $F
$PY run.py own-seq-a $B node hosts/own/render.mjs $F/own_a --png --workers 6
$PY run.py own-seq-b $B node hosts/own/render.mjs $F/own_b --png --workers 3
$PY run.py own-soft-seq-a $B node hosts/own/render.mjs $F/own_soft_a --png --workers 6 --gl swiftshader
$PY run.py own-soft-seq-b $B node hosts/own/render.mjs $F/own_soft_b --png --workers 3 --gl swiftshader
$PY run.py hf-seq-a $B $HF render $W/html --format png-sequence -o $F/hf_a
$PY run.py hf-seq-b $B $HF render $W/html --format png-sequence -o $F/hf_b --workers 3
$PY run.py remotion-seq-a $B $REM render hosts/remotion/index.tsx scene $F/remotion_a --sequence --image-format=png --gl=angle --concurrency=8
$PY run.py remotion-seq-b $B $REM render hosts/remotion/index.tsx scene $F/remotion_b --sequence --image-format=png --gl=angle --concurrency=4
