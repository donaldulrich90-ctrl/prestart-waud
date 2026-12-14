'use strict';
/* Garde l'appli opérateur sur le téléphone pour qu'elle s'ouvre sans réseau.
   Changez VERSION à chaque mise à jour des fichiers de l'appli. */
const VERSION = 'prestart-ge-v10';
const FICHIERS = ['/', '/index.html', '/style.css', '/app.js', '/simple.js', '/icones.js', '/marque.js', '/langues.js', '/fiches.json', '/logo-ge.png',
  '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((cles) => Promise.all(cles.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/superviseur') || url.pathname === '/sup.js') return;
  // seules les pages de l'appli opérateur s'ouvrent depuis le téléphone ; connexion du chef (/sso), impression
  // (/imprimer) et affiche QR (/affiche) passent toujours par le réseau
  if (e.request.mode === 'navigate' && url.pathname !== '/' && url.pathname !== '/index.html') return;
  // Réponse immédiate depuis le téléphone, puis mise à jour en arrière-plan quand le réseau répond.
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cle = e.request.mode === 'navigate' ? '/' : e.request;
    const enCache = await cache.match(cle, { ignoreSearch: true });
    const reseau = fetch(e.request).then((r) => {
      if (r.ok && (FICHIERS.includes(url.pathname) || url.pathname.startsWith('/audio/'))) cache.put(cle, r.clone());
      return r;
    }).catch(() => null);
    if (enCache) { e.waitUntil(reseau); return enCache; }
    return (await reseau) || (e.request.mode === 'navigate' ? await cache.match('/') : null) || Response.error();
  }));
});

// ---------------------------------------------------------------- envoi en arrière-plan
// Android (Chrome) : quand le réseau revient, le téléphone réveille ce fichier et les fiches en attente
// partent, même si l'appli est fermée. Ailleurs (iPhone, iPad), elles partent à la prochaine ouverture de l'appli.
self.addEventListener('sync', (e) => {
  if (e.tag === 'envoi-fiches') e.waitUntil(envoyerFiches());
});

function ouvrirBase() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('prestart-waud', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('attente', { keyPath: 'id' });
      r.result.createObjectStore('envoyees', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}

function requete(db, nom, mode, fn) {
  return new Promise((ok, ko) => {
    const t = db.transaction(nom, mode);
    const req = fn(t.objectStore(nom));
    t.oncomplete = () => ok(req ? req.result : undefined);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error);
  });
}

async function envoyerFiches() {
  const db = await ouvrirBase();
  const liste = (await requete(db, 'attente', 'readonly', (s) => s.getAll()))
    .sort((a, b) => String(a.rempli_le).localeCompare(String(b.rempli_le)));
  let changement = false;
  for (const f of liste) {
    if (f.erreur) continue;
    const { appareil, ...corps } = f;
    // Sans réseau, fetch échoue : l'erreur remonte et le téléphone réessaiera plus tard.
    const r = await fetch('/api/prestarts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Appareil': appareil || '' },
      body: JSON.stringify(corps),
    });
    if (r.ok) {
      const j = await r.json().catch(() => ({}));
      await requete(db, 'attente', 'readwrite', (s) => s.delete(f.id));
      await requete(db, 'envoyees', 'readwrite', (s) => s.put({ id: f.id, type: f.type, resume: f.resume, statut: j.statut,
        rempli_le: f.rempli_le, envoye_le: new Date().toISOString() }));
      changement = true;
    } else if (r.status === 401 || r.status === 402) {
      break; // téléphone désactivé ou abonnement suspendu : l'appli s'en occupe à sa prochaine ouverture
    } else if (r.status >= 400 && r.status < 500 && r.status !== 429) {
      const j = await r.json().catch(() => ({}));
      f.erreur = j.erreur || `Refusée (${r.status})`;
      await requete(db, 'attente', 'readwrite', (s) => s.put(f));
      changement = true;
    } else {
      throw new Error(`Serveur indisponible (${r.status})`); // réessayer plus tard
    }
  }
  db.close();
  if (changement) {
    for (const c of await self.clients.matchAll({ type: 'window' })) c.postMessage({ type: 'synchro' });
  }
}
