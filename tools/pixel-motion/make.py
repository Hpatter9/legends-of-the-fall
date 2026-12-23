"""PIXEL-MOTION: ask for a group's segments, one job each, and keep every job's price (docs/notes/pixel-motion.md).
  python3 tools/pixel-motion/make.py group1 --cap 150 [--only sheet,sheet] [--again sheet/segment,...]
A segment already in raw/ is never asked for again, so a stopped run carries on; `--again` makes one once more with another seed."""
import argparse, importlib, json, os, threading
from concurrent.futures import ThreadPoolExecutor
import run
S = run.S
LEDGER = S + '/spent.json'
def canvas(sheet):
    d = run.L[sheet]; return (d['w'] + 19) // 4 * 4, (d['h'] + 19) // 4 * 4
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('group'); p.add_argument('--cap', type=float, required=True)
    p.add_argument('--only', default=''); p.add_argument('--again', default=''); a = p.parse_args()
    G = importlib.import_module(a.group).GROUP
    spent = json.load(open(LEDGER)) if os.path.exists(LEDGER) else []
    again = set(filter(None, a.again.split(','))); only = set(filter(None, a.only.split(',')))
    jobs = []
    for sheet, g in G.items():
        if only and sheet not in only: continue
        for seg, (first, last, n, words) in g['make'].items():
            key = f'{sheet}/{seg}'
            if again and key not in again: continue
            if not again and os.path.exists(f'{S}/raw/{sheet}.{seg}.png'): continue
            seed = 40 + 7 * sum(e['job'] == key for e in spent)
            jobs.append((key, (f'raw/{sheet}.{seg}', sheet, first, last, *canvas(sheet), n, words, seed)))
    lock = threading.Lock(); held = [0.0]
    dear = max([e['cost'] for e in spent] or [4])   # (what a job may cost, held against the cap while it runs)
    def go(j):
        key, args = j
        with lock:
            if sum(e['cost'] for e in spent) + held[0] + dear > a.cap: return key, 'not asked for: the cap'
            held[0] += dear
        r = run.job(args)
        with lock:
            held[0] -= dear
            u = json.loads(r[4]) if r[1] == 'ok' else {}
            u = u or {}
            cost = float(u.get('generations') or 0)
            if r[1] == 'ok': spent.append({'job': key, 'cost': cost}); json.dump(spent, open(LEDGER, 'w'), indent=0)
            f = f'{S}/raw/{args[0][4:]}.json'
            if os.path.exists(f): os.remove(f)
        return key, r[1:]
    with ThreadPoolExecutor(10) as ex:
        for r in ex.map(go, jobs): print(*r, flush=True)
    print('spent in all', sum(e['cost'] for e in spent))
