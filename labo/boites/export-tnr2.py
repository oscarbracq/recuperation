"""Copie TNR Boîtes (labo/boites et labo/corbeille) vers le dépôt à part « TNR Athletics 2 ».
Adresse en ligne : https://oscarbracq.github.io/tnr-athletics-2/ (hors de TNR Athletics, pour que le téléphone
en fasse une appli séparée). Usage : python -I labo/boites/export-tnr2.py [dossier cible]"""
import os, shutil, sys

sys.stdout.reconfigure(encoding='utf-8')
LABO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.dirname(LABO)
DST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(ROOT), 'tnr-athletics-2')
B, C = os.path.join(LABO, 'boites'), os.path.join(LABO, 'corbeille')
NAME, SHORT = 'TNR Athletics 2', 'TNR Athlé 2'
TNR = 'https://oscarbracq.github.io/recuperation/'


def rd(p):
    with open(p, 'rb') as f:
        return f.read().decode('utf-8')


def wr(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f:
        f.write(s.encode('utf-8'))


def sub(s, pairs, where):
    for a, b in pairs:
        if a not in s:
            raise SystemExit(f'introuvable dans {where} : {a!r}')
        s = s.replace(a, b)
    return s


os.makedirs(DST, exist_ok=True)
for n in os.listdir(DST):
    if n in ('.git', '.trf-src'):
        continue
    p = os.path.join(DST, n)
    shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)

skip = {'export-tnr2.py', 'b-core.js', 'b.css', 'index.html', 'sw.js', 'b.webmanifest', 'b-boot.js'}
for n in os.listdir(B):
    if n in skip or n.startswith('.'):
        continue
    p = os.path.join(B, n)
    (shutil.copytree if os.path.isdir(p) else shutil.copy2)(p, os.path.join(DST, n))
shutil.copy2(os.path.join(ROOT, 'supabase-db.js'), os.path.join(DST, 'supabase-db.js'))
os.makedirs(os.path.join(DST, 'corbeille'), exist_ok=True)
for n in os.listdir(C):
    if n not in ('index.html', 'sw.js', 'c.webmanifest'):
        shutil.copy2(os.path.join(C, n), os.path.join(DST, 'corbeille', n))

login = [('../../icon-192.png?v=tnr', 'icon-192.png'), ('../../supabase-db.js?v=68', 'supabase-db.js?v=68')]
wr(os.path.join(DST, 'index.html'), sub(rd(os.path.join(B, 'index.html')), login + [
    ('content="Boîtes"', f'content="{SHORT}"'), ('content="TNR Boîtes"', f'content="{NAME}"'),
    ('<title>TNR Boîtes</title>', f'<title>{NAME}</title>'),
    ('alt="TNR Athletics"><h1 style="margin:0">TNR Athletics</h1>', f'alt="{NAME}"><h1 style="margin:0">{NAME}</h1>')], 'index.html'))
s = rd(os.path.join(B, 'b.webmanifest'))
s = sub(s, [('"name": "TNR Boîtes"', f'"name": "{NAME}"'), ('"short_name": "Boîtes"', f'"short_name": "{SHORT}"')], 'b.webmanifest')
wr(os.path.join(DST, 'b.webmanifest'), s)
wr(os.path.join(DST, 'sw.js'), sub(rd(os.path.join(B, 'sw.js')), [
    ("'boites-v2', LIB = 'boites-lib-1'", "'tnr2-v2', LIB = 'tnr2-lib-1'"), ("k.startsWith('boites-')", "k.startsWith('tnr2-')"),
    ("'../../supabase-db.js?v=68'", "'supabase-db.js?v=68'"),
    ("u.pathname.includes('/labo/boites/') || u.pathname.endsWith('/supabase-db.js') || u.pathname.endsWith('/icon-192.png')",
     "u.pathname.startsWith('/tnr-athletics-2/') && !u.pathname.startsWith('/tnr-athletics-2/corbeille/')")], 'sw.js'))
wr(os.path.join(DST, 'b-boot.js'), sub(rd(os.path.join(B, 'b-boot.js')), [
    ('href="../corbeille/${TEST', 'href="corbeille/${TEST'),
    ('href="../../"><span class="ic">', f'href="{TNR}"><span class="ic">'),
    ('href="../boites/${TEST ? \'?test=1\' : \'\'}" style="text-decoration:none">TNR Boîtes', 'href="./${TEST ? \'?test=1\' : \'\'}" style="text-decoration:none">' + NAME),
    ('href="../boites/${TEST ? \'?test=1\' : \'\'}">Retour', 'href="./${TEST ? \'?test=1\' : \'\'}">Retour'),
    ("location.href = '../boites/' +", "location.href = './' +"),
    ("register('../corbeille/sw.js', {scope: '../corbeille/'})", "register('corbeille/sw.js', {scope: 'corbeille/'})")], 'b-boot.js'))
wr(os.path.join(DST, 'corbeille', 'index.html'), sub(rd(os.path.join(C, 'index.html')), login + [
    ('<base href="../boites/">', '<base href="../">'), ('content="TNR Corbeille"', 'content="TNR Athletics 2 · Corbeille"'), ('<title>TNR Corbeille</title>', '<title>TNR Athletics 2 · Corbeille</title>'), ('alt="TNR Athletics"><h1 style="margin:0">TNR Athletics</h1>', 'alt="TNR Athletics 2"><h1 style="margin:0">TNR Athletics 2</h1>'), ('href="../corbeille/c.webmanifest"', 'href="corbeille/c.webmanifest"'),
    ('href="../corbeille/icon-192.png"', 'href="corbeille/icon-192.png"'), ('href="../corbeille/icon-180.png"', 'href="corbeille/icon-180.png"')], 'corbeille'))
wr(os.path.join(DST, 'corbeille', 'c.webmanifest'), sub(rd(os.path.join(C, 'c.webmanifest')), [
    ('"name": "TNR Corbeille"', '"name": "TNR Athletics 2 · Corbeille"'), ('TNR Boîtes', NAME)], 'c.webmanifest'))
wr(os.path.join(DST, 'corbeille', 'sw.js'), sub(rd(os.path.join(C, 'sw.js')), [
    ('`../boites/b-${f}', '`../b-${f}'), ("'../boites/b.css?v=2'", "'../b.css?v=2'"), ("'../boites/wu.json?v=1'", "'../wu.json?v=1'"),
    ("'../../supabase-db.js?v=68'", "'../supabase-db.js?v=68'"),
    ("u.pathname.includes('/labo/corbeille/') || u.pathname.includes('/labo/boites/') || u.pathname.endsWith('/supabase-db.js') || u.pathname.endsWith('/icon-192.png')",
     "u.pathname.startsWith('/tnr-athletics-2/')")], 'corbeille sw.js'))
wr(os.path.join(DST, 'b-core.js'), sub(rd(os.path.join(B, 'b-core.js')), [('const ESSAI_DEF = false;', 'const ESSAI_DEF = true;')], 'b-core.js'))
css = rd(os.path.join(B, 'b.css'))
if css.count('url(../../icon-192.png?v=tnr)') != 2:
    raise SystemExit('b.css : logo introuvable')
wr(os.path.join(DST, 'b.css'), css.replace('url(../../icon-192.png?v=tnr)', 'url(icon-192.png)'))
wr(os.path.join(DST, 'README.md'), f'# {NAME}\n\nLa nouvelle appli en 4 boîtes (Bilan, Terrain, Assiette, Récup), à côté de TNR Athletics qui ne change pas.\n'
   f'Même compte et mêmes données. Source : dépôt recuperation, dossiers labo/boites et labo/corbeille, copiés par labo/boites/export-tnr2.py.\n')
wr(os.path.join(DST, '.gitignore'), '.trf-src/\n')
left = [p for p in (os.path.join(r, f) for r, _, fs in os.walk(DST) if '.git' not in r for f in fs)
        if p.endswith(('.js', '.html', '.webmanifest')) and (('labo/' in rd(p) and not p.endswith('.js')) or '../boites' in rd(p) or '../../' in rd(p))]
print('copié dans', DST, '| chemins restants à vérifier :', left or 'aucun')
