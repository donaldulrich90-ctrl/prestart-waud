'use strict';
/* Fabrique un lien de connexion à l'espace chef d'une entreprise, comme le portail GOOD ENGINEERS
   (jeton signé avec SSO_SHARED_SECRET, valable 10 minutes, une seule fois).

   node outils/lien-chef.js <entreprise> <nom de la personne> [admin|chef]

   Dans Coolify : onglet Terminal de l'application (SSO_SHARED_SECRET y est déjà défini). */
const crypto = require('node:crypto');

const [entreprise, nom, role = 'admin'] = process.argv.slice(2);
const secret = process.env.SSO_SHARED_SECRET;
if (!entreprise || !nom) { console.error('Usage : node outils/lien-chef.js <entreprise> <nom> [admin|chef]'); process.exit(1); }
if (!secret) { console.error('SSO_SHARED_SECRET n’est pas défini.'); process.exit(1); }

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const maintenant = Math.floor(Date.now() / 1000);
const charge = {
  iss: process.env.SSO_ISSUER || 'portail-ge', aud: 'prestart', sub: nom, role, ent: entreprise, name: nom,
  iat: maintenant, nbf: maintenant - 5, exp: maintenant + 600, jti: crypto.randomUUID().replace(/-/g, ''),
};
const tete = b64({ alg: 'HS256', typ: 'JWT' });
const corps = b64(charge);
const signature = crypto.createHmac('sha256', secret).update(`${tete}.${corps}`).digest('base64url');
const base = (process.env.PRESTART_URL || 'https://prestart.faeststore.com').replace(/\/+$/, '');
console.log(`${base}/sso?token=${tete}.${corps}.${signature}`);
