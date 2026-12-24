"""TNR Athletics, version légère : la page que le téléphone et l'ordinateur ouvrent, avec un code préparé pour s'ouvrir vite.
Rien n'est réécrit : ce programme prend la page complète construite par build-labo.py (labo/entiere.html) et la range autrement.

  · une petite page d'entrée (index.html), qui s'affiche tout de suite ;
  · le code et le style dans des fichiers à part. Le navigateur garde alors le code déjà traduit d'une ouverture à l'autre
    (il ne le fait pas pour du code écrit dans la page) ;
  · la grande table anglaise à part : chargée seulement si l'on choisit l'anglais ;
  · sans les commentaires, et avec des lettres que le téléphone range deux fois plus serrées ;
  · un gardien (sw.js, fait à partir de labo/leger/gardien.js) qui sert toujours ce que le téléphone a déjà, puis prépare la nouvelle
    version derrière. Le numéro de version est celui écrit dans sw.js (recup-vN) : le changer là, puis reconstruire.

Usage : python -I labo/build-leger.py [dossier] [--essai adresse du faux serveur]
Lancé tout seul à la fin de build-labo.py : il écrit alors à la racine du dépôt. Avec un dossier : une version à part, pour les essais."""
import hashlib, json, os, re, subprocess, sys

sys.stdout.reconfigure(encoding='utf-8')
LABO = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(LABO)
A = [x for x in sys.argv[1:] if not x.startswith('--')]
ESSAI = sys.argv[sys.argv.index('--essai') + 1] if '--essai' in sys.argv else ''
if ESSAI in A:
    A.remove(ESSAI)
DST = os.path.abspath(A[0]) if A else ROOT
ICI = DST == ROOT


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
h = rd('labo', 'entiere.html')
ver = re.search(r'recup-v(\d+)', rd('sw.js')).group(1)
SBURL = re.search(r'<script src="(https://cdn\.jsdelivr\.net/npm/@supabase/[^"]+)"></script>', h).group(1)
i = h.rindex('<script>') + 8
j = h.rindex('</script>')
js = h[i:j]
en = rd('labo', 'one-i18n-en.js')
js = must(js, en, '')                                                    # la table anglaise part à part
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
page = must(page, '<style>' + css0 + '</style>', f'<link rel="stylesheet" href="{names["app.css"]}" data-app>')
page = re.sub(r'<!--.*?-->', '', page, flags=re.S)
# Le petit programme de l'écran d'ouverture reste dans la page, sans ses commentaires.
page = re.sub(r'<script>(.*?)</script>', lambda m: '<script>' + net(m.group(1)).strip() + '</script>', page, flags=re.S)
entree = must(net(rd('labo', 'leger', 'leger.js')).strip(), '@@EN@@', names['en.js'])
moi = hashlib.sha256('|'.join([page, entree, *(names[k] for k in sorted(names))]).encode()).hexdigest()[:10]   # le nom de cette page : elle sait ainsi si une plus récente est rangée
entree = must(entree, '@@MOI@@', moi)
page = must(page, '<style>\nbody{margin:0}', ''.join(f'<link rel="preload" href="{u}" as="script">\n' for u in (sup, names['db.js'], names['app.js'])) + '<style>\nbody{margin:0}')
page += f'''<script>{entree}</script>
<script src="{sup}" defer data-app></script>
<script src="{names['db.js']}" defer data-app></script>
<script src="{names['app.js']}" defer data-app></script>
</body>
</html>
'''
page = re.sub(r'\n+', '\n', page)
idx = f'index.{hashlib.sha256(page.encode()).hexdigest()[:10]}.html'
files[idx] = page.encode('utf-8')
files['index.html'] = files[idx]

# ---------------------------------------------------------------- la fiche de l'appli, les icônes (les mêmes, au même endroit), le gardien
fixes = {'manifest.webmanifest': rd('manifest.webmanifest').encode('utf-8')}
for k in ['icon-192.png', 'icon-256.png', 'icon-512.png', 'icon-maskable-512.png', 'splash-512.png', 'apple-touch-icon.png', 'notif-badge.png', 'notif-matin.png', 'notif-soir.png']:
    with open(os.path.join(ROOT, k), 'rb') as f:
        fixes[k] = f.read()
liste = [idx, names['app.css'], names['db.js'], names['app.js'], names['en.js'], sup, 'manifest.webmanifest', 'icon-192.png', 'icon-256.png', 'apple-touch-icon.png']
tous = {**files, **fixes}
tout = hashlib.sha256('|'.join(f'{k}:{hashlib.sha256(tous[k]).hexdigest()}' for k in sorted(tous)).encode()).hexdigest()[:10]
sw = rd('labo', 'leger', 'gardien.js')
sw = must(sw, '@@VER@@', f'{ver}-{tout}')
sw = must(sw, "'@@FILES@@'", ', '.join(json.dumps(x) for x in liste))
sw = must(sw, '@@INDEX@@', idx)
sw = must(sw, '@@MOI@@', moi)
files['sw.js'] = sw.encode('utf-8')

# ---------------------------------------------------------------- on écrit
NOMS = r'(?:app|en|db|index)\.[0-9a-f]{10}\.(?:js|css|html)'


def en_ligne():
    """Les fichiers de la version en ligne en ce moment : ils restent un tour de plus, une page ouverte pendant la mise en ligne les demande encore."""
    if ICI:
        try:
            r = subprocess.run(['git', '-C', ROOT, 'show', 'origin/main:sw.js'], capture_output=True)
            if r.returncode == 0:
                return set(re.findall('"(' + NOMS + ')"', r.stdout.decode('utf-8')))
        except OSError:
            pass
    p = os.path.join(DST, 'sw.js')
    return set(re.findall('"(' + NOMS + ')"', open(p, encoding='utf-8').read())) if os.path.exists(p) else set()


os.makedirs(DST, exist_ok=True)
garde = en_ligne()
for k in os.listdir(DST):                                                 # les fichiers à empreinte des essais d'avant s'en vont ; tout le reste ne se touche pas
    if re.fullmatch(NOMS, k) and k not in files and k not in garde:
        os.remove(os.path.join(DST, k))
for k, b in (files if ICI else {**files, **fixes}).items():
    with open(os.path.join(DST, k), 'wb') as f:
        f.write(b)

import gzip
z = lambda b: len(gzip.compress(b, 6))
print(f'version légère · {ver}-{tout} · dans {DST}')
for k in ('app.js', 'en.js', 'db.js', 'app.css'):
    b = files[names[k]]
    print(f'  {k:8} {brut[k.split(".")[0] if k != "app.css" else "css"] / 1024:7.0f} Ko -> {len(b) / 1024:6.0f} Ko, {z(b) / 1024:5.0f} Ko sur le réseau')
print(f'  entrée   {len(h.encode()) / 1024:7.0f} Ko -> {len(files["index.html"]) / 1024:6.0f} Ko, {z(files["index.html"]) / 1024:5.0f} Ko sur le réseau (avant : {z(h.encode()) / 1024:.0f} Ko)')
