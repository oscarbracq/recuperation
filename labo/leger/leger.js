// TNR Athletics · la page d'entrée légère (assemblée par labo/build-leger.py). Tout le reste de l'appli est le même code que dans sprint-lab.html et labo/one*.js.
// Mise à jour : la nouvelle version se prépare derrière, dans sa propre réserve, sans rien changer à l'écran. Le gardien ouvre toujours
// la plus récente rangée en entier (labo/leger/gardien.js). Elle arrive donc
//   · à la prochaine vraie ouverture de l'appli ;
//   · ou au retour dans l'appli après une minute d'absence, si rien n'est ouvert, ni séance en cours ni saisie ;
//   · ou tout de suite, quand on le demande (Paramètres › Mettre à jour l'appli, ou tirer pour actualiser).
// La page ne se recharge qu'à ces moments-là, tout de suite ou jamais : aucun rechargement en retard, sous le doigt.
(function () {
  var sw = navigator.serviceWorker, reg = null, parti = 0, vu = 0;
  function libre() {
    try { return !S.sheet && !P.stack.length && !S.live && !LIVE.stream && !(typeof OL !== 'undefined' && OL.on) && !document.activeElement?.matches?.('input, textarea, select'); } catch (e) { return false; }
  }
  function touche(t) { try { return USE_T > t; } catch (e) { return false; } }
  // Une version plus récente que celle à l'écran est-elle rangée en entier dans le téléphone ?
  function neuve() {
    return caches.keys().then(function (K) { return Promise.all(K.filter(function (k) { return /^recup-/.test(k); }).map(function (k) { return caches.open(k).then(function (c) { return c.match('./prete.json'); }).then(function (r) { return r && r.json(); }); })); })
      .then(function (L) { L = L.filter(Boolean).sort(function (a, b) { return b.t - a.t; }); return !!L.length && L[0].m !== '@@MOI@@'; }).catch(function () { return false; });
  }
  function prete(w) { return new Promise(function (ok) { if (w.state === 'installed' || w.state === 'redundant' || w.state === 'activated') return ok(); w.addEventListener('statechange', function f() { if (w.state !== 'installing') { w.removeEventListener('statechange', f); ok(); } }); }); }
  window.TNR_LEGER = {
    en: './@@EN@@',   // la table anglaise, chargée seulement quand on choisit l'anglais
    // Au retour dans l'appli (appelé par osFresh) : la nouvelle version prête s'ouvre, sinon on regarde s'il y en a une.
    fresh: function () {
      if (document.hidden || (typeof ouvAttend === 'function' && ouvAttend())) return;   // une notification vient d'être touchée : sa page d'abord
      // L'absence ne compte qu'une fois, au moment du retour : jamais de page rechargée pendant qu'on la regarde.
      var t = Date.now(), loin = parti && t - parti > 60000; parti = 0;
      (loin && libre() ? neuve() : Promise.resolve(false)).then(function (n) {
        if (n && libre() && !touche(t) && !(typeof ouvAttend === 'function' && ouvAttend())) { location.reload(); return; }
        if (reg && Date.now() - vu > 600000) { vu = Date.now(); reg.update().catch(function () {}); }
      });
    },
    // La page doit se recharger (le jour a changé) : si une version neuve est prête, elle s'ouvre en même temps.
    recharge: function () { location.reload(); },
    // À la main. doux : rien n'est dit s'il n'y a rien de neuf (tirer pour actualiser).
    update: async function (doux) {
      if (!doux) toast('Je regarde s\'il y a une nouvelle version…');
      try {
        if (!reg) throw 0;
        var t = Date.now(); await reg.update(); if (reg.installing) await prete(reg.installing);
        if (await neuve()) { if (!doux || (libre() && !touche(t))) location.reload(); return; }
        if (!doux) toast('Tu as déjà la dernière version');
      } catch (e) { if (!doux) toast('Pas de réseau : réessaie plus tard'); }
    }
  };
  // Un morceau de l'appli n'a pas pu venir (réseau coupé au milieu d'une première ouverture) : avant, un écran vide. L'écran d'ouverture
  // reste, le dit, et l'appli s'ouvre toute seule dès que le réseau revient.
  addEventListener('error', function (e) {
    var t = e.target; if (!t || !t.dataset || t.dataset.app === undefined || document.getElementById('panne')) return;
    var en = false, u = t.src || t.href, d = document.createElement('div'), logo = document.querySelector('#splash svg'); d.id = 'panne';
    try { en = JSON.parse(localStorage.getItem('trf-ui') || '{}').lang === 'en'; } catch (x) {}
    d.style.cssText = 'position:fixed;inset:0;z-index:400;background:#0B1733;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;font:600 17px/1.45 system-ui,sans-serif';
    if (logo) { logo = logo.cloneNode(true); logo.style.cssText = 'width:200px;height:200px;fill:#fff'; d.appendChild(logo); }
    var p = document.createElement('p'), b = document.createElement('button');
    p.textContent = en ? 'No network to finish opening the app. It opens by itself as soon as it is back.' : 'Il manque le réseau pour finir d\'ouvrir l\'appli. Elle s\'ouvre toute seule dès qu\'il revient.';
    p.style.cssText = 'max-width:300px;margin:0 0 22px'; b.type = 'button'; b.textContent = en ? 'Try again' : 'Réessayer';
    b.style.cssText = 'font:inherit;color:#0B1733;background:#fff;border:0;border-radius:14px;padding:14px 26px'; d.appendChild(p); d.appendChild(b);
    // Dès que le site répond, la page repart. Trois fois au plus sans qu'on le demande.
    function essai(main) {
      fetch(u, {cache: 'no-cache'}).then(function () {
        var n = 0; try { n = +sessionStorage.getItem('tnr-panne') || 0; if (!main) sessionStorage.setItem('tnr-panne', n + 1); } catch (x) {}
        if (main || n < 3) location.reload();
      }, function () {});
    }
    b.addEventListener('click', function () { essai(true); }); addEventListener('online', function () { essai(false); }); setTimeout(function () { essai(false); }, 1200); setInterval(function () { essai(false); }, 5000);
    (function pose() { if (document.body) document.body.appendChild(d); else setTimeout(pose, 30); })();
  }, true);
  document.addEventListener('visibilitychange', function () { if (document.hidden) parti = Date.now(); });
  if (!sw) return;
  // Si la page à l'écran est déjà la plus récente, son gardien prend la relève (rien ne bouge à l'écran).
  function releve() { if (reg.waiting) neuve().then(function (n) { if (!n && reg.waiting) reg.waiting.postMessage('maj'); }); }
  // L'ouverture d'abord : le gardien ne s'installe qu'une fois l'appli à l'écran.
  addEventListener('load', function () { try { if (!document.getElementById('panne')) sessionStorage.removeItem('tnr-panne'); } catch (x) {} setTimeout(function () { sw.register('sw.js', {updateViaCache: 'none'}).then(function (r) {
    reg = r; vu = Date.now(); releve(); r.addEventListener('updatefound', function () { if (r.installing) prete(r.installing).then(releve); }); if (r.installing) prete(r.installing).then(releve);
    setTimeout(function () { if (r.active) r.active.postMessage('menage'); }, 8000);   // les versions d'avant s'effacent, une fois l'appli bien ouverte
  }, function () {}); }, 1500); });
})();
