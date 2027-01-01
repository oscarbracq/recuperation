# Builds the two apps from the same page (sprint-lab.html):
#   · labo/entiere.html (the real app, phone and computer) = the page + labo/one.css + labo/one.js: floating glass bars,
#     T/N/R switch, Accueil, animations, opening where the letters fly into place. Never published: labo/build-leger.py turns it into
#     the light version that is (index.html, app.*.js, db.*.js, en.*.js, app.*.css, index.*.html, sw.js, all at the root);
#   · labo/classique.html = the classic page (the app as it was before the switch), kept to reach what only it still has;
#   · labo/essai.html = TNR Lab (the real app in a sandbox). labo/index.html is the family app (TNR Famille, labo/fam*.js),
#     written by hand, not built here.
# Both read and write the real account (no sandbox any more).
# Run from the app folder:  python -I labo/build-labo.py
import os, re, shutil, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
src = open('sprint-lab.html', encoding='utf-8', newline='').read()
css = open('labo/one.css', encoding='utf-8').read() + chr(10) + open('labo/one-plate.css', encoding='utf-8').read()
js = open('labo/one.js', encoding='utf-8').read() + chr(10) + open('labo/one-actus.js', encoding='utf-8').read() + chr(10) + open('labo/body3-data.js', encoding='utf-8').read() + chr(10) + open('labo/one-body.js', encoding='utf-8').read() + chr(10) + open('labo/one-week.js', encoding='utf-8').read() + chr(10) + open('labo/one-react.js', encoding='utf-8').read() + chr(10) + open('labo/one-pose.js', encoding='utf-8').read() + chr(10) + open('labo/one-onbg.js', encoding='utf-8').read() + chr(10) + open('labo/one-ptable.js', encoding='utf-8').read() + chr(10) + open('labo/one-coach.js', encoding='utf-8').read() + chr(10) + open('labo/one-baroga.js', encoding='utf-8').read() + chr(10) + open('labo/one-adapt.js', encoding='utf-8').read() + chr(10) + open('labo/one-charts.js', encoding='utf-8').read() + chr(10) + open('labo/one-form.js', encoding='utf-8').read() + chr(10) + open('labo/one-live.js', encoding='utf-8').read() + chr(10) + open('labo/one-cap.js', encoding='utf-8').read() + chr(10) + open('labo/one-video.js', encoding='utf-8').read() + chr(10) + open('labo/one-saut.js', encoding='utf-8').read() + chr(10) + open('labo/one-analyse.js', encoding='utf-8').read() + chr(10) + open('labo/one-coachsp.js', encoding='utf-8').read() + chr(10) + open('labo/one-fiab.js', encoding='utf-8').read() + chr(10) + open('labo/one-hexa.js', encoding='utf-8').read() + chr(10) + open('labo/one-niveau.js', encoding='utf-8').read() + chr(10) + open('labo/one-settings.js', encoding='utf-8').read() + chr(10) + open('labo/one-mental.js', encoding='utf-8').read() + chr(10) + open('labo/one-bilan.js', encoding='utf-8').read() + chr(10) + open('labo/one-mprep.js', encoding='utf-8').read() + chr(10) + open('labo/one-vid2.js', encoding='utf-8').read() + chr(10) + open('labo/one-bar.js', encoding='utf-8').read() + chr(10) + open('labo/one-v195.js', encoding='utf-8').read() + chr(10) + open('labo/one-mig.js', encoding='utf-8').read() + chr(10) + open('labo/one-v200.js', encoding='utf-8').read() + chr(10) + open('labo/one-v203.js', encoding='utf-8').read() + chr(10) + open('labo/one-v205.js', encoding='utf-8').read() + chr(10) + open('labo/one-v206.js', encoding='utf-8').read() + chr(10) + open('labo/one-v210.js', encoding='utf-8').read() + chr(10) + open('labo/one-v219.js', encoding='utf-8').read() + chr(10) + open('labo/one-v220.js', encoding='utf-8').read() + chr(10) + open('labo/one-flash.js', encoding='utf-8').read() + chr(10) + open('labo/one-exvid.js', encoding='utf-8').read() + chr(10) + open('labo/one-tvid.js', encoding='utf-8').read() + chr(10) + open('labo/one-outils.js', encoding='utf-8').read() + chr(10) + open('labo/one-note.js', encoding='utf-8').read() + chr(10) + open('labo/one-mots.js', encoding='utf-8').read() + chr(10) + open('labo/one-point.js', encoding='utf-8').read() + chr(10) + open('labo/one-cellule.js', encoding='utf-8').read() + chr(10) + open('labo/one-rm.js', encoding='utf-8').read() + chr(10) + open('labo/one-max.js', encoding='utf-8').read() + chr(10) + open('labo/one-mvid.js', encoding='utf-8').read() + chr(10) + open('labo/one-mob.js', encoding='utf-8').read() + chr(10) + open('labo/one-repas.js', encoding='utf-8').read() + chr(10) + open('labo/one-plate.js', encoding='utf-8').read() + chr(10) + open('labo/one-jours.js', encoding='utf-8').read() + chr(10) + open('labo/one-reeq.js', encoding='utf-8').read() + chr(10) + open('labo/one-tests.js', encoding='utf-8').read() + chr(10) + open('labo/one-testex.js', encoding='utf-8').read() + chr(10) + open('labo/one-course.js', encoding='utf-8').read() + chr(10) + open('labo/one-crsmenu.js', encoding='utf-8').read() + chr(10) + open('labo/one-sp4.js', encoding='utf-8').read() + chr(10) + open('labo/one-bouge.js', encoding='utf-8').read() + chr(10) + open('labo/one-filmer.js', encoding='utf-8').read() + chr(10) + open('labo/one-filieres.js', encoding='utf-8').read() + chr(10) + open('labo/one-batteries.js', encoding='utf-8').read() + chr(10) + open('labo/one-montre.js', encoding='utf-8').read() + chr(10) + open('labo/one-vsea.js', encoding='utf-8').read() + chr(10) + open('labo/one-chrono.js', encoding='utf-8').read() + chr(10) + open('labo/one-reussite.js', encoding='utf-8').read() + chr(10) + open('labo/one-accueil.js', encoding='utf-8').read() + chr(10) + open('labo/one-rappels.js', encoding='utf-8').read() + chr(10) + open('labo/one-prepa.js', encoding='utf-8').read() + chr(10) + open('labo/one-haut.js', encoding='utf-8').read() + chr(10) + open('labo/one-quest.js', encoding='utf-8').read() + chr(10) + open('labo/one-douleur.js', encoding='utf-8').read() + chr(10) + open('labo/one-ouvre.js', encoding='utf-8').read() + chr(10) + open('labo/one-gear.js', encoding='utf-8').read() + chr(10) + open('labo/one-frise.js', encoding='utf-8').read() + chr(10) + open('labo/one-info.js', encoding='utf-8').read() + chr(10) + open('labo/one-i18n-en.js', encoding='utf-8').read() + chr(10) + open('labo/one-i18n.js', encoding='utf-8').read() + chr(10) + open('labo/one-fast.js', encoding='utf-8').read()
# La page connaît sa version (celle de sw.js) : one-settings.js s'en sert pour se mettre à jour toute seule.
js = js.replace('@@VER@@', re.search(r'recup-v(\d+)', open('sw.js', encoding='utf-8').read()).group(1), 1); assert '@@VER@@' not in js
ps = ['powershell', '-ExecutionPolicy', 'Bypass', '-File', 'build.ps1', '-Source']

def must(h, o, n, cnt=None):
    c = h.count(o); assert c >= 1 and (cnt is None or c == cnt), (c, o); return h.replace(o, n)

# 1) The classic page, moved to labo/ (same account, no install, no service worker).
subprocess.run(ps + ['sprint-lab.html'], check=True)
h = open('index.html', encoding='utf-8').read()
h = must(h, '<link rel="manifest" href="manifest.webmanifest">', '')
h = must(h, 'src="icon-192.png', 'src="../icon-192.png')
h = must(h, 'href="icon-192.png', 'href="../icon-192.png')
h = must(h, 'href="apple-touch-icon.png', 'href="../apple-touch-icon.png')
h = must(h, '<script src="supabase-db.js', '<script src="../supabase-db.js')
h = re.sub(r"<script>if \('serviceWorker' in navigator\) \{.*?\}</script>", '', h, count=1, flags=re.S)
assert "navigator.serviceWorker.register('sw.js')" not in h
h = must(h, '<meta name="apple-mobile-web-app-title" content="TNR Athletics">', '<meta name="apple-mobile-web-app-title" content="TNR Classique"><title>TNR Classique</title>')
open('labo/classique.html', 'w', encoding='utf-8', newline='').write(h)

# 2) The real app: the same page dressed by one.css / one.js.
i = src.index('</style>'); s2 = src[:i] + css + src[i:]
j = s2.rindex('</script>'); s2 = s2[:j] + '\n' + js + '\n' + s2[j:]
open('labo/app-src.html', 'w', encoding='utf-8', newline='').write(s2)
subprocess.run(ps + ['labo/app-src.html'], check=True)
os.remove('labo/app-src.html')
h = open('index.html', encoding='utf-8').read()
# Opening: the T, N and R of the logo fly into their places (labo/one.js, ONE_SPLASH) instead of the zoom into the N.
HID = "    if (document.hidden) { el.remove(); bars(); return; }" + chr(10)
h = must(h, HID, HID + "    if (window.ONE_SPLASH && window.ONE_SPLASH(el, svg, bars)) return;" + chr(10), 1)
assert "navigator.serviceWorker.register('sw.js')" in h and 'labSandbox' not in h
open('index.html', 'w', encoding='utf-8', newline='').write(h)
# 3) TNR Lab (labo/essai.html): the real app, exactly, to try things on the phone's browser. It reads the real account
#    but every write stays on this phone (labo/nx-head.js, labSandbox): sessions, menus, questionnaires made here never
#    reach the account nor the real app. No sync, no notification, no install, no service worker. The colour tests
#    (labo/da.css, labo/da.js) stay one tap away.
L = h
L = must(L, '<link rel="manifest" href="manifest.webmanifest">', '')
L = must(L, 'src="icon-192.png', 'src="../icon-192.png')
L = must(L, 'href="icon-192.png', 'href="../icon-192.png')
L = must(L, 'href="apple-touch-icon.png', 'href="../apple-touch-icon.png')
L = must(L, '<script src="supabase-db.js', '<script src="../supabase-db.js')
L = must(L, 'const db = await recupGetDb();', 'const db = labSandbox(await recupGetDb());', 1)
hd = L.index('<head>') + len('<head>'); L = L[:hd] + '<script>' + open('labo/nx-head.js', encoding='utf-8').read() + '</script>' + L[hd:]
L = re.sub(r"<script>if \('serviceWorker' in navigator\) \{.*?\}</script>", '', L, count=1, flags=re.S)
assert "navigator.serviceWorker.register('sw.js')" not in L
L = must(L, '<meta name="apple-mobile-web-app-title" content="TNR Athletics">', '<meta name="apple-mobile-web-app-title" content="TNR Lab"><title>TNR Lab</title>')
k = L.rindex('</body>')
L = L[:k] + '<style>' + open('labo/da.css', encoding='utf-8').read() + '</style><script>' + open('labo/da.js', encoding='utf-8').read() + '</script>' + L[k:]
open('labo/essai.html', 'w', encoding='utf-8', newline='').write(L)
print('built: labo/entiere.html (nouvelle appli)', len(h), '· labo/essai.html (TNR Lab, tests de couleurs) · labo/classique.html', flush=True)
# 4) La version légère, celle qui est en ligne : la page complète est rangée autrement (petite page d'entrée, code et style à part, gardien).
os.replace('index.html', 'labo/entiere.html')
subprocess.run([sys.executable, '-I', 'labo/build-leger.py'], check=True)
