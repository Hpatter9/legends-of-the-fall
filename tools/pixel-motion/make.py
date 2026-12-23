"""PIXEL-MOTION: ask for a group's segments, one job each, and keep every job's price (docs/notes/pixel-motion.md).
  python3 tools/pixel-motion/make.py group1 --cap 150 [--only sheet,sheet] [--again sheet/segment,...]
A segment already in raw/ is never asked for again, so a stopped run carries on; `--again` makes one once more with another seed."""
import argparse, importlib, json, os, threading, time
from concurrent.futures import ThreadPoolExecutor
import run
S = run.S
LEDGER = S + '/spent.json'
def canvas(sheet, pad=16):
    d = run.L[sheet]; return (d['w'] + pad + 3) // 4 * 4, (d['h'] + pad + 3) // 4 * 4
def price(sheet, n, pad=16):
    """What a segment costs: one generation for each 65,536 pixels asked for, or part of it."""
    w, h = canvas(sheet, pad); return -(-w * h * n // 65536)
if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('group'); p.add_argument('--cap', type=float, required=True)
    p.add_argument('--only', default=''); p.add_argument('--again', default=''); p.add_argument('--dry', action='store_true'); a = p.parse_args()
    mod = importlib.import_module(a.group); G = mod.GROUP; pad = getattr(mod, 'PAD', 16)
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
            jobs.append((key, (f'raw/{sheet}.{seg}', sheet, first, last, *canvas(sheet, pad), n, words, seed)))
    if a.dry:
        by = {}
        for key, j in jobs: by[key.split('/')[0]] = by.get(key.split('/')[0], 0) + price(j[1], j[6], pad)
        print(by); print(len(by), 'views,', sum(by.values()), 'generations; spent so far', sum(e['cost'] for e in spent)); raise SystemExit
    lock = threading.Lock(); held = [0.0]
    dear = max([e['cost'] for e in spent] or [4])   # (what a job may cost, held against the cap while it runs)
    def go(j):
        key, args = j
        with lock:
            if sum(e['cost'] for e in spent) + held[0] + dear > a.cap: return key, 'not asked for: the cap'
            held[0] += dear
        for _ in range(40):   # (the account takes 20 jobs at once, everyone's together: wait for a place)
            r = run.job(args)
            if r[1] == 'refused' and 'concurrent' in r[2]: time.sleep(6); continue
            break
        with lock:
            held[0] -= dear
            u = json.loads(r[4]) if r[1] == 'ok' else {}
            u = u or {}
            cost = float(u.get('generations') or 0)
            if r[1] == 'ok': spent.append({'job': key, 'cost': cost}); json.dump(spent, open(LEDGER, 'w'), indent=0)
            f = f'{S}/raw/{args[0][4:]}.json'
            if os.path.exists(f): os.remove(f)
        return key, r[1:]
    with ThreadPoolExecutor(14) as ex:
        for r in ex.map(go, jobs): print(*r, flush=True)
    print('spent in all', sum(e['cost'] for e in spent))
