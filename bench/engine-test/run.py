"""Time one command and record the peak memory of its whole process tree. Appends one JSON line to results.jsonl.
python run.py <label> <cwd> <cmd...>"""
import json, subprocess, sys, time, threading, psutil
from pathlib import Path
label, cwd, cmd = sys.argv[1], sys.argv[2], sys.argv[3:]
OUT = Path('D:/MotionSaaS/tmp/engine-test'); log = OUT / 'logs'; log.mkdir(parents=True, exist_ok=True)
peak = {'ws': 0, 'gpu': 0}; stop = threading.Event()
t0 = time.perf_counter()
with open(log / f'{label}.txt', 'w', encoding='utf-8') as f:
    p = subprocess.Popen(cmd, cwd=cwd, stdout=f, stderr=subprocess.STDOUT, shell=False)
    def watch():
        while not stop.is_set():
            tot = 0
            try: procs = [psutil.Process(p.pid), *psutil.Process(p.pid).children(recursive=True)]
            except psutil.Error: break
            for q in procs:
                try: tot += q.memory_info().private
                except psutil.Error: pass
            peak['ws'] = max(peak['ws'], tot); stop.wait(.5)
    th = threading.Thread(target=watch); th.start(); rc = p.wait(); stop.set(); th.join()
row = {'label': label, 'rc': rc, 'seconds': round(time.perf_counter() - t0, 2), 'peak_private_gb': round(peak['ws'] / 2**30, 2)}
with open(OUT / 'results.jsonl', 'a') as f: f.write(json.dumps(row) + '\n')
print(row)
