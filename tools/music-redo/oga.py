"""MUSIC-REDO: the OpenGameArt search behind music-source/sources.json (docs/notes/music-redo.md).

    OUT=/tmp/music-redo/oga.json python3 tools/music-redo/oga.py [query ...]

Runs each query on OpenGameArt's music (sorted by favourites, 96 a page), then reads every page found: its title, author, licences
(as the page shows them), tags, first line of description, and its audio files. The JSON it writes is what the candidates were chosen
from; only CC0, CC-BY 3.0/4.0 and OGA-BY 3.0 pages were taken (never NC, ND, SA or GPL).
"""
import re, json, subprocess, html, sys, os, time
from concurrent.futures import ThreadPoolExecutor
UA = 'Mozilla/5.0 (game music licence check)'
def get(url):
    for i in range(3):
        r = subprocess.run(['curl', '-s', '-L', '--max-time', '40', '-A', UA, url], capture_output=True)
        if r.returncode == 0 and r.stdout: return r.stdout.decode('utf8', 'replace')
        time.sleep(2)
    return ''
QUERIES = sys.argv[1:] or ['orchestral', 'dark fantasy', 'epic', 'boss', 'battle', 'gothic', 'choir', 'medieval', 'victory', 'defeat', 'fanfare', 'sad', 'requiem', 'ominous', 'dungeon', 'castle', 'town', 'mysterious', 'villain', 'march', 'war', 'tense', 'menu', 'title', 'funeral', 'horror', 'lament', 'heroic', 'tavern', 'jingle']
pages = {}
for q in QUERIES:
    url = 'https://opengameart.org/art-search-advanced?keys=' + q.replace(' ', '+') + '&field_art_type_tid%5B%5D=12&sort_by=count&sort_order=DESC&items_per_page=96'
    h = get(url)
    for href, title in re.findall(r'<a href="(/content/[^"]+)">([^<]+)</a>', h):
        pages.setdefault(href, {'title': html.unescape(title), 'queries': []})['queries'].append(q)
print('pages', len(pages), file=sys.stderr)
def meta(item):
    href, d = item
    h = get('https://opengameart.org' + href)
    lic = re.findall(r"class=['\"]license-name['\"][^>]*>([^<]+)<", h)
    lic = sorted(set(l.strip() for l in lic if l))
    auth = re.search(r'Author:.*?<a href="/users/([^"]+)"[^>]*>([^<]+)</a>', h, re.S)
    sub = re.search(r'field-name-author-submitter.*?<a href="/users/([^"]+)"[^>]*>([^<]+)</a>', h, re.S)
    files = sorted(set(re.findall(r'href="(https://opengameart\.org/sites/default/files/[^"]+\.(?:mp3|ogg|wav|flac|zip))"', h)))
    tags = re.findall(r'href="/art-search-advanced\?field_art_tags_tid=[^"]*">([^<]+)</a>', h)
    desc = re.search(r'field-name-body.*?<p>(.*?)</p>', h, re.S)
    return {'url': 'https://opengameart.org' + href, 'title': d['title'], 'queries': d['queries'], 'licences': lic,
            'author': html.unescape((auth or sub).group(2)) if (auth or sub) else '', 'files': files, 'tags': tags[:20],
            'desc': html.unescape(re.sub('<[^>]+>', '', desc.group(1)))[:300] if desc else ''}
with ThreadPoolExecutor(6) as ex:
    out = list(ex.map(meta, pages.items()))
json.dump(out, open(os.environ.get('OUT', '/tmp/music-redo/oga.json'), 'w'), indent=1)
print('done', len(out), file=sys.stderr)
