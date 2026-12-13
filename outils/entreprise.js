'use strict';
/* Crée ou met à jour une entreprise cliente directement dans la base, sans passer par le portail
   (dépannage, essais, ou avant que le portail ne gère le module Prestart).

   node outils/entreprise.js <identifiant> ["Nom"] [--engins N] [--telephones N] [--sites N]
                             [--fin AAAA-MM-JJ | --sans-fin] [--logo image.png] [--suspendre | --reactiver]

   Exemple : node outils/entreprise.js good-engineers "GOOD ENGINEERS" --engins 30 --telephones 15 --sites 2
   Dans Coolify : onglet Terminal de l'application, puis la même commande (la base est dans /data). */
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
if (!args.length || args[0].startsWith('--')) {
  console.error('Usage : node outils/entreprise.js <identifiant> ["Nom"] [--engins N] [--telephones N] [--sites N] [--fin AAAA-MM-JJ] [--logo image.png] [--suspendre|--reactiver]');
  process.exit(1);
}
const corps = { tenant: args[0] };
for (let i = 1; i < args.length; i++) {
  const a = args[i];
  const suivant = () => { if (i + 1 >= args.length) { console.error(`Valeur manquante après ${a}`); process.exit(1); } return args[++i]; };
  if (a === '--engins') corps.max_engins = suivant();
  else if (a === '--telephones') corps.max_telephones = suivant();
  else if (a === '--sites') corps.max_sites = suivant();
  else if (a === '--fin') corps.fin = suivant();
  else if (a === '--sans-fin') corps.fin = null;
  else if (a === '--suspendre') corps.active = false;
  else if (a === '--reactiver') corps.active = true;
  else if (a === '--logo') {
    const fichier = suivant();
    const ext = path.extname(fichier).toLowerCase();
    const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' }[ext];
    if (!type) { console.error('Logo : PNG, JPEG, WebP ou GIF'); process.exit(1); }
    corps.logo = `data:${type};base64,${fs.readFileSync(fichier).toString('base64')}`;
  } else if (!a.startsWith('--') && !corps.name) corps.name = a;
  else { console.error(`Option inconnue : ${a}`); process.exit(1); }
}

const { enregistrerEntreprise, usage } = require('../server.js');
try {
  const e = enregistrerEntreprise(corps);
  console.log(JSON.stringify(usage(e), null, 2));
} catch (e) {
  console.error(`Erreur : ${e.message}`);
  process.exit(1);
}
