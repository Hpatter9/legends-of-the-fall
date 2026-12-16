# FIRST-STEPS: one walk-through shows only the steps its run called for (no gold for a third hire, no pair to merge: those steps are
# passed over), so the 393 shots are gathered from several walks: the first walk's shots, then any step it did not reach from the others.
# Each shot is named by the step's place in the guided run (src/firstStepsRules.ts), and the contact sheet is made again.
#   python3 tools/first-steps/combine.py docs/samples/first-steps <other walk's OUT> [...]
import json
import os
import re
import shutil
import subprocess
import sys

out, *others = sys.argv[1:]
src = open('src/firstStepsRules.ts', encoding='utf8').read()
# (the run's steps in order, then the loose ones where they come in a run: merge after the hires, Continue apart, then the camp's)
titles = [t.replace("\\'", "'") for t in re.findall(r"^    title: '((?:[^'\\]|\\.)*)',$", src, re.M)]
order = {t: i for i, t in enumerate(titles)}
merge_at = order.get('Spend the spoils', 0) + 0.5
order['Merge a pair'] = merge_at

shots = {}
for folder in [out, *others]:
    path = os.path.join(folder, 'steps.json')
    if not os.path.exists(path):
        continue
    for s in json.load(open(path)):
        if s['title'] not in shots:
            shots[s['title']] = (folder, s)
steps = []
for n, title in enumerate(sorted(shots, key=lambda t: order.get(t, 99)), 1):
    folder, s = shots[title]
    slug = re.sub(r'^-|-$', '', re.sub(r'[^a-z]+', '-', title.lower()))
    name = f'{n:02d}-{slug}-393.jpg'
    if os.path.abspath(os.path.join(folder, s['file'])) != os.path.abspath(os.path.join(out, name)):
        shutil.copyfile(os.path.join(folder, s['file']), os.path.join(out, name + '.tmp'))
    steps.append({**s, 'file': name, 'from': 'first walk' if folder == out else 'another walk'})
for s in steps:
    tmp = os.path.join(out, s['file'] + '.tmp')
    if os.path.exists(tmp):
        os.replace(tmp, os.path.join(out, s['file']))
json.dump(steps, open(os.path.join(out, 'steps.json'), 'w'), indent=2)
subprocess.run(['python3', 'tools/first-steps/contact.py', out], check=True)
print('\n'.join(s['file'] for s in steps))
