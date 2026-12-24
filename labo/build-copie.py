"""TNR copy : la même appli que TNR Athletics, avec un code préparé pour le téléphone.
Rien n'est réécrit : ce programme prend index.html, déjà construit par build-labo.py, et le range autrement.

  · une petite page d'entrée (index.html), qui s'affiche tout de suite ;
  · le code et le style dans des fichiers à part. Le navigateur garde alors le code déjà traduit d'une ouverture à l'autre
    (il ne le fait pas pour du code écrit dans la page) ;
  · la grande table anglaise à part : chargée seulement si l'on choisit l'anglais ;
  · sans les commentaires, et avec des lettres que le téléphone range deux fois plus serrées ;
  · un gardien (sw.js) qui sert toujours ce que le téléphone a déjà, puis prépare la nouvelle version derrière.

Usage : python -I labo/build-copie.py [dossier cible] [--essai adresse du faux serveur]
Par défaut le dossier voisin « tnr-copy » (son propre dépôt, donc sa propre appli sur le téléphone)."""
import hashlib, json, os, re, shutil, sys

sys.stdout.reconfigure(encoding='utf-8')
LABO = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(LABO)
A = [x for x in sys.argv[1:] if not x.startswith('--')]
ESSAI = sys.argv[sys.argv.index('--essai') + 1] if '--essai' in sys.argv else ''
if ESSAI in A:
    A.remove(ESSAI)
DST = os.path.abspath(A[0]) if A else os.path.join(os.path.dirname(ROOT), 'tnr-copy')
NOM = 'TNR copy'


def rd(*p):
    with open(os.path.join(ROOT, *p), 'rb') as f:
        return f.read().decode('utf-8-sig').replace('\r\n', '\n')


def must(s, a, b, n=1):
    c = s.count(a)
    if c != n:
        raise SystemExit(f'{c} fois au lieu de {n} : {a[:120]!r}')
    return s.replace(a, b)


# ---------------------------------------------------------------- un code plus léger
# Un petit lecteur de JavaScript : il reconnaît les textes, les gabarits `…${…}…`, les expressions /…/ et les commentaires,
# et n'enlève que les commentaires, les lignes vides et les espaces de début et de fin de ligne.
TOK = re.compile(r'''(?P<ws>[ \t\r\n\u00a0\ufeff]+)|(?P<lc>//[^\n]*)|(?P<bc>/\*.*?\*/)|(?P<str>'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")'''
                 r'''|(?P<num>(?:0[xX][0-9a-fA-F]+|(?:\d[\d_]*\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)n?)|(?P<id>[A-Za-z_$\u00aa-\uffff][\w$\u00aa-\uffff]*)|(?P<pp>\+\+|--)|(?P<p>.)''', re.S)
TPL = re.compile(r'(?:[^`\\$]|\\.|\$(?!\{))*', re.S)
RGX = re.compile(r'/(?![*/])(?:[^\\/\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+/[a-z]*')
AVANT = {'return', 'typeof', 'case', 'do', 'else', 'in', 'of', 'instanceof', 'new', 'void', 'delete', 'throw', 'yield', 'await'}


def net(s):
    """Rend le même programme sans commentaires, sans lignes vides ni espaces au bord des lignes. Les textes, les gabarits et les
    expressions ressortent lettre pour lettre ; les retours à la ligne entre deux instructions restent (JavaScript s'en sert)."""
    out, i, n = [], 0, len(s)
    prev, kind = '', ''          # le dernier mot utile et son genre : décide si « / » ouvre une expression ou divise
    par, acc = [], []            # parenthèses ouvertes (le mot juste avant) ; accolades : 't' = ${ d'un gabarit, 'b' = bloc, 'o' = objet
    ferme, blanc = '', ''        # ce qui vient de se fermer ; l'espace en attente : '', ' ' ou un retour à la ligne

    def mot(t):
        nonlocal blanc
        if blanc and out:
            out.append(blanc)
        blanc = ''
        out.append(t)

    def gabarit(i):              # la suite d'un gabarit à partir de i ; rend la position et « ouvert » si ${
        m = TPL.match(s, i)
        out.append(s[i:m.end()])
        i = m.end()
        if s[i] == '`':
            out.append('`')
            return i + 1, False
        out.append('${')
        return i + 2, True

    while i < n:
        c = s[i]
        if c == '`':
            mot('`')
            i, ouvert = gabarit(i + 1)
            if ouvert:
                acc.append('t')
            prev, kind = ('${', 'p') if ouvert else ('`', 'val')
            continue
        if c == '/' and s[i + 1] not in '/*':
            divise = kind == 'val' or kind == 'id' and prev not in AVANT or prev == ')' and ferme != 'if' or prev == ']' or prev == '}' and ferme == 'o'
            if not divise:
                m = RGX.match(s, i)
                if not m:
                    raise SystemExit('expression illisible : ' + s[i:i + 80])
                mot(m.group())
                i = m.end()
                prev, kind = '/', 'val'
                continue
        m = TOK.match(s, i)
        g, t = m.lastgroup, m.group()
        i = m.end()
        if g in ('ws', 'bc'):
            blanc = '\n' if '\n' in t or blanc == '\n' else ' '
            continue
        if g == 'lc':
            continue
        if t == '}' and acc and acc[-1] == 't':
            acc.pop()
            mot('}')
            i, ouvert = gabarit(i)
            if ouvert:
                acc.append('t')
            prev, kind = ('${', 'p') if ouvert else ('`', 'val')
            continue
        mot(t)
        if g in ('str', 'num'):
            prev, kind = t[-1], 'val'
        elif g == 'id':
            kind = 'val' if prev in ('.', '?.') else 'id'
            prev = t
        elif g == 'pp':          # i++ / 2 : le mot d'avant garde son genre
            pass
        else:
            if t == '(':
                par.append(prev if kind == 'id' else '')
            elif t == ')':
                ferme = 'if' if (par.pop() if par else '') in ('if', 'while', 'for', 'with') else 'p'
            elif t == '{':
                # après = ( , : [ ? & | return … : un objet ; sinon un bloc
                acc.append('o' if prev in ('=', '(', ',', ':', '[', '?', '&', '|', '!', '${', '+') or prev in AVANT and kind == 'id' and prev not in ('do', 'else') else 'b')
            elif t == '}':
                ferme = acc.pop() if acc else 'b'
            prev, kind = t, 'p'
    if acc or par:
        raise SystemExit(f'lecture désaccordée : {len(acc)} accolades, {len(par)} parenthèses')
    return ''.join(out) + '\n'


def serre(s, ou):
    """Les lettres hors du premier alphabet (–, …, →, œ) écrites en code : le texte tient alors sur un octet par lettre."""
    for m in re.finditer(r'(\\+)[^\x00-\xff]', s):
        if len(m.group(1)) % 2:
            raise SystemExit(f'{ou} : lettre spéciale après une barre : {s[max(0, m.start() - 30):m.end() + 20]!r}')
    if 'String.raw' in s:
        raise SystemExit(ou + ' : String.raw')
    return re.sub(r'[^\x00-\xff]', lambda m: ''.join('\\u%04x' % u for u in ([ord(m.group())] if ord(m.group()) < 65536 else
                  [0xd800 + (ord(m.group()) - 65536 >> 10), 0xdc00 + (ord(m.group()) - 65536 & 1023)])), s)


def css_net(s):
    s = re.sub(r'''("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^)]*\))|/\*.*?\*/''', lambda m: m.group(1) or '', s, flags=re.S)
    return re.sub(r'\n+', '\n', re.sub(r'[ \t]*\n[ \t]*', '\n', s)).strip('\n') + '\n'


# ---------------------------------------------------------------- les morceaux
h = rd('index.html')
ver = re.search(r'recup-v(\d+)', rd('sw.js')).group(1)
SBURL = re.search(r'<script src="(https://cdn\.jsdelivr\.net/npm/@supabase/[^"]+)"></script>', h).group(1)
i = h.rindex('<script>') + 8
j = h.rindex('</script>')
js = h[i:j]
en = rd('labo', 'one-i18n-en.js')
js = must(js, en, '')                                                    # la table anglaise part à part
js = must(js, 'choisis <b>TNR Athletics</b> : les sauts', f'choisis <b>{NOM}</b> : les sauts')
js = must(js, 'src="labo/clips/', 'src="/recuperation/labo/clips/')          # les petites vidéos des mouvements (40 Mo) restent chez TNR Athletics, à la même adresse
db = rd('supabase-db.js')
css0 = next(m.group(1) for m in re.finditer(r'<style>(.*?)</style>', h[:i], re.S) if len(m.group(1)) > 100000)
brut = {'app': len(js.encode()), 'en': len(en.encode()), 'db': len(db.encode()), 'css': len(css0.encode())}
parts = {'app.js': serre(net(js), 'app'), 'en.js': serre(net(en), 'en'), 'db.js': serre(net(db), 'db'), 'app.css': css_net(css0)}
if re.search(r'[^\x00-\xff]', parts['app.js'] + parts['en.js'] + parts['db.js']):
    raise SystemExit('il reste des lettres larges')

names = {}
files = {}
for k, t in parts.items():
    b = t.encode('utf-8')
    a, ext = k.rsplit('.', 1)
    names[k] = f'{a}.{hashlib.sha256(b).hexdigest()[:10]}.{ext}'
    files[names[k]] = b

# ---------------------------------------------------------------- la page d'entrée
sup = ESSAI or SBURL
page = h[:i - 8]                                                          # jusqu'au grand script
page = page[:page.index('<script src="' + SBURL)]                         # sans les scripts : ils sont remis plus bas
page = must(page, '<style>' + css0 + '</style>', f'<link rel="stylesheet" href="{names["app.css"]}">')
page = re.sub(r'<!--.*?-->', '', page, flags=re.S)
page = must(page, 'content="TNR Athletics"', f'content="{NOM}"', 2)
page = must(page, '<title>TNR Athletics</title>', f'<title>{NOM}</title>')
page = must(page, 'alt="TNR Athletics"><h1 style="margin:0">TNR Athletics</h1>', f'alt="{NOM}"><h1 style="margin:0">{NOM}</h1>')
# Le petit programme de l'écran d'ouverture reste dans la page, sans ses commentaires.
page = re.sub(r'<script>(.*?)</script>', lambda m: '<script>' + net(m.group(1)).strip() + '</script>', page, flags=re.S)
copie = net(rd('labo', 'copie', 'copie.js')).strip()
copie = must(must(copie, '@@NOM@@', NOM), '@@EN@@', names['en.js'])
moi = hashlib.sha256('|'.join([page, copie, *(names[k] for k in sorted(names))]).encode()).hexdigest()[:10]   # le nom de cette page : elle sait ainsi si une plus récente est rangée
copie = must(copie, '@@MOI@@', moi)
page = must(page, '<style>\nbody{margin:0}', ''.join(f'<link rel="preload" href="{u}" as="script">\n' for u in (sup, names['db.js'], names['app.js'])) + '<style>\nbody{margin:0}')
page += f'''<script>{copie}</script>
<script src="{sup}" defer></script>
<script src="{names['db.js']}" defer></script>
<script src="{names['app.js']}" defer></script>
</body>
</html>
'''
page = re.sub(r'\n+', '\n', page)
idx = f'index.{hashlib.sha256(page.encode()).hexdigest()[:10]}.html'
files[idx] = page.encode('utf-8')
files['index.html'] = files[idx]

# ---------------------------------------------------------------- la fiche de l'appli, les icônes, le gardien
man = json.loads(rd('manifest.webmanifest'))
man.update(name=NOM, short_name=NOM, description=man['description'].replace('TNR Athletics', NOM))
man = {'id': './', **man}
files['manifest.webmanifest'] = (json.dumps(man, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
icons = ['icon-192.png', 'icon-256.png', 'icon-512.png', 'icon-maskable-512.png', 'splash-512.png', 'apple-touch-icon.png', 'notif-badge.png']
for k in icons:
    with open(os.path.join(ROOT, k), 'rb') as f:
        files[k] = f.read()
liste = [idx, names['app.css'], names['db.js'], names['app.js'], names['en.js'], sup, 'manifest.webmanifest', 'icon-192.png', 'icon-256.png', 'apple-touch-icon.png']
tout = hashlib.sha256('|'.join(f'{k}:{hashlib.sha256(files[k]).hexdigest()}' for k in sorted(files)).encode()).hexdigest()[:10]
sw = rd('labo', 'copie', 'sw.js')
sw = must(sw, '@@VER@@', f'{ver}-{tout}')
sw = must(sw, "'@@FILES@@'", ', '.join(json.dumps(x) for x in liste))
sw = must(sw, '@@INDEX@@', idx)
sw = must(sw, '@@MOI@@', moi)
files['sw.js'] = sw.encode('utf-8')

# ---------------------------------------------------------------- on écrit
os.makedirs(DST, exist_ok=True)
# Les fichiers de la version d'avant restent un tour de plus : une page ouverte pendant la mise en ligne les demande encore.
vieux = set()
p = os.path.join(DST, 'sw.js')
if os.path.exists(p):
    vieux = set(re.findall(r'"((?:app|en|db|index)\.[0-9a-f]{10}\.(?:js|css|html))"', open(p, encoding='utf-8').read()))
for k in os.listdir(DST):
    if k in ('.git', 'README.md', '.nojekyll') or k in files or k in vieux:
        continue
    q = os.path.join(DST, k)
    if os.path.isdir(q) or not re.fullmatch(r'(app|en|db|index)\.[0-9a-f]{10}\.(js|css|html)', k):
        raise SystemExit('fichier inconnu dans le dossier cible, je ne touche à rien : ' + q)
    os.remove(q)
for k, b in files.items():
    with open(os.path.join(DST, k), 'wb') as f:
        f.write(b)
with open(os.path.join(DST, '.nojekyll'), 'w') as f:
    pass
with open(os.path.join(DST, 'README.md'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(f'# {NOM}\n\nLa même appli que TNR Athletics, avec un code préparé pour le téléphone. Même compte, mêmes données.\n'
            'Tout est fabriqué par `labo/build-copie.py` du dépôt recuperation : ne rien changer à la main ici.\n')

import gzip
z = lambda b: len(gzip.compress(b, 6))
print(f'{NOM} · version {ver}-{tout} · dans {DST}')
for k in ('app.js', 'en.js', 'db.js', 'app.css'):
    b = files[names[k]]
    print(f'  {k:8} {brut[k.split(".")[0] if k != "app.css" else "css"] / 1024:7.0f} Ko -> {len(b) / 1024:6.0f} Ko, {z(b) / 1024:5.0f} Ko sur le réseau')
print(f'  entrée   {len(h.encode()) / 1024:7.0f} Ko -> {len(files["index.html"]) / 1024:6.0f} Ko, {z(files["index.html"]) / 1024:5.0f} Ko sur le réseau (avant : {z(h.encode()) / 1024:.0f} Ko)')
