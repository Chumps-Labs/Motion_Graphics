# source env.sh: the environment every benchmark run uses (temp files on D:, telemetry off).
export BENCH_CHROME="$(cygpath -w ~)"'\.cache\hyperframes\chrome\chrome-headless-shell\win64-158.0.8127.107\chrome-headless-shell-win64\chrome-headless-shell.exe'
export DO_NOT_TRACK=1 HYPERFRAMES_NO_TELEMETRY=1 TEMP='D:\MotionSaaS\tmp' TMP='D:\MotionSaaS\tmp' PYTHONIOENCODING=utf-8
PY=/d/MotionSaaS/cache/venv-research/Scripts/python.exe
W=D:/MotionSaaS/tmp/engine-test; O=$W/out; B=$(cygpath -m "$PWD")
HF="node node_modules/hyperframes/bin/hyperframes.mjs"; REM="node node_modules/@remotion/cli/remotion-cli.js"
