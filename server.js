'use strict';
/*
 * Prestart GOOD ENGINEERS — serveur des fiches d'inspection pré-démarrage, par abonnement.
 * Chaque entreprise cliente a son espace séparé ; son abonnement (forfait d'engins, de téléphones
 * et de sites) se gère dans le portail GOOD ENGINEERS, comme les modules Forage et Mine.
 * Aucune dépendance : Node 22.13 ou plus récent (module node:sqlite intégré).
 *
 * Variables d'environnement :
 *   PORT               port d'écoute (3000 par défaut)
 *   DATA_DIR           dossier de la base SQLite (./data par défaut, /data dans Docker)
 *   SERVICE_API_KEY    clé partagée avec le portail (en-tête X-Service-Key) : entreprises, forfaits, suspension
 *   SSO_SHARED_SECRET  secret partagé avec le portail : connexion des chefs depuis le portail (jeton signé)
 *   SSO_ISSUER         émetteur attendu dans le jeton (portail-ge par défaut)
 *   PORTAIL_URL        adresse du portail GOOD ENGINEERS (https://geportail.faeststore.com par défaut)
 *   JOURS_GRACE        jours d'utilisation après la fin ou la suspension de l'abonnement (7 par défaut)
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const CLE_SERVICE = process.env.SERVICE_API_KEY || '';
const SECRET_SSO = process.env.SSO_SHARED_SECRET || '';
const EMETTEUR_SSO = process.env.SSO_ISSUER || 'portail-ge';
const PORTAIL_URL = (process.env.PORTAIL_URL || 'https://geportail.faeststore.com').replace(/\/+$/, '');
const JOURS_GRACE = Math.max(0, Number(process.env.JOURS_GRACE ?? 7) || 0);
// Adresse publique du Prestart : liens d'impression envoyés au volet Santé & sécurité de la plateforme.
const PRESTART_URL = (process.env.PRESTART_URL || 'https://prestart.faeststore.com').replace(/\/+$/, '');
const DUREE_LIEN_IMPRESSION = 12 * 3600; // secondes
const PUBLIC = path.join(__dirname, 'public');
const FICHES_PATH = path.join(__dirname, 'shared', 'fiches.json');
const FICHES = JSON.parse(fs.readFileSync(FICHES_PATH, 'utf8'));
const TAILLE_MAX = 10_000_000; // octets par requête : signature + photos des défauts (réduites sur le téléphone)
const PHOTOS_MAX = 12;          // photos par fiche, une par point non conforme
const PHOTO_TAILLE_MAX = 1_000_000; // caractères par photo (JPEG en base64)
const LOGO_TAILLE_MAX = 400_000;    // caractères du logo d'une entreprise (data URI)
const COOKIE = 'prestart_session';
const DUREE_SESSION = 12 * 3600 * 1000;
const CATEGORIES = Object.keys(FICHES); // lv, engin, foreuse

// ------------------------------------------------------------------ base de données
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'prestart.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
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
  CREATE TABLE IF NOT EXISTS entreprises (
    id              TEXT PRIMARY KEY,
    nom             TEXT NOT NULL,
    logo            TEXT,
    actif           INTEGER NOT NULL DEFAULT 1,
    suspendu_le     TEXT,
    fin             TEXT,
    max_engins      INTEGER NOT NULL DEFAULT 0,
    max_telephones  INTEGER NOT NULL DEFAULT 0,
    max_sites       INTEGER NOT NULL DEFAULT 0,
    cree_le         TEXT NOT NULL,
    maj_le          TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sites (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    entreprise_id  TEXT NOT NULL REFERENCES entreprises(id),
    nom            TEXT NOT NULL,
    code           TEXT NOT NULL UNIQUE,
    actif          INTEGER NOT NULL DEFAULT 1,
    cree_le        TEXT NOT NULL,
    UNIQUE (entreprise_id, nom)
  );
  CREATE TABLE IF NOT EXISTS engins (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    entreprise_id  TEXT NOT NULL REFERENCES entreprises(id),
    site_id        INTEGER REFERENCES sites(id),
    numero         TEXT NOT NULL COLLATE NOCASE,
    categorie      TEXT NOT NULL,
    modele         TEXT NOT NULL DEFAULT '',
    actif          INTEGER NOT NULL DEFAULT 1,
    cree_le        TEXT NOT NULL,
    UNIQUE (entreprise_id, numero)
  );
  CREATE TABLE IF NOT EXISTS telephones (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    entreprise_id  TEXT NOT NULL REFERENCES entreprises(id),
    site_id        INTEGER NOT NULL REFERENCES sites(id),
    nom            TEXT NOT NULL,
    jeton          TEXT NOT NULL UNIQUE,
    actif          INTEGER NOT NULL DEFAULT 1,
    cree_le        TEXT NOT NULL,
    vu_le          TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    jeton          TEXT PRIMARY KEY,
    entreprise_id  TEXT NOT NULL,
    utilisateur    TEXT NOT NULL,
    nom            TEXT NOT NULL,
    role           TEXT NOT NULL,
    expire_le      INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS jetons_sso (
    jti        TEXT PRIMARY KEY,
    expire_le  INTEGER NOT NULL
  );
`);
// colonnes ajoutées après la première version
const colonnes = new Set(db.prepare('PRAGMA table_info(prestarts)').all().map((c) => c.name));
// pec_* : prise en charge du défaut par la maintenance de la plateforme (GEDRILLING, GEMining)
for (const [nom, type] of [['photos', 'TEXT'], ['entreprise_id', 'TEXT'], ['site_id', 'INTEGER'], ['telephone_id', 'INTEGER'], ['engin_id', 'INTEGER'],
  ['pec_le', 'TEXT'], ['pec_par', 'TEXT'], ['pec_note', 'TEXT']]) {
  if (!colonnes.has(nom)) db.exec(`ALTER TABLE prestarts ADD COLUMN ${nom} ${type}`);
}
// Téléphone d'une personne extérieure (sous-traitant, visiteur) activé par le QR de l'affiche du site :
// il compte dans le forfait comme les autres, le chef voit son entreprise et peut le désactiver.
const colonnesTel = new Set(db.prepare('PRAGMA table_info(telephones)').all().map((c) => c.name));
if (!colonnesTel.has('exterieur')) db.exec('ALTER TABLE telephones ADD COLUMN exterieur INTEGER NOT NULL DEFAULT 0');
if (!colonnesTel.has('societe')) db.exec('ALTER TABLE telephones ADD COLUMN societe TEXT');
const colonnesEnt = new Set(db.prepare('PRAGMA table_info(entreprises)').all().map((c) => c.name));
if (!colonnesEnt.has('marque')) db.exec('ALTER TABLE entreprises ADD COLUMN marque TEXT');
// Identifiants de la même entreprise dans GEDRILLING (forage) et GEMining (mine), envoyés par le portail :
// le volet Santé & sécurité de ces applications retrouve ainsi ses fiches Prestart.
if (!colonnesEnt.has('forage_id')) db.exec('ALTER TABLE entreprises ADD COLUMN forage_id TEXT');
if (!colonnesEnt.has('mine_id')) db.exec('ALTER TABLE entreprises ADD COLUMN mine_id TEXT');
// Étiquette QR collée sur l'engin : son QR ouvre la fiche de cet engin (/?e=<code>) sur un téléphone déjà activé.
// Code fixe et unique par engin ; il n'active pas de téléphone (seul le code du site le fait).
const colonnesEngins = new Set(db.prepare('PRAGMA table_info(engins)').all().map((c) => c.name));
if (!colonnesEngins.has('qr')) db.exec('ALTER TABLE engins ADD COLUMN qr TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_engins_qr ON engins(qr)');
const LETTRES_QR = 'abcdefghjkmnpqrstuvwxyz23456789'; // sans 0, o, 1, l, i
const qrPris = db.prepare('SELECT 1 FROM engins WHERE qr = ?');
function codeEngin() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 8; i += 1) c += LETTRES_QR[crypto.randomInt(LETTRES_QR.length)];
    if (!qrPris.get(c)) return c;
  }
}
{
  const poserQr = db.prepare('UPDATE engins SET qr = ? WHERE id = ?');
  for (const g of db.prepare('SELECT id FROM engins WHERE qr IS NULL').all()) poserQr.run(codeEngin(), g.id);
}
db.exec(`
  CREATE TABLE IF NOT EXISTS icones (
    entreprise_id  TEXT NOT NULL,
    taille         TEXT NOT NULL,
    version        TEXT NOT NULL,
    png            BLOB NOT NULL,
    PRIMARY KEY (entreprise_id, taille)
  );
  CREATE UNIQUE INDEX IF NOT EXISTS idx_entreprises_marque ON entreprises(marque);
  CREATE INDEX IF NOT EXISTS idx_entreprises_forage ON entreprises(forage_id);
  CREATE INDEX IF NOT EXISTS idx_entreprises_mine ON entreprises(mine_id);
  CREATE TABLE IF NOT EXISTS reglages (cle TEXT PRIMARY KEY, valeur TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS idx_prestarts_ent_date ON prestarts(entreprise_id, date);
  CREATE INDEX IF NOT EXISTS idx_prestarts_ent_ouverts ON prestarts(entreprise_id, nb_nc, traite_le);
  CREATE INDEX IF NOT EXISTS idx_engins_ent ON engins(entreprise_id);
  CREATE INDEX IF NOT EXISTS idx_tel_ent ON telephones(entreprise_id);
`);

const sql = {
  // fiches
  inserer: db.prepare(`INSERT OR IGNORE INTO prestarts
    (id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le, recu_le, donnees, signature, photos,
     entreprise_id, site_id, telephone_id, engin_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
  statut: db.prepare('SELECT statut, entreprise_id FROM prestarts WHERE id = ?'),
  une: db.prepare('SELECT * FROM prestarts WHERE id = ? AND entreprise_id = ?'),
  recentes: db.prepare('SELECT * FROM prestarts WHERE entreprise_id = ? AND date >= ? ORDER BY date DESC, rempli_le DESC LIMIT 200'),
  traiter: db.prepare('UPDATE prestarts SET traite_le = ?, traite_par = ?, traite_note = ? WHERE id = ? AND entreprise_id = ?'),
  prendreEnCharge: db.prepare('UPDATE prestarts SET pec_le = ?, pec_par = ?, pec_note = ? WHERE id = ? AND entreprise_id = ? AND traite_le IS NULL'),
  enginId: db.prepare('SELECT numero, categorie, modele FROM engins WHERE id = ? AND entreprise_id = ?'),
  resume: db.prepare('SELECT statut, COUNT(*) AS n FROM prestarts WHERE entreprise_id = ? AND date = ? GROUP BY statut'),
  aTraiter: db.prepare(`SELECT id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le, donnees, site_id,
    engin_id, pec_le, pec_par, pec_note
    FROM prestarts WHERE entreprise_id = ? AND nb_nc > 0 AND traite_le IS NULL ORDER BY nb_critiques > 0 DESC, rempli_le DESC LIMIT 200`),
  fichesPeriode: db.prepare(`SELECT statut, COUNT(*) AS n FROM prestarts WHERE entreprise_id = ? AND date >= ? AND date <= ? GROUP BY statut`),
  ouvertsCompte: db.prepare('SELECT COUNT(*) AS n FROM prestarts WHERE entreprise_id = ? AND nb_nc > 0 AND traite_le IS NULL'),
  // entreprises
  entreprise: db.prepare('SELECT * FROM entreprises WHERE id = ?'),
  entrepriseParMarque: db.prepare('SELECT * FROM entreprises WHERE marque = ?'),
  entrepriseParForage: db.prepare('SELECT * FROM entreprises WHERE forage_id = ? ORDER BY maj_le DESC LIMIT 1'),
  entrepriseParMine: db.prepare('SELECT * FROM entreprises WHERE mine_id = ? ORDER BY maj_le DESC LIMIT 1'),
  lierPlateforme: db.prepare('UPDATE entreprises SET forage_id = ?, mine_id = ? WHERE id = ?'),
  reglage: db.prepare('SELECT valeur FROM reglages WHERE cle = ?'),
  poserReglage: db.prepare('INSERT OR IGNORE INTO reglages (cle, valeur) VALUES (?, ?)'),
  sansMarque: db.prepare('SELECT id FROM entreprises WHERE marque IS NULL'),
  poserMarque: db.prepare('UPDATE entreprises SET marque = ? WHERE id = ? AND marque IS NULL'),
  icones: db.prepare('SELECT taille, version FROM icones WHERE entreprise_id = ?'),
  icone: db.prepare('SELECT png, version FROM icones WHERE entreprise_id = ? AND taille = ?'),
  mettreIcone: db.prepare(`INSERT INTO icones (entreprise_id, taille, version, png) VALUES (?, ?, ?, ?)
    ON CONFLICT(entreprise_id, taille) DO UPDATE SET version = excluded.version, png = excluded.png`),
  creerEntreprise: db.prepare(`INSERT INTO entreprises (id, nom, logo, actif, suspendu_le, fin, max_engins, max_telephones, max_sites, cree_le, maj_le)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
  majEntreprise: db.prepare(`UPDATE entreprises SET nom = ?, logo = ?, actif = ?, suspendu_le = ?, fin = ?, max_engins = ?, max_telephones = ?,
    max_sites = ?, maj_le = ? WHERE id = ?`),
  // sites
  sites: db.prepare('SELECT * FROM sites WHERE entreprise_id = ? ORDER BY actif DESC, nom'),
  site: db.prepare('SELECT * FROM sites WHERE id = ? AND entreprise_id = ?'),
  siteParCode: db.prepare('SELECT * FROM sites WHERE code = ? AND actif = 1'),
  codeExiste: db.prepare('SELECT 1 FROM sites WHERE code = ?'),
  creerSite: db.prepare('INSERT INTO sites (entreprise_id, nom, code, actif, cree_le) VALUES (?, ?, ?, 1, ?)'),
  majSite: db.prepare('UPDATE sites SET nom = ?, actif = ? WHERE id = ? AND entreprise_id = ?'),
  codeSite: db.prepare('UPDATE sites SET code = ? WHERE id = ? AND entreprise_id = ?'),
  nbSites: db.prepare('SELECT COUNT(*) AS n FROM sites WHERE entreprise_id = ? AND actif = 1'),
  // engins
  engins: db.prepare("SELECT * FROM engins WHERE entreprise_id = ? ORDER BY actif DESC, CASE categorie WHEN 'lv' THEN 1 WHEN 'engin' THEN 2 ELSE 3 END, numero"),
  engin: db.prepare('SELECT * FROM engins WHERE id = ? AND entreprise_id = ?'),
  enginParNumero: db.prepare('SELECT * FROM engins WHERE entreprise_id = ? AND numero = ?'),
  enginParQr: db.prepare('SELECT * FROM engins WHERE entreprise_id = ? AND qr = ?'),
  enginsTelephone: db.prepare(`SELECT numero, categorie, modele, qr FROM engins WHERE entreprise_id = ? AND actif = 1
    AND (site_id IS NULL OR site_id = ?) ORDER BY categorie, numero`),
  creerEngin: db.prepare('INSERT INTO engins (entreprise_id, site_id, numero, categorie, modele, actif, cree_le, qr) VALUES (?, ?, ?, ?, ?, 1, ?, ?)'),
  majEngin: db.prepare('UPDATE engins SET site_id = ?, categorie = ?, modele = ?, actif = ? WHERE id = ? AND entreprise_id = ?'),
  nbEngins: db.prepare('SELECT COUNT(*) AS n FROM engins WHERE entreprise_id = ? AND actif = 1'),
  // téléphones
  telephones: db.prepare(`SELECT id, site_id, nom, actif, cree_le, vu_le, exterieur, societe FROM telephones WHERE entreprise_id = ?
    ORDER BY actif DESC, nom`),
  telephone: db.prepare('SELECT * FROM telephones WHERE id = ? AND entreprise_id = ?'),
  telParJeton: db.prepare('SELECT * FROM telephones WHERE jeton = ?'),
  creerTel: db.prepare('INSERT INTO telephones (entreprise_id, site_id, nom, jeton, actif, cree_le, exterieur, societe) VALUES (?, ?, ?, ?, 1, ?, ?, ?)'),
  deplacerTel: db.prepare('UPDATE telephones SET site_id = ?, nom = ?, exterieur = ?, societe = ? WHERE id = ?'),
  desactiverTel: db.prepare('UPDATE telephones SET actif = 0 WHERE id = ?'),
  majTel: db.prepare('UPDATE telephones SET nom = ?, actif = ? WHERE id = ? AND entreprise_id = ?'),
  vuTel: db.prepare('UPDATE telephones SET vu_le = ? WHERE id = ?'),
  nbTel: db.prepare('SELECT COUNT(*) AS n FROM telephones WHERE entreprise_id = ? AND actif = 1'),
  // sessions et jetons du portail
  creerSession: db.prepare('INSERT INTO sessions (jeton, entreprise_id, utilisateur, nom, role, expire_le) VALUES (?, ?, ?, ?, ?, ?)'),
  session: db.prepare('SELECT * FROM sessions WHERE jeton = ?'),
  finSession: db.prepare('DELETE FROM sessions WHERE jeton = ?'),
  purgerSessions: db.prepare('DELETE FROM sessions WHERE expire_le < ?'),
  noterJti: db.prepare('INSERT INTO jetons_sso (jti, expire_le) VALUES (?, ?)'),
  purgerJti: db.prepare('DELETE FROM jetons_sso WHERE expire_le < ?'),
};

// ------------------------------------------------------------------ outils
class ErreurHttp extends Error {
  constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; }
}

const empreinte = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const jetonAleatoire = () => crypto.randomBytes(32).toString('base64url');
const maintenantIso = () => new Date().toISOString();

function aujourdhui() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function ajouterJours(jour, n) {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const ecartJours = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);

function texte(v, max) {
  if (v == null) return '';
  if (typeof v !== 'string' && typeof v !== 'number') throw new ErreurHttp(400, 'Valeur invalide');
  return String(v).trim().slice(0, max);
}
function entier(v, nom, defaut) {
  if (v === undefined || v === null || v === '') return defaut;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > 100_000) throw new ErreurHttp(400, `Nombre invalide : ${nom}`);
  return n;
}
function dateIso(v, nom) {
  const s = texte(v, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) throw new ErreurHttp(400, `Date invalide : ${nom}`);
  return s;
}
function egal(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// Limite les essais : 10 erreurs en 10 minutes par adresse bloquent 10 minutes.
const essais = new Map();
function ip(req) {
  return String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
}
function controlerEssais(req, cle) {
  const e = essais.get(`${cle}|${ip(req)}`);
  if (e && e.bloque > Date.now()) throw new ErreurHttp(429, 'Trop d’essais : réessayez dans quelques minutes');
}
function noterEchec(req, cle) {
  const k = `${cle}|${ip(req)}`;
  const e = essais.get(k);
  const maintenant = Date.now();
  const n = e && maintenant - e.debut < 600_000 ? e.n + 1 : 1;
  essais.set(k, { n, debut: n === 1 ? maintenant : e.debut, bloque: n >= 10 ? maintenant + 600_000 : 0 });
}

// ------------------------------------------------------------------ abonnement
// actif : dans l'abonnement ; grace : fin ou suspension dépassée, encore JOURS_GRACE jours ; bloque : au-delà.
function etatAbonnement(e, jour = aujourdhui()) {
  let fin = e.fin || null;
  if (!e.actif) {
    const suspension = e.suspendu_le || jour;
    if (!fin || suspension < fin) fin = ajouterJours(suspension, -1);
  }
  const base = { fin: e.fin || null, suspendu: !e.actif };
  if (!fin || jour <= fin) return { ...base, etat: 'actif' };
  const limite = ajouterJours(fin, JOURS_GRACE);
  if (jour <= limite) return { ...base, etat: 'grace', jusquau: limite, jours_restants: ecartJours(jour, limite) + 1 };
  return { ...base, etat: 'bloque', depuis: ajouterJours(limite, 1) };
}

function compteurs(e) {
  return {
    engins: sql.nbEngins.get(e.id).n,
    telephones: sql.nbTel.get(e.id).n,
    sites: sql.nbSites.get(e.id).n,
  };
}
const limites = (e) => ({ engins: e.max_engins, telephones: e.max_telephones, sites: e.max_sites });
const MESSAGE_BLOQUE = 'Abonnement suspendu : contactez GOOD ENGINEERS pour le renouveler. En attendant, utilisez les fiches papier.';

function validerLogo(v) {
  if (v === null || v === '') return null;
  if (typeof v !== 'string' || v.length > LOGO_TAILLE_MAX
    || !/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(v)) {
    throw new ErreurHttp(400, 'Logo invalide : image PNG, JPEG, WebP ou GIF en data URI, 300 Ko au plus');
  }
  return v;
}

// Création ou mise à jour d'une entreprise par le portail (ou par outils/entreprise.js).
function enregistrerEntreprise(b) {
  const id = texte(b.tenant ?? b.id, 64).toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(id)) throw new ErreurHttp(400, 'Identifiant d’entreprise invalide');
  const ex = sql.entreprise.get(id);
  const nom = texte(b.name ?? b.nom, 200) || (ex && ex.nom);
  if (!nom) throw new ErreurHttp(400, 'Nom de l’entreprise obligatoire');
  const logo = b.logo === undefined ? (ex ? ex.logo : null) : validerLogo(b.logo);
  const fin = b.fin === undefined ? (ex ? ex.fin : null) : (b.fin ? dateIso(b.fin, 'fin de l’abonnement') : null);
  const actif = b.active === undefined && b.actif === undefined ? (ex ? ex.actif : 1) : ((b.active ?? b.actif) ? 1 : 0);
  const suspenduLe = actif ? null : (ex && !ex.actif && ex.suspendu_le ? ex.suspendu_le : aujourdhui());
  const maxE = entier(b.max_engins, 'engins', ex ? ex.max_engins : 0);
  const maxT = entier(b.max_telephones, 'téléphones', ex ? ex.max_telephones : 0);
  const maxS = entier(b.max_sites, 'sites', ex ? ex.max_sites : 0);
  const t = maintenantIso();
  if (ex) sql.majEntreprise.run(nom, logo, actif, suspenduLe, fin, maxE, maxT, maxS, t, id);
  else sql.creerEntreprise.run(id, nom, logo, actif, suspenduLe, fin, maxE, maxT, maxS, t, t);
  sql.poserMarque.run(crypto.randomBytes(9).toString('base64url'), id);
  // liens avec la plateforme : seulement si le portail les envoie (vide = lien retiré)
  const lien = (v, ancien) => (v === undefined ? ancien : (texte(v, 64) || null));
  const fo = b.forage_id ?? b.forage_enterprise_id;
  const mi = b.mine_id ?? b.mine_tenant_id;
  if (fo !== undefined || mi !== undefined) {
    const e = sql.entreprise.get(id);
    sql.lierPlateforme.run(lien(fo, e.forage_id), lien(mi, e.mine_id), id);
  }
  return sql.entreprise.get(id);
}
for (const { id } of sql.sansMarque.all()) sql.poserMarque.run(crypto.randomBytes(9).toString('base64url'), id);

// ------------------------------------------------------------------ icônes de l'appli au logo du client
// Le serveur ne sait pas redessiner une image : c'est le navigateur du chef (ou du téléphone) qui fabrique
// les icônes carrées à partir du logo, puis les envoie ici. Elles ne sont acceptées que si elles manquent.
const TAILLES_ICONES = { 180: 180, 192: 192, 512: 512, m512: 512 };
const ICONE_TAILLE_MAX = 400_000; // octets par icône PNG
const versionsLogo = new Map();
function versionLogo(e) {
  if (!e.logo) return null;
  const memo = versionsLogo.get(e.id);
  if (memo && memo.logo === e.logo) return memo.version;
  const version = crypto.createHash('sha256').update(e.logo).digest('hex').slice(0, 16);
  versionsLogo.set(e.id, { logo: e.logo, version });
  return version;
}
function iconesPretes(e) {
  const v = versionLogo(e);
  if (!v) return false;
  const prets = new Set(sql.icones.all(e.id).filter((r) => r.version === v).map((r) => r.taille));
  return Object.keys(TAILLES_ICONES).every((t) => prets.has(t));
}
function enregistrerIcones(e, b) {
  const v = versionLogo(e);
  if (!v) throw new ErreurHttp(400, 'Cette entreprise n’a pas de logo');
  if (b.version !== v) throw new ErreurHttp(409, 'Le logo a changé entre-temps');
  if (iconesPretes(e)) return false;
  const recues = b.icones && typeof b.icones === 'object' ? b.icones : {};
  const pngs = {};
  for (const [taille, cote] of Object.entries(TAILLES_ICONES)) {
    const m = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof recues[taille] === 'string' ? recues[taille] : '');
    const png = m ? Buffer.from(m[1], 'base64') : null;
    if (!png || png.length > ICONE_TAILLE_MAX || png.length < 33
      || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' || png.subarray(12, 16).toString() !== 'IHDR'
      || png.readUInt32BE(16) !== cote || png.readUInt32BE(20) !== cote) {
      throw new ErreurHttp(400, `Icône ${taille} invalide : PNG carré de ${cote} pixels attendu`);
    }
    pngs[taille] = png;
  }
  db.exec('BEGIN');
  try {
    for (const [taille, png] of Object.entries(pngs)) sql.mettreIcone.run(e.id, taille, v, png);
    db.exec('COMMIT');
  } catch (err) { db.exec('ROLLBACK'); throw err; }
  return true;
}

// ------------------------------------------------------------------ impression des fiches
// Un lien d'impression ouvre une fiche sans session pendant 12 heures : il est donné à la plateforme
// (volet Santé & sécurité) par l'API de service, qui seule peut le fabriquer.
sql.poserReglage.run('secret_impression', crypto.randomBytes(32).toString('hex'));
const SECRET_IMPRESSION = sql.reglage.get('secret_impression').valeur;
const signerImpression = (charge) => crypto.createHmac('sha256', SECRET_IMPRESSION).update(charge).digest('base64url');
function lienImpression(e, ficheId) {
  const charge = Buffer.from(JSON.stringify({ e: e.id, f: ficheId, x: Math.floor(Date.now() / 1000) + DUREE_LIEN_IMPRESSION })).toString('base64url');
  return `${PRESTART_URL}/imprimer?t=${charge}.${signerImpression(charge)}`;
}
function lireLienImpression(t) {
  const [charge, signature] = String(t || '').split('.');
  if (!charge || !signature || !egal(signature, signerImpression(charge))) throw new ErreurHttp(403, 'Lien d’impression invalide');
  let c;
  try { c = JSON.parse(Buffer.from(charge, 'base64url').toString()); } catch { throw new ErreurHttp(403, 'Lien d’impression invalide'); }
  if (!c || typeof c.e !== 'string' || typeof c.f !== 'string' || !(c.x > Date.now() / 1000)) {
    throw new ErreurHttp(403, 'Lien d’impression expiré : rouvrez-le depuis la plateforme');
  }
  return c;
}
// Affiches QR des sites : le QR ouvre l'appli avec le code du site (/?site=123456). Lien signé valable 12 h
// pour le portail (console du propriétaire) ; l'espace chef les ouvre avec sa session.
const lienQr = (site) => `${PRESTART_URL}/?site=${site.code}`;
const signerAffiche = (charge) => crypto.createHmac('sha256', SECRET_IMPRESSION).update(`affiche:${charge}`).digest('base64url');
const signerEtiquettes = (charge) => crypto.createHmac('sha256', SECRET_IMPRESSION).update(`etiquettes:${charge}`).digest('base64url');
const chargeLien = (e) => Buffer.from(JSON.stringify({ e: e.id, x: Math.floor(Date.now() / 1000) + DUREE_LIEN_IMPRESSION })).toString('base64url');
function lienAffiches(e) {
  const charge = chargeLien(e);
  return `${PRESTART_URL}/affiche?t=${charge}.${signerAffiche(charge)}`;
}
function lienEtiquettes(e) {
  const charge = chargeLien(e);
  return `${PRESTART_URL}/etiquettes?t=${charge}.${signerEtiquettes(charge)}`;
}
function lireLienSigne(t, signer, quoi) {
  const [charge, signature] = String(t || '').split('.');
  if (!charge || !signature || !egal(signature, signer(charge))) throw new ErreurHttp(403, `Lien ${quoi} invalide`);
  let c;
  try { c = JSON.parse(Buffer.from(charge, 'base64url').toString()); } catch { throw new ErreurHttp(403, `Lien ${quoi} invalide`); }
  if (!c || typeof c.e !== 'string' || !(c.x > Date.now() / 1000)) throw new ErreurHttp(403, `Lien ${quoi} expiré : rouvrez-le depuis le portail`);
  return c;
}
const lireLienAffiches = (t) => lireLienSigne(t, signerAffiche, 'd’affiche');
const lireLienEtiquettes = (t) => lireLienSigne(t, signerEtiquettes, 'd’étiquettes');
function affiches(e, siteId = null) {
  const sites = sql.sites.all(e.id).filter((s) => s.actif && (siteId === null || s.id === siteId));
  return { entreprise: { nom: e.nom, logo: e.logo || null }, sites: sites.map((s) => ({ id: s.id, nom: s.nom, code: s.code, lien: lienQr(s) })) };
}
// Étiquettes QR des engins (planche A4 de 8 étiquettes de 105 × 74 mm), à coller dans la cabine : le QR ouvre
// la fiche de l'engin, déjà choisi. Engins en service seulement ; session du chef ou lien signé pour le portail.
const lienEngin = (g) => `${PRESTART_URL}/?e=${g.qr}`;
function etiquettes(e, enginId = null) {
  const sites = Object.fromEntries(sql.sites.all(e.id).map((s) => [s.id, s.nom]));
  const engins = sql.engins.all(e.id).filter((g) => g.actif && g.qr && (enginId === null || g.id === enginId));
  return { entreprise: { nom: e.nom, logo: e.logo || null },
    engins: engins.map((g) => ({ id: g.id, numero: g.numero, categorie: g.categorie, modele: g.modele,
      site: g.site_id ? sites[g.site_id] || '' : '', lien: lienEngin(g) })) };
}
const viergesImpression = (e) => Object.fromEntries(['lv', 'engin', 'foreuse'].map((type) =>
  [type, `${PRESTART_URL}/imprimer?vierge=${type}${e && e.marque ? `&m=${e.marque}` : ''}`]));
function ficheComplete(r) {
  const site = r.site_id ? sql.site.get(r.site_id, r.entreprise_id) : null;
  return { ...resumeLigne(r), donnees: JSON.parse(r.donnees), signature: r.signature, photos: r.photos ? JSON.parse(r.photos) : {},
    traite_note: r.traite_note, site_nom: site ? site.nom : '' };
}

// Manifeste de l'appli installée sur les téléphones d'une entreprise : son nom et son logo.
const MANIFESTE = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'manifest.webmanifest'), 'utf8'));
function manifesteEntreprise(e) {
  const v = iconesPretes(e) ? versionLogo(e) : null;
  const base = `/m/${e.marque}/${v}/icone-`;
  return {
    ...MANIFESTE,
    name: `Prestart · ${e.nom}`,
    short_name: 'Prestart',
    icons: v ? [
      { src: `${base}192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: `${base}512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: `${base}m512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ] : MANIFESTE.icons,
  };
}

function usage(e) {
  const mois = aujourdhui().slice(0, 7);
  let fiches = 0;
  for (const r of sql.fichesPeriode.all(e.id, `${mois}-01`, `${mois}-31`)) fiches += r.n;
  return { tenant: e.id, nom: e.nom, ...compteurs(e), fiches_mois: fiches, limites: limites(e), abonnement: etatAbonnement(e) };
}

// ------------------------------------------------------------------ connexions
function service(req) {
  if (!CLE_SERVICE) throw new ErreurHttp(503, 'Liaison avec le portail non configurée (SERVICE_API_KEY)');
  if (!egal(req.headers['x-service-key'] || '', CLE_SERVICE)) throw new ErreurHttp(401, 'Clé de service invalide');
}

const dernierPassage = new Map();
function appareil(req, { bloquer = true } = {}) {
  const jeton = String(req.headers['x-appareil'] || '');
  if (!jeton) throw new ErreurHttp(401, 'Téléphone non activé', { code: 'appareil' });
  const t = sql.telParJeton.get(empreinte(jeton));
  if (!t || !t.actif) throw new ErreurHttp(401, 'Ce téléphone n’est plus activé : demandez un nouveau code à votre chef', { code: 'appareil' });
  const e = sql.entreprise.get(t.entreprise_id);
  if (!e) throw new ErreurHttp(401, 'Entreprise inconnue', { code: 'appareil' });
  const ab = etatAbonnement(e);
  if (bloquer && ab.etat === 'bloque') throw new ErreurHttp(402, MESSAGE_BLOQUE, { code: 'abonnement', abonnement: ab });
  if (Date.now() - (dernierPassage.get(t.id) || 0) > 300_000) {
    dernierPassage.set(t.id, Date.now());
    sql.vuTel.run(maintenantIso(), t.id);
  }
  return { t, e, ab };
}

function cookies(req) {
  const out = {};
  for (const morceau of String(req.headers.cookie || '').split(';')) {
    const i = morceau.indexOf('=');
    if (i > 0) out[morceau.slice(0, i).trim()] = morceau.slice(i + 1).trim();
  }
  return out;
}

function session(req, { bloquer = true, admin = false } = {}) {
  const jeton = cookies(req)[COOKIE];
  const s = jeton ? sql.session.get(empreinte(jeton)) : null;
  if (!s || s.expire_le < Date.now()) {
    throw new ErreurHttp(401, 'Connectez-vous depuis le portail GOOD ENGINEERS', { code: 'session', portail: PORTAIL_URL });
  }
  const e = sql.entreprise.get(s.entreprise_id);
  if (!e) throw new ErreurHttp(401, 'Entreprise inconnue', { code: 'session', portail: PORTAIL_URL });
  const ab = etatAbonnement(e);
  if (bloquer && ab.etat === 'bloque') throw new ErreurHttp(402, MESSAGE_BLOQUE, { code: 'abonnement', abonnement: ab });
  if (admin && s.role !== 'admin') throw new ErreurHttp(403, 'Réservé à l’administrateur du compte de votre entreprise');
  return { s, e, ab };
}

// Jeton signé par le portail (HS256), à usage unique, destiné au module « prestart ».
function verifierJeton(jeton) {
  if (!SECRET_SSO) throw new ErreurHttp(503, 'Connexion par le portail non configurée (SSO_SHARED_SECRET)');
  const parts = String(jeton || '').split('.');
  if (parts.length !== 3) throw new ErreurHttp(401, 'Lien de connexion invalide');
  const [h, p, signature] = parts;
  let entete, charge;
  try {
    entete = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'));
    charge = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  } catch { throw new ErreurHttp(401, 'Lien de connexion invalide'); }
  if (!entete || entete.alg !== 'HS256') throw new ErreurHttp(401, 'Lien de connexion invalide');
  const attendue = crypto.createHmac('sha256', SECRET_SSO).update(`${h}.${p}`).digest();
  const recue = Buffer.from(signature, 'base64url');
  if (recue.length !== attendue.length || !crypto.timingSafeEqual(recue, attendue)) throw new ErreurHttp(401, 'Lien de connexion invalide');
  const maintenant = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(charge.aud) ? charge.aud : [charge.aud];
  if (charge.iss !== EMETTEUR_SSO || !aud.includes('prestart')) throw new ErreurHttp(401, 'Lien de connexion invalide');
  if (typeof charge.exp !== 'number' || charge.exp < maintenant - 5) throw new ErreurHttp(401, 'Lien de connexion expiré : repassez par le portail');
  if (typeof charge.nbf === 'number' && charge.nbf > maintenant + 5) throw new ErreurHttp(401, 'Lien de connexion pas encore valable');
  if (!charge.jti || !charge.sub || charge.ent == null) throw new ErreurHttp(401, 'Lien de connexion incomplet');
  sql.purgerJti.run(Date.now());
  try { sql.noterJti.run(String(charge.jti), (charge.exp + 120) * 1000); } catch { throw new ErreurHttp(401, 'Lien de connexion déjà utilisé : repassez par le portail'); }
  return charge;
}

function pageMessage(res, status, titre, message) {
  const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  envoyer(res, status, `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${echapper(titre)} — Prestart</title><link rel="stylesheet" href="/style.css"></head><body>
<header class="barre"><img src="/logo-ge.png" alt="GOOD ENGINEERS"><div class="nom">Prestart<small>par GOOD ENGINEERS</small></div></header>
<main><div class="porte"><h1>${echapper(titre)}</h1><p>${echapper(message)}</p>
<p><a class="btn noir" href="${echapper(PORTAIL_URL)}">Aller au portail GOOD ENGINEERS</a></p></div></main></body></html>`,
  'text/html; charset=utf-8');
}

function sso(req, res, url) {
  let charge;
  try { charge = verifierJeton(url.searchParams.get('token')); } catch (e) {
    if (e instanceof ErreurHttp) return pageMessage(res, e.status, 'Connexion impossible', e.message);
    throw e;
  }
  const e = sql.entreprise.get(String(charge.ent).toLowerCase());
  if (!e) return pageMessage(res, 403, 'Entreprise non reliée', 'Le module Prestart de votre entreprise n’est pas encore activé. Contactez GOOD ENGINEERS.');
  const jeton = jetonAleatoire();
  const role = String(charge.role || '').toLowerCase() === 'admin' ? 'admin' : 'chef';
  sql.purgerSessions.run(Date.now());
  sql.creerSession.run(empreinte(jeton), e.id, texte(charge.sub, 120), texte(charge.name || charge.sub, 120), role, Date.now() + DUREE_SESSION);
  const securise = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
  res.writeHead(303, {
    Location: '/superviseur',
    'Set-Cookie': `${COOKIE}=${jeton}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DUREE_SESSION / 1000}${securise ? '; Secure' : ''}`,
    'Cache-Control': 'no-store', ...ENTETES,
  });
  res.end();
}

// ------------------------------------------------------------------ règles des fiches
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
      rempli_le: rempliLe || maintenantIso(),
      donnees: { champs, reponses, defauts, commentaire: texte(p.commentaire, 2000) },
    },
  };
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
    statut: r.statut, nb_nc: r.nb_nc, nb_critiques: r.nb_critiques, rempli_le: r.rempli_le, site_id: r.site_id ?? null,
    traite_le: r.traite_le || null, traite_par: r.traite_par || null,
    pec_le: r.pec_le || null, pec_par: r.pec_par || null, pec_note: r.pec_note || null,
    points_nc: pointsNc(r.type, donnees),
  };
}

function rechercher(q, entrepriseId) {
  const cond = ['entreprise_id = ?'];
  const vals = [entrepriseId];
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('du') || '')) { cond.push('date >= ?'); vals.push(q.get('du')); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('au') || '')) { cond.push('date <= ?'); vals.push(q.get('au')); }
  if (FICHES[q.get('type')]) { cond.push('type = ?'); vals.push(q.get('type')); }
  if (['APTE', 'RESERVE', 'INAPTE'].includes(q.get('statut'))) { cond.push('statut = ?'); vals.push(q.get('statut')); }
  if (/^\d{1,9}$/.test(q.get('site') || '')) { cond.push('site_id = ?'); vals.push(Number(q.get('site'))); }
  if (q.get('ouverts') === '1') cond.push('nb_nc > 0 AND traite_le IS NULL');
  const texteRecherche = (q.get('q') || '').trim().slice(0, 60);
  if (texteRecherche) {
    cond.push("(equipement LIKE ? ESCAPE '\\' OR operateur LIKE ? ESCAPE '\\')");
    const motif = `%${texteRecherche.replace(/[\\%_]/g, (c) => '\\' + c)}%`;
    vals.push(motif, motif);
  }
  const lignes = db.prepare(`SELECT id, type, equipement, operateur, date, shift, statut, nb_nc, nb_critiques, rempli_le,
    traite_le, traite_par, donnees, site_id FROM prestarts WHERE ${cond.join(' AND ')} ORDER BY rempli_le DESC LIMIT 1000`).all(...vals);
  return lignes.map(resumeLigne);
}

function csv(lignes, nomsSites) {
  const cellule = (v) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // évite qu'un tableur interprète une formule
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const entete = ['Date', 'Shift', 'Site', 'Fiche', 'Équipement', 'Opérateur', 'Statut', 'Non conformes', 'Critiques',
    'Points non conformes', 'Rempli le', 'Traité le', 'Traité par'];
  const corps = lignes.map((r) => [r.date, r.shift, nomsSites[r.site_id] || '', FICHES[r.type]?.title || r.type, r.equipement,
    r.operateur, r.statut, r.nb_nc, r.nb_critiques, r.points_nc.map((p) => p.titre + (p.defaut ? ` (${p.defaut})` : '')).join(' | '),
    r.rempli_le, r.traite_le, r.traite_par].map(cellule).join(';'));
  return '﻿' + [entete.join(';'), ...corps].join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ gestion du parc (chef administrateur)
function nouveauCode() {
  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
    if (!sql.codeExiste.get(code)) return code;
  }
  throw new ErreurHttp(500, 'Impossible de créer un code');
}

function verifierLimite(e, quoi) {
  const n = compteurs(e)[quoi];
  const max = limites(e)[quoi];
  const noms = { engins: 'engin', telephones: 'téléphone', sites: 'site' };
  if (n >= max) {
    throw new ErreurHttp(403, `Limite du forfait atteinte : ${max} ${noms[quoi]}${max > 1 ? 's' : ''}. Demandez à GOOD ENGINEERS d’augmenter votre abonnement.`,
      { code: 'limite', quoi, limite: max });
  }
}

function parc(e) {
  const sites = sql.sites.all(e.id);
  const telephones = sql.telephones.all(e.id);
  const parSite = {};
  for (const t of telephones) if (t.actif) parSite[t.site_id] = (parSite[t.site_id] || 0) + 1;
  return {
    sites: sites.map((s) => ({ id: s.id, nom: s.nom, code: s.code, actif: Boolean(s.actif), telephones: parSite[s.id] || 0 })),
    engins: sql.engins.all(e.id).map((g) => ({ id: g.id, numero: g.numero, categorie: g.categorie, modele: g.modele, site_id: g.site_id, actif: Boolean(g.actif) })),
    telephones: telephones.map((t) => ({ ...t, actif: Boolean(t.actif) })),
    compteurs: compteurs(e), limites: limites(e),
  };
}

function siteDe(e, v, obligatoire) {
  if (v === undefined || v === null || v === '') {
    if (obligatoire) throw new ErreurHttp(400, 'Choisissez un site');
    return null;
  }
  const s = sql.site.get(Number(v), e.id);
  if (!s) throw new ErreurHttp(400, 'Site inconnu');
  return s;
}

async function gestion(req, res, route, methode, e) {
  if (route === '/api/superviseur/sites' && methode === 'POST') {
    const b = await lireCorps(req);
    const nom = texte(b.nom, 80);
    if (!nom) throw new ErreurHttp(400, 'Nom du site obligatoire');
    verifierLimite(e, 'sites');
    try { sql.creerSite.run(e.id, nom, nouveauCode(), maintenantIso()); } catch { throw new ErreurHttp(409, 'Ce site existe déjà'); }
    return envoyer(res, 201, parc(e));
  }
  let m = route.match(/^\/api\/superviseur\/sites\/(\d{1,9})(\/code)?$/);
  if (m && methode === 'POST') {
    const s = sql.site.get(Number(m[1]), e.id);
    if (!s) throw new ErreurHttp(404, 'Site introuvable');
    if (m[2]) { sql.codeSite.run(nouveauCode(), s.id, e.id); return envoyer(res, 200, parc(e)); }
    const b = await lireCorps(req);
    const nom = b.nom === undefined ? s.nom : texte(b.nom, 80);
    if (!nom) throw new ErreurHttp(400, 'Nom du site obligatoire');
    const actif = b.actif === undefined ? s.actif : (b.actif ? 1 : 0);
    if (actif && !s.actif) verifierLimite(e, 'sites');
    try { sql.majSite.run(nom, actif, s.id, e.id); } catch { throw new ErreurHttp(409, 'Ce site existe déjà'); }
    return envoyer(res, 200, parc(e));
  }
  if (route === '/api/superviseur/engins' && methode === 'POST') {
    const b = await lireCorps(req);
    const numero = texte(b.numero, 20).toUpperCase();
    if (!numero) throw new ErreurHttp(400, 'Numéro de l’engin obligatoire');
    const categorie = texte(b.categorie, 20);
    if (!CATEGORIES.includes(categorie)) throw new ErreurHttp(400, 'Type d’engin inconnu');
    const site = siteDe(e, b.site_id, false);
    verifierLimite(e, 'engins');
    try { sql.creerEngin.run(e.id, site ? site.id : null, numero, categorie, texte(b.modele, 40), maintenantIso(), codeEngin()); }
    catch { throw new ErreurHttp(409, `L’engin ${numero} existe déjà`); }
    return envoyer(res, 201, parc(e));
  }
  m = route.match(/^\/api\/superviseur\/engins\/(\d{1,9})$/);
  if (m && methode === 'POST') {
    const g = sql.engin.get(Number(m[1]), e.id);
    if (!g) throw new ErreurHttp(404, 'Engin introuvable');
    const b = await lireCorps(req);
    const categorie = b.categorie === undefined ? g.categorie : texte(b.categorie, 20);
    if (!CATEGORIES.includes(categorie)) throw new ErreurHttp(400, 'Type d’engin inconnu');
    const site = b.site_id === undefined ? (g.site_id ? { id: g.site_id } : null) : siteDe(e, b.site_id, false);
    const actif = b.actif === undefined ? g.actif : (b.actif ? 1 : 0);
    if (actif && !g.actif) verifierLimite(e, 'engins');
    sql.majEngin.run(site ? site.id : null, categorie, b.modele === undefined ? g.modele : texte(b.modele, 40), actif, g.id, e.id);
    return envoyer(res, 200, parc(e));
  }
  m = route.match(/^\/api\/superviseur\/telephones\/(\d{1,9})$/);
  if (m && methode === 'POST') {
    const t = sql.telephone.get(Number(m[1]), e.id);
    if (!t) throw new ErreurHttp(404, 'Téléphone introuvable');
    const b = await lireCorps(req);
    const nom = b.nom === undefined ? t.nom : texte(b.nom, 60);
    if (!nom) throw new ErreurHttp(400, 'Nom du téléphone obligatoire');
    const actif = b.actif === undefined ? t.actif : (b.actif ? 1 : 0);
    if (actif && !t.actif) verifierLimite(e, 'telephones');
    sql.majTel.run(nom, actif, t.id, e.id);
    return envoyer(res, 200, parc(e));
  }
  return false;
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
      if (taille > TAILLE_MAX) { reject(new ErreurHttp(413, 'Envoi trop volumineux')); req.destroy(); return; }
      morceaux.push(m);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(morceaux).toString('utf8') || '{}')); }
      catch { reject(new ErreurHttp(400, 'JSON invalide')); }
    });
    req.on('error', reject);
  });
}

function infosEntreprise(e) {
  return { id: e.id, nom: e.nom, logo: e.logo || null, marque: e.marque, logo_version: versionLogo(e), icones: iconesPretes(e) };
}

// ------------------------------------------------------------------ routes
async function api(req, res, url) {
  const route = url.pathname;
  const methode = req.method;

  if (route === '/api/sante' && methode === 'GET') return envoyer(res, 200, { ok: true });

  // --- liaison avec le portail GOOD ENGINEERS (clé de service)
  if (route.startsWith('/api/service/')) {
    service(req);
    if (route === '/api/service/enterprise' && methode === 'POST') {
      const e = enregistrerEntreprise(await lireCorps(req));
      return envoyer(res, 200, { tenant: e.id, ...usage(e) });
    }
    if (route === '/api/service/module-state' && methode === 'POST') {
      const b = await lireCorps(req);
      const id = texte(b.tenant, 64).toLowerCase();
      if (!sql.entreprise.get(id)) throw new ErreurHttp(404, 'Entreprise inconnue');
      const e = enregistrerEntreprise({ tenant: id, active: Boolean(b.active) });
      return envoyer(res, 200, { ok: true, abonnement: etatAbonnement(e) });
    }
    if ((route === '/api/service/usage' || route === '/api/service/metrics') && methode === 'GET') {
      const e = sql.entreprise.get(texte(url.searchParams.get('tenant'), 64).toLowerCase());
      if (!e) throw new ErreurHttp(404, 'Entreprise inconnue');
      if (route === '/api/service/usage') return envoyer(res, 200, usage(e));
      const du = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('start') || '') ? url.searchParams.get('start') : `${aujourdhui().slice(0, 7)}-01`;
      const au = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('end') || '') ? url.searchParams.get('end') : aujourdhui();
      const compte = { APTE: 0, RESERVE: 0, INAPTE: 0 };
      for (const r of sql.fichesPeriode.all(e.id, du, au)) compte[r.statut] = r.n;
      return envoyer(res, 200, { tenant: e.id, start: du, end: au, fiches: compte.APTE + compte.RESERVE + compte.INAPTE,
        apte: compte.APTE, reserve: compte.RESERVE, inapte: compte.INAPTE, defauts_ouverts: sql.ouvertsCompte.get(e.id).n });
    }
    const entrepriseLiee = (o) => (o.tenant ? sql.entreprise.get(texte(o.tenant, 64).toLowerCase())
      : o.forage ? sql.entrepriseParForage.get(texte(o.forage, 64))
        : o.mine ? sql.entrepriseParMine.get(texte(o.mine, 64)) : null);
    const ligneDefaut = (e) => {
      const sites = Object.fromEntries(sql.sites.all(e.id).map((x) => [x.id, x.nom]));
      return (r) => {
        const g = r.engin_id ? sql.enginId.get(r.engin_id, e.id) : null;
        return { ...resumeLigne(r), site_nom: sites[r.site_id] || '', impression: lienImpression(e, r.id),
          engin: g ? { numero: g.numero, categorie: g.categorie, modele: g.modele } : null };
      };
    };
    // Portail : affiches QR des sites de l'entreprise (une page par site ouvert), lien valable 12 h
    if (route === '/api/service/affiches' && methode === 'GET') {
      const e = entrepriseLiee(Object.fromEntries(url.searchParams));
      if (!e) throw new ErreurHttp(404, 'Le Prestart numérique n’est pas activé pour cette entreprise');
      const sites = sql.sites.all(e.id).filter((x) => x.actif).map((x) => ({ nom: x.nom }));
      const engins = sql.engins.all(e.id).filter((g) => g.actif).length;
      return envoyer(res, 200, { tenant: e.id, sites, lien: sites.length ? lienAffiches(e) : null,
        engins, lien_etiquettes: engins ? lienEtiquettes(e) : null });
    }
    // Maintenance de la plateforme : tous les défauts à traiter (200 au plus), critiques d'abord.
    if (route === '/api/service/defauts' && methode === 'GET') {
      const e = entrepriseLiee(Object.fromEntries(url.searchParams));
      if (!e) throw new ErreurHttp(404, 'Le Prestart numérique n’est pas activé pour cette entreprise');
      return envoyer(res, 200, { tenant: e.id, entreprise: { nom: e.nom }, abonnement: etatAbonnement(e),
        ouverts: sql.aTraiter.all(e.id).map(ligneDefaut(e)) });
    }
    // Maintenance de la plateforme : prise en charge (intervention planifiée, panne confirmée), puis réparation.
    const suivi = /^\/api\/service\/fiches\/([A-Za-z0-9-]{8,64})\/(pec|traiter)$/.exec(route);
    if (suivi && methode === 'POST') {
      const b = await lireCorps(req);
      const e = entrepriseLiee(b);
      if (!e) throw new ErreurHttp(404, 'Entreprise inconnue du Prestart');
      const par = texte(b.par, 80);
      if (!par) throw new ErreurHttp(400, 'Indiquez qui intervient');
      const note = texte(b.note, 500);
      const r = suivi[2] === 'pec'
        ? sql.prendreEnCharge.run(maintenantIso(), par, note, suivi[1], e.id)
        : sql.traiter.run(maintenantIso(), par, note, suivi[1], e.id);
      if (!r.changes) throw new ErreurHttp(404, 'Fiche introuvable ou déjà traitée');
      return envoyer(res, 200, { ok: true });
    }
    // Volet Santé & sécurité de la plateforme (GEDRILLING, GEMining) : fiches du jour, défauts à traiter,
    // fiches récentes avec leur lien d'impression, et fiches papier vierges (mode manuel).
    if (route === '/api/service/hse' && methode === 'GET') {
      const q = url.searchParams;
      const e = entrepriseLiee(Object.fromEntries(q));
      if (!e) {
        return envoyer(res, 404, { erreur: 'Le Prestart numérique n’est pas activé pour cette entreprise', code: 'absent',
          vierges: viergesImpression(null) });
      }
      const jour = aujourdhui();
      const jours = Math.min(Math.max(Number(q.get('jours')) || 7, 1), 31);
      const compte = { APTE: 0, RESERVE: 0, INAPTE: 0 };
      for (const r of sql.resume.all(e.id, jour)) compte[r.statut] = r.n;
      const ligne = ligneDefaut(e);
      return envoyer(res, 200, {
        tenant: e.id, entreprise: { nom: e.nom }, abonnement: etatAbonnement(e), jour, compte,
        total: compte.APTE + compte.RESERVE + compte.INAPTE,
        ouverts: sql.aTraiter.all(e.id).slice(0, 50).map(ligne),
        recentes: sql.recentes.all(e.id, ajouterJours(jour, -(jours - 1))).map(ligne),
        vierges: viergesImpression(e), prestart: PRESTART_URL,
      });
    }
    throw new ErreurHttp(404, 'Adresse inconnue');
  }

  // --- impression : fiche ouverte par un lien signé, ou fiche vierge au logo d'une entreprise
  if (route === '/api/affiche' && methode === 'GET') {
    const c = lireLienAffiches(url.searchParams.get('t'));
    const e = sql.entreprise.get(c.e);
    if (!e) throw new ErreurHttp(404, 'Entreprise introuvable');
    return envoyer(res, 200, affiches(e));
  }
  if (route === '/api/etiquettes' && methode === 'GET') {
    const c = lireLienEtiquettes(url.searchParams.get('t'));
    const e = sql.entreprise.get(c.e);
    if (!e) throw new ErreurHttp(404, 'Entreprise introuvable');
    return envoyer(res, 200, etiquettes(e));
  }
  if (route === '/api/impression' && methode === 'GET') {
    const c = lireLienImpression(url.searchParams.get('t'));
    const e = sql.entreprise.get(c.e);
    const r = e ? sql.une.get(c.f, e.id) : null;
    if (!r) throw new ErreurHttp(404, 'Fiche introuvable');
    return envoyer(res, 200, { fiche: ficheComplete(r), entreprise: { nom: e.nom, logo: e.logo || null } });
  }
  const marqueApi = /^\/api\/marque\/([A-Za-z0-9_-]{12})$/.exec(route);
  if (marqueApi && methode === 'GET') {
    const e = sql.entrepriseParMarque.get(marqueApi[1]);
    if (!e) throw new ErreurHttp(404, 'Introuvable');
    return envoyer(res, 200, { nom: e.nom, logo: e.logo || null });
  }

  // --- téléphones des opérateurs
  if (route === '/api/appareil/activer' && methode === 'POST') {
    controlerEssais(req, 'activation');
    const b = await lireCorps(req);
    const code = texte(b.code, 12).replace(/\D/g, '');
    const site = /^\d{6}$/.test(code) ? sql.siteParCode.get(code) : null;
    if (!site) { noterEchec(req, 'activation'); throw new ErreurHttp(400, 'Code incorrect : vérifiez le code donné par votre chef'); }
    const e = sql.entreprise.get(site.entreprise_id);
    const ab = etatAbonnement(e);
    if (ab.etat === 'bloque') throw new ErreurHttp(402, MESSAGE_BLOQUE, { code: 'abonnement', abonnement: ab });
    const exterieur = b.exterieur === true || b.exterieur === 1 || b.exterieur === '1' ? 1 : 0;
    const societe = exterieur ? texte(b.societe, 60) : '';
    if (exterieur && !societe) throw new ErreurHttp(400, 'Indiquez votre entreprise');
    // Téléphone déjà activé qui scanne le QR d'un autre site de la même entreprise : il y passe, sans
    // prendre une deuxième place du forfait. Venant d'une autre entreprise, il y libère sa place.
    const jetonActuel = String(req.headers['x-appareil'] || '');
    const actuel = jetonActuel ? sql.telParJeton.get(empreinte(jetonActuel)) : null;
    if (actuel && actuel.actif && actuel.entreprise_id === e.id) {
      const nom = texte(b.nom, 60) || actuel.nom;
      sql.deplacerTel.run(site.id, nom, exterieur, societe || null, actuel.id);
      return envoyer(res, 200, { deplace: true, telephone: { nom }, site: { nom: site.nom }, entreprise: infosEntreprise(e) });
    }
    verifierLimite(e, 'telephones');
    const jeton = jetonAleatoire();
    const nom = texte(b.nom, 60) || `Téléphone ${compteurs(e).telephones + 1}`;
    sql.creerTel.run(e.id, site.id, nom, empreinte(jeton), maintenantIso(), exterieur, societe || null);
    if (actuel && actuel.actif) sql.desactiverTel.run(actuel.id);
    return envoyer(res, 201, { jeton, telephone: { nom }, site: { nom: site.nom }, entreprise: infosEntreprise(e) });
  }
  if (route === '/api/appareil/icones' && methode === 'POST') {
    const { e } = appareil(req, { bloquer: false });
    const nouvelles = enregistrerIcones(e, await lireCorps(req));
    return envoyer(res, nouvelles ? 201 : 200, { ok: true, entreprise: infosEntreprise(sql.entreprise.get(e.id)) });
  }
  // Étiquette d'un engin que le téléphone n'a pas dans sa liste : engin d'un autre site, retiré, ou d'une autre entreprise.
  if (route === '/api/appareil/engin' && methode === 'GET') {
    const { t, e } = appareil(req, { bloquer: false });
    const code = String(url.searchParams.get('e') || '');
    const g = /^[a-z0-9]{6,16}$/.test(code) ? sql.enginParQr.get(e.id, code) : null;
    if (!g) throw new ErreurHttp(404, 'Cette étiquette ne correspond à aucun engin de votre entreprise', { code: 'inconnu' });
    const site = g.site_id ? sql.site.get(g.site_id, e.id) : null;
    return envoyer(res, 200, { numero: g.numero, categorie: g.categorie, modele: g.modele, actif: Boolean(g.actif),
      site: site ? { nom: site.nom } : null, ici: Boolean(g.actif) && (!g.site_id || g.site_id === t.site_id) });
  }
  if (route === '/api/appareil/config' && methode === 'GET') {
    const { t, e, ab } = appareil(req, { bloquer: false });
    const site = sql.site.get(t.site_id, e.id);
    return envoyer(res, 200, {
      entreprise: infosEntreprise(e), site: { nom: site ? site.nom : '' }, telephone: { nom: t.nom },
      abonnement: ab, engins: sql.enginsTelephone.all(e.id, t.site_id),
    });
  }
  if (route === '/api/prestarts' && methode === 'POST') {
    const { t, e } = appareil(req);
    const v = valider(await lireCorps(req));
    const l = v.ligne;
    const engin = sql.enginParNumero.get(e.id, l.equipement);
    if (!engin) throw new ErreurHttp(400, `Engin ${l.equipement} inconnu : demandez à votre chef de l’enregistrer dans le Prestart`);
    const r = sql.inserer.run(l.id, l.type, engin.numero, l.operateur, l.date, l.shift, v.ev.statut, v.ev.nc, v.ev.critiques,
      l.rempli_le, maintenantIso(), JSON.stringify(l.donnees), v.signature, v.photos ? JSON.stringify(v.photos) : null,
      e.id, t.site_id, t.id, engin.id);
    const deja = r.changes === 0;
    if (deja) {
      const ex = sql.statut.get(l.id);
      if (!ex || ex.entreprise_id !== e.id) throw new ErreurHttp(409, 'Identifiant de fiche déjà utilisé');
      return envoyer(res, 200, { ok: true, id: l.id, statut: ex.statut, deja: true });
    }
    return envoyer(res, 201, { ok: true, id: l.id, statut: v.ev.statut, deja: false });
  }

  // --- espace des chefs (connexion depuis le portail)
  if (route === '/api/superviseur/moi' && methode === 'GET') {
    const { s, e, ab } = session(req, { bloquer: false });
    return envoyer(res, 200, {
      utilisateur: s.utilisateur, nom: s.nom, role: s.role, entreprise: infosEntreprise(e), abonnement: ab,
      compteurs: compteurs(e), limites: limites(e), portail: PORTAIL_URL,
    });
  }
  if (route === '/api/superviseur/deconnexion' && methode === 'POST') {
    const jeton = cookies(req)[COOKIE];
    if (jeton) sql.finSession.run(empreinte(jeton));
    return envoyer(res, 200, { ok: true, portail: PORTAIL_URL }, undefined, { 'Set-Cookie': `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` });
  }
  if (route === '/api/superviseur/icones' && methode === 'POST') {
    const { e } = session(req, { bloquer: false });
    const nouvelles = enregistrerIcones(e, await lireCorps(req));
    return envoyer(res, nouvelles ? 201 : 200, { ok: true, entreprise: infosEntreprise(sql.entreprise.get(e.id)) });
  }
  if (route.startsWith('/api/superviseur/')) {
    const lecture = methode === 'GET';
    const { e } = session(req, { admin: !lecture && !/\/traiter$/.test(route) });
    if (route === '/api/superviseur/resume' && lecture) {
      const jour = aujourdhui();
      const compte = { APTE: 0, RESERVE: 0, INAPTE: 0 };
      for (const r of sql.resume.all(e.id, jour)) compte[r.statut] = r.n;
      const ouverts = sql.aTraiter.all(e.id).map(resumeLigne);
      return envoyer(res, 200, { jour, compte, total: compte.APTE + compte.RESERVE + compte.INAPTE, ouverts });
    }
    if (route === '/api/superviseur/parc' && lecture) return envoyer(res, 200, parc(e));
    if (route === '/api/superviseur/affiche' && lecture) {
      const site = url.searchParams.get('site');
      return envoyer(res, 200, affiches(e, site ? siteDe(e, site, true).id : null));
    }
    if (route === '/api/superviseur/etiquettes' && lecture) {
      const id = url.searchParams.get('engin');
      if (id !== null && !/^\d{1,9}$/.test(id)) throw new ErreurHttp(400, 'Engin inconnu');
      const j = etiquettes(e, id === null ? null : Number(id));
      if (id !== null && !j.engins.length) throw new ErreurHttp(404, 'Engin introuvable ou retiré');
      return envoyer(res, 200, j);
    }
    if (route === '/api/superviseur/fiches' && lecture) {
      return envoyer(res, 200, { fiches: rechercher(url.searchParams, e.id) });
    }
    if (route === '/api/superviseur/export.csv' && lecture) {
      const noms = Object.fromEntries(sql.sites.all(e.id).map((s) => [s.id, s.nom]));
      return envoyer(res, 200, csv(rechercher(url.searchParams, e.id), noms), 'text/csv; charset=utf-8',
        { 'Content-Disposition': `attachment; filename="prestarts-${aujourdhui()}.csv"` });
    }
    const m = route.match(/^\/api\/superviseur\/fiches\/([A-Za-z0-9-]{8,64})(\/traiter)?$/);
    if (m && lecture && !m[2]) {
      const r = sql.une.get(m[1], e.id);
      if (!r) throw new ErreurHttp(404, 'Fiche introuvable');
      return envoyer(res, 200, ficheComplete(r));
    }
    if (m && methode === 'POST' && m[2]) {
      const corps = await lireCorps(req);
      const par = texte(corps.par, 80);
      if (!par) throw new ErreurHttp(400, 'Indiquez qui a traité le défaut');
      const r = sql.traiter.run(maintenantIso(), par, texte(corps.note, 500), m[1], e.id);
      if (!r.changes) throw new ErreurHttp(404, 'Fiche introuvable');
      return envoyer(res, 200, { ok: true });
    }
    if (!lecture && (await gestion(req, res, route, methode, e)) !== false) return undefined;
  }
  throw new ErreurHttp(404, 'Adresse inconnue');
}

function fichier(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return envoyer(res, 405, { erreur: 'Méthode non permise' });
  let chemin;
  try { chemin = decodeURIComponent(url.pathname); } catch { return envoyer(res, 400, { erreur: 'Adresse invalide' }); }
  if (chemin === '/sso' || chemin === '/sso/') return sso(req, res, url);
  const marque = /^\/m\/([A-Za-z0-9_-]{12})\/(?:manifest\.webmanifest|([0-9a-f]{16})\/icone-(180|192|512|m512)\.png)$/.exec(chemin);
  if (marque) {
    const e = sql.entrepriseParMarque.get(marque[1]);
    if (!e) return envoyer(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
    if (!marque[2]) return envoyer(res, 200, manifesteEntreprise(e), MIME['.webmanifest'], { 'Cache-Control': 'no-cache' });
    const icone = sql.icone.get(e.id, marque[3]);
    if (!icone || icone.version !== marque[2]) return envoyer(res, 404, 'Introuvable', 'text/plain; charset=utf-8');
    return envoyer(res, 200, Buffer.from(icone.png), 'image/png', { 'Cache-Control': 'public, max-age=31536000, immutable' });
  }
  if (chemin === '/') chemin = '/index.html';
  if (chemin === '/superviseur' || chemin === '/superviseur/') chemin = '/superviseur.html';
  if (chemin === '/imprimer' || chemin === '/imprimer/') chemin = '/imprimer.html';
  if (chemin === '/affiche' || chemin === '/affiche/') chemin = '/affiche.html';
  if (chemin === '/etiquettes' || chemin === '/etiquettes/') chemin = '/etiquettes.html';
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
    if (!res.headersSent) envoyer(res, status, { erreur: status === 500 ? 'Erreur du serveur' : e.message, ...(e.extra || {}) });
  }
});

if (require.main === module) {
  serveur.listen(PORT, () => {
    console.log(`Prestart GOOD ENGINEERS prêt sur le port ${PORT} (données : ${DATA_DIR})`);
    if (!CLE_SERVICE) console.warn('Attention : SERVICE_API_KEY n’est pas défini, le portail ne peut pas gérer les abonnements.');
    if (!SECRET_SSO) console.warn('Attention : SSO_SHARED_SECRET n’est pas défini, les chefs ne peuvent pas se connecter depuis le portail.');
  });
  const arreter = () => { serveur.close(() => { db.close(); process.exit(0); }); };
  process.on('SIGTERM', arreter);
  process.on('SIGINT', arreter);
}

module.exports = { db, enregistrerEntreprise, etatAbonnement, usage, sql };
