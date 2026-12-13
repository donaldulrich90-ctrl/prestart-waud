'use strict';
/*
 * Prestart GOOD ENGINEERS — serveur des fiches d'inspection pré-démarrage.
 * Aucune dépendance : Node 22.13 ou plus récent (module node:sqlite intégré).
 *
 * Variables d'environnement :
 *   PORT              port d'écoute (3000 par défaut)
 *   DATA_DIR          dossier de la base SQLite (./data par défaut, /data dans Docker)
 *   SUPERVISEUR_CODE  code d'accès de l'espace superviseur (obligatoire pour l'ouvrir)
 *   CODE_SITE         facultatif : code demandé une fois sur chaque téléphone avant d'envoyer des fiches
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CODE_SUPERVISEUR = process.env.SUPERVISEUR_CODE || '';
const CODE_SITE = process.env.CODE_SITE || '';
const PUBLIC = path.join(__dirname, 'public');
const FICHES_PATH = path.join(__dirname, 'shared', 'fiches.json');
const FICHES = JSON.parse(fs.readFileSync(FICHES_PATH, 'utf8'));
const TAILLE_MAX = 10_000_000; // octets par requête : signature + photos des défauts (réduites sur le téléphone)
const PHOTOS_MAX = 12;          // photos par fiche, une par point non conforme
const PHOTO_TAILLE_MAX = 1_000_000; // caractères par photo (JPEG en base64)

// ------------------------------------------------------------------ base de données
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'prestart.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS prestarts (
    id            TEXT PRIMARY KEY,
    type          TEXT NOT NULL,
    equipement    TEXT NOT NULL,
    operateur     TEXT NOT NULL,
    date          TEXT NOT NULL,
    shift         TEXT,
    statut        TEXT NOT NULL,
    nb_nc         INTEGER NOT NULL,
    nb_critiques  INTEGER NOT NULL,
    rempli_le     TEXT NOT NULL,
    recu_le       TEXT NOT NULL,
    donnees       TEXT NOT NULL,
    signature     TEXT,
    photos        TEXT,
    traite_le     TEXT,
    traite_par    TEXT,
    traite_note   TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_prestarts_date ON prestarts(date);
  CREATE INDEX IF NOT EXISTS idx_prestarts_statut ON prestarts(statut);
  CREATE INDEX IF NOT EXISTS idx_prestarts_equipement ON prestarts(equipement);
`);
// bases créées avant l'ajout des photos
if (!db.prepare('PRAGMA table_info(prestarts)').all().some((c) => c.name === 'photos')) db.exec('ALTER TABLE prestarts ADD COLUMN photos TEXT');

const sql = {
  inserer: db.prepare(`INSERT OR IGNORE INTO prestarts
    (id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le, recu_le, donnees, signature, photos)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
  statut: db.prepare('SELECT statut FROM prestarts WHERE id = ?'),
  une: db.prepare('SELECT * FROM prestarts WHERE id = ?'),
  traiter: db.prepare('UPDATE prestarts SET traite_le = ?, traite_par = ?, traite_note = ? WHERE id = ?'),
  resume: db.prepare(`SELECT statut, COUNT(*) AS n FROM prestarts WHERE date = ? GROUP BY statut`),
  aTraiter: db.prepare(`SELECT id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le, donnees
    FROM prestarts WHERE nb_nc > 0 AND traite_le IS NULL ORDER BY nb_critiques > 0 DESC, rempli_le DESC LIMIT 200`),
};

// ------------------------------------------------------------------ règles des fiches
class ErreurHttp extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const ITEMS = {}; // id du point -> { item, fiche }
for (const f of Object.values(FICHES)) {
  for (const s of f.sections) for (const it of s.items) ITEMS[it.id] = { item: it, fiche: f.id };
}

function evaluer(fiche, reponses) {
  let nc = 0, critiques = 0, manquants = 0;
  for (const s of fiche.sections) {
    for (const it of s.items) {
      const r = reponses[it.id];
      if (it.options) {
        if (r != null && r !== '' && !it.options.includes(r)) throw new ErreurHttp(400, `Réponse invalide : ${it.title}`);
        continue;
      }
      if (r !== 'ok' && r !== 'nc' && r !== 'so') { manquants++; continue; }
      if (r === 'nc') { nc++; if (it.crit) critiques++; }
    }
  }
  return { nc, critiques, manquants, statut: critiques ? 'INAPTE' : nc ? 'RESERVE' : 'APTE' };
}

function texte(v, max) {
  if (v == null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') throw new ErreurHttp(400, 'Valeur invalide');
  return String(v).trim().slice(0, max);
}

function valider(p) {
  if (!p || typeof p !== 'object') throw new ErreurHttp(400, 'Fiche vide');
  if (typeof p.id !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(p.id)) throw new ErreurHttp(400, 'Identifiant invalide');
  const fiche = FICHES[p.type];
  if (!fiche) throw new ErreurHttp(400, 'Type de fiche inconnu');

  const champs = {};
  const recu = p.champs && typeof p.champs === 'object' ? p.champs : {};
  for (const c of fiche.fields) {
    let v = texte(recu[c.key], 120);
    if (c.type === 'number') v = v.replace(/\s/g, '');
    if (c.required && !v) throw new ErreurHttp(400, `Champ obligatoire : ${c.label}`);
    if (v && c.type === 'choice' && !c.options.includes(v)) throw new ErreurHttp(400, `Valeur invalide : ${c.label}`);
    if (v && c.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new ErreurHttp(400, `Date invalide : ${c.label}`);
    if (v && c.type === 'time' && !/^\d{2}:\d{2}(:\d{2})?$/.test(v)) throw new ErreurHttp(400, `Heure invalide : ${c.label}`);
    if (v && c.type === 'number' && !/^-?\d+([.,]\d+)?$/.test(v)) throw new ErreurHttp(400, `Nombre invalide : ${c.label}`);
    champs[c.key] = v;
  }

  const reponses = {};
  const recues = p.reponses && typeof p.reponses === 'object' ? p.reponses : {};
  for (const [id, v] of Object.entries(recues)) {
    if (!ITEMS[id] || ITEMS[id].fiche !== fiche.id) continue;
    reponses[id] = texte(v, 20);
  }
  const ev = evaluer(fiche, reponses);
  if (ev.manquants) throw new ErreurHttp(400, `Fiche incomplète : ${ev.manquants} point(s) sans réponse`);

  const defauts = {};
  const recus = p.defauts && typeof p.defauts === 'object' ? p.defauts : {};
  for (const [id, v] of Object.entries(recus)) {
    if (reponses[id] === 'nc') defauts[id] = texte(v, 300);
  }

  let signature = null;
  if (p.signature != null && p.signature !== '') {
    if (typeof p.signature !== 'string' || !p.signature.startsWith('data:image/png;base64,') || p.signature.length > 600_000)
      throw new ErreurHttp(400, 'Signature invalide');
    signature = p.signature;
  }

  // Photos des points non conformes : une photo illisible ou en trop est ignorée, elle ne bloque pas la fiche.
  const photos = {};
  const recuesPhotos = p.photos && typeof p.photos === 'object' ? p.photos : {};
  for (const [id, v] of Object.entries(recuesPhotos)) {
    if (Object.keys(photos).length >= PHOTOS_MAX) break;
    if (reponses[id] !== 'nc' || typeof v !== 'string' || v.length > PHOTO_TAILLE_MAX) continue;
    if (/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v)) photos[id] = v;
  }

  const rempliLe = texte(p.rempli_le, 40);
  if (rempliLe && Number.isNaN(Date.parse(rempliLe))) throw new ErreurHttp(400, 'Date de remplissage invalide');

  const role = (r) => champs[(fiche.fields.find((c) => c.role === r) || {}).key] || '';
  return {
    fiche, ev, signature, photos: Object.keys(photos).length ? photos : null,
    ligne: {
      id: p.id, type: fiche.id, equipement: role('equipement'), operateur: role('operateur'),
      date: champs.date, shift: champs.shift || null,
      rempli_le: rempliLe || new Date().toISOString(),
      donnees: { champs, reponses, defauts, commentaire: texte(p.commentaire, 2000) },
    },
  };
}

// ------------------------------------------------------------------ outils HTTP
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
};
const ENTETES = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'same-origin',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'",
};

function envoyer(res, status, corps, type = 'application/json; charset=utf-8', extra = {}) {
  const data = typeof corps === 'string' || Buffer.isBuffer(corps) ? corps : JSON.stringify(corps);
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', ...ENTETES, ...extra });
  res.end(data);
}

function lireCorps(req) {
  return new Promise((resolve, reject) => {
    let taille = 0;
    const morceaux = [];
    req.on('data', (m) => {
      taille += m.length;
      if (taille > TAILLE_MAX) { reject(new ErreurHttp(413, 'Fiche trop volumineuse')); req.destroy(); return; }
      morceaux.push(m);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(morceaux).toString('utf8') || '{}')); }
      catch { reject(new ErreurHttp(400, 'JSON invalide')); }
    });
    req.on('error', reject);
  });
}

function egal(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Limite les essais de code : 10 erreurs en 10 minutes par adresse bloquent 10 minutes.
const essais = new Map();
function ip(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
}
function verifierCode(req, attendu, entete) {
  const cle = `${entete}|${ip(req)}`;
  const e = essais.get(cle);
  const maintenant = Date.now();
  if (e && e.bloque > maintenant) throw new ErreurHttp(429, 'Trop d’essais : réessayez dans quelques minutes');
  if (egal(req.headers[entete] || '', attendu)) { essais.delete(cle); return; }
  const n = e && maintenant - e.debut < 600_000 ? e.n + 1 : 1;
  essais.set(cle, { n, debut: n === 1 ? maintenant : e.debut, bloque: n >= 10 ? maintenant + 600_000 : 0 });
  throw new ErreurHttp(401, 'Code incorrect');
}
function superviseur(req) {
  if (!CODE_SUPERVISEUR) throw new ErreurHttp(503, 'Espace superviseur fermé : définissez SUPERVISEUR_CODE sur le serveur');
  verifierCode(req, CODE_SUPERVISEUR, 'x-code');
}

function aujourdhui() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function pointsNc(type, donnees) {
  const f = FICHES[type];
  const out = [];
  if (!f) return out;
  for (const s of f.sections) for (const it of s.items) {
    if (donnees.reponses[it.id] === 'nc') out.push({ id: it.id, titre: it.title, critique: it.crit, defaut: donnees.defauts[it.id] || '' });
  }
  return out;
}

function resumeLigne(r) {
  const donnees = JSON.parse(r.donnees);
  return {
    id: r.id, type: r.type, equipement: r.equipement, operateur: r.operateur, date: r.date, shift: r.shift,
    statut: r.statut, nb_nc: r.nb_nc, nb_critiques: r.nb_critiques, rempli_le: r.rempli_le,
    traite_le: r.traite_le || null, traite_par: r.traite_par || null,
    points_nc: pointsNc(r.type, donnees),
  };
}

function rechercher(q) {
  const cond = [];
  const vals = [];
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('du') || '')) { cond.push('date >= ?'); vals.push(q.get('du')); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('au') || '')) { cond.push('date <= ?'); vals.push(q.get('au')); }
  if (FICHES[q.get('type')]) { cond.push('type = ?'); vals.push(q.get('type')); }
  if (['APTE', 'RESERVE', 'INAPTE'].includes(q.get('statut'))) { cond.push('statut = ?'); vals.push(q.get('statut')); }
  if (q.get('ouverts') === '1') cond.push('nb_nc > 0 AND traite_le IS NULL');
  const texteRecherche = (q.get('q') || '').trim().slice(0, 60);
  if (texteRecherche) {
    cond.push("(equipement LIKE ? ESCAPE '\\' OR operateur LIKE ? ESCAPE '\\')");
    const motif = `%${texteRecherche.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    vals.push(motif, motif);
  }
  const where = cond.length ? `WHERE ${cond.join(' AND ')}` : '';
  const lignes = db.prepare(`SELECT id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le,
    traite_le, traite_par, donnees FROM prestarts ${where} ORDER BY rempli_le DESC LIMIT 1000`).all(...vals);
  return lignes.map(resumeLigne);
}

function csv(lignes) {
  const cellule = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // évite qu'un tableur interprète une formule
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const entete = ['Date', 'Shift', 'Fiche', 'Équipement', 'Opérateur', 'Statut', 'Non conformes', 'Critiques',
    'Points non conformes', 'Rempli le', 'Traité le', 'Traité par'];
  const corps = lignes.map((r) => [r.date, r.shift, FICHES[r.type]?.title || r.type, r.equipement, r.operateur, r.statut,
    r.nb_nc, r.nb_critiques, r.points_nc.map((p) => p.titre + (p.defaut ? ` (${p.defaut})` : '')).join(' | '),
    r.rempli_le, r.traite_le, r.traite_par].map(cellule).join(';'));
  return '﻿' + [entete.join(';'), ...corps].join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ routes
async function api(req, res, url) {
  const route = url.pathname;
  const methode = req.method;

  if (route === '/api/sante' && methode === 'GET') return envoyer(res, 200, { ok: true });
  if (route === '/api/config' && methode === 'GET') return envoyer(res, 200, { codeSiteRequis: Boolean(CODE_SITE) });

  if (route === '/api/site/verifier' && methode === 'POST') {
    if (CODE_SITE) verifierCode(req, CODE_SITE, 'x-site');
    return envoyer(res, 200, { ok: true });
  }

  if (route === '/api/prestarts' && methode === 'POST') {
    if (CODE_SITE) verifierCode(req, CODE_SITE, 'x-site');
    const v = valider(await lireCorps(req));
    const l = v.ligne;
    const r = sql.inserer.run(l.id, l.type, l.equipement, l.operateur, l.date, l.shift, v.ev.statut, v.ev.nc, v.ev.critiques,
      l.rempli_le, new Date().toISOString(), JSON.stringify(l.donnees), v.signature, v.photos ? JSON.stringify(v.photos) : null);
    const deja = r.changes === 0;
    const statut = deja ? sql.statut.get(l.id).statut : v.ev.statut;
    return envoyer(res, deja ? 200 : 201, { ok: true, id: l.id, statut, deja });
  }

  if (route === '/api/superviseur/connexion' && methode === 'POST') {
    superviseur(req);
    return envoyer(res, 200, { ok: true });
  }

  if (route.startsWith('/api/superviseur/')) {
    superviseur(req);
    if (route === '/api/superviseur/resume' && methode === 'GET') {
      const jour = aujourdhui();
      const compte = { APTE: 0, RESERVE: 0, INAPTE: 0 };
      for (const r of sql.resume.all(jour)) compte[r.statut] = r.n;
      const ouverts = sql.aTraiter.all().map(resumeLigne);
      return envoyer(res, 200, { jour, compte, total: compte.APTE + compte.RESERVE + compte.INAPTE, ouverts });
    }
    if (route === '/api/superviseur/fiches' && methode === 'GET') {
      return envoyer(res, 200, { fiches: rechercher(url.searchParams) });
    }
    if (route === '/api/superviseur/export.csv' && methode === 'GET') {
      return envoyer(res, 200, csv(rechercher(url.searchParams)), 'text/csv; charset=utf-8',
        { 'Content-Disposition': `attachment; filename="prestarts-${aujourdhui()}.csv"` });
    }
    const m = route.match(/^\/api\/superviseur\/fiches\/([A-Za-z0-9-]{8,64})(\/traiter)?$/);
    if (m && methode === 'GET' && !m[2]) {
      const r = sql.une.get(m[1]);
      if (!r) throw new ErreurHttp(404, 'Fiche introuvable');
      return envoyer(res, 200, { ...resumeLigne(r), donnees: JSON.parse(r.donnees), signature: r.signature,
        photos: r.photos ? JSON.parse(r.photos) : {}, traite_note: r.traite_note });
    }
    if (m && methode === 'POST' && m[2]) {
      const corps = await lireCorps(req);
      const par = texte(corps.par, 80);
      if (!par) throw new ErreurHttp(400, 'Indiquez qui a traité le défaut');
      const r = sql.traiter.run(new Date().toISOString(), par, texte(corps.note, 500), m[1]);
      if (!r.changes) throw new ErreurHttp(404, 'Fiche introuvable');
      return envoyer(res, 200, { ok: true });
    }
  }
  throw new ErreurHttp(404, 'Adresse inconnue');
}

function fichier(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return envoyer(res, 405, { erreur: 'Méthode non permise' });
  let chemin;
  try { chemin = decodeURIComponent(url.pathname); } catch { return envoyer(res, 400, { erreur: 'Adresse invalide' }); }
  if (chemin === '/' ) chemin = '/index.html';
  if (chemin === '/superviseur' || chemin === '/superviseur/') chemin = '/superviseur.html';
  if (chemin === '/fiches.json') {
    return fs.readFile(FICHES_PATH, (err, data) => err
      ? envoyer(res, 500, { erreur: 'Fiches illisibles' })
      : envoyer(res, 200, data, MIME['.json'], { 'Cache-Control': 'no-cache' }));
  }
  const complet = path.normalize(path.join(PUBLIC, chemin));
  if (!complet.startsWith(PUBLIC + path.sep)) return envoyer(res, 403, { erreur: 'Interdit' });
  fs.readFile(complet, (err, data) => {
    if (err) return envoyer(res, 404, 'Page introuvable', 'text/plain; charset=utf-8');
    const ext = path.extname(complet);
    const cache = ext === '.html' || chemin === '/sw.js' ? 'no-cache' : 'public, max-age=3600';
    const extra = { 'Cache-Control': cache };
    if (chemin === '/sw.js') extra['Service-Worker-Allowed'] = '/';
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', ...ENTETES, ...extra });
    res.end(req.method === 'HEAD' ? undefined : data);
  });
}

const serveur = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else fichier(req, res, url);
  } catch (e) {
    const status = e instanceof ErreurHttp ? e.status : 500;
    if (status === 500) console.error(e);
    if (!res.headersSent) envoyer(res, status, { erreur: status === 500 ? 'Erreur du serveur' : e.message });
  }
});

serveur.listen(PORT, () => {
  console.log(`Prestart GOOD ENGINEERS prêt sur le port ${PORT} (données : ${DATA_DIR})`);
  if (!CODE_SUPERVISEUR) console.warn('Attention : SUPERVISEUR_CODE n’est pas défini, l’espace superviseur reste fermé.');
});

function arreter() { serveur.close(() => { db.close(); process.exit(0); }); }
process.on('SIGTERM', arreter);
process.on('SIGINT', arreter);
