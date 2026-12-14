'use strict';
/* Vérifie que chaque texte de l'appli opérateur et des fiches a sa traduction dans chaque langue.
   Usage : node outils/verifier-langues.js   (à lancer après avoir modifié l'appli ou shared/fiches.json) */
const fs = require('node:fs');
const path = require('node:path');

global.self = global;
const L = require(path.join(__dirname, '..', 'public', 'langues.js'));
const racine = path.join(__dirname, '..');
const traduits = new Map(L.TEXTES.map(([fr, ...autres]) => [fr, autres]));
const manques = new Set();
const verifier = (fr, ou) => { if (fr && !traduits.has(fr)) manques.add(`${ou} : ${fr}`); };

// textes passés à t(…) dans l'appli
for (const fichier of ['public/app.js', 'public/simple.js']) {
  const src = fs.readFileSync(path.join(racine, fichier), 'utf8');
  for (const m of src.matchAll(/\bt\(((?:[^()]|\([^()]*\))*)\)/g)) {
    const lits = [...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((x) => x[1]);
    // le premier texte (ou les deux branches d'un « ? : ») ; pas les séparateurs passés en valeur
    for (const lit of lits) if (/[A-Za-zÀ-ÿ]/.test(lit)) verifier(lit, fichier);
  }
  for (const bloc of ['const PHRASES = {', 'const RESULTATS = {', 'const LIBELLE = {']) {
    const i = src.indexOf(bloc);
    if (i < 0) continue;
    const texte = src.slice(i, src.indexOf('};', i));
    for (const x of texte.matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/\s/.test(x[1]) || /^[A-ZÀ-Ý]/.test(x[1])) verifier(x[1], `${fichier} (${bloc.split(' ')[1]})`);
  }
}
// textes des fiches
const fiches = JSON.parse(fs.readFileSync(path.join(racine, 'shared', 'fiches.json'), 'utf8'));
for (const f of Object.values(fiches)) {
  verifier(f.title, f.id);
  for (const r of f.roles || []) { verifier(r, f.id); verifier(r.replace(/\s*\(.*\)$/, ''), f.id); }
  for (const c of f.fields) { verifier(c.label, f.id); for (const o of c.options || []) verifier(o, f.id); }
  for (const s of f.sections) {
    verifier(s.title, f.id); verifier(s.sub, f.id);
    for (const it of s.items) { verifier(it.title, it.id); verifier(it.sub, it.id); for (const o of it.options || []) verifier(o, it.id); }
  }
}
// chaque ligne a toutes ses langues, sans case vide
const nb = L.LANGUES.length - 1;
for (const [fr, ...autres] of L.TEXTES) if (autres.length !== nb || autres.some((x) => !x)) manques.add(`ligne incomplète : ${fr}`);
const doublons = L.TEXTES.map((x) => x[0]).filter((x, i, a) => a.indexOf(x) !== i);
for (const d of doublons) manques.add(`ligne en double : ${d}`);

if (manques.size) {
  console.error(`${manques.size} texte(s) sans traduction :\n${[...manques].join('\n')}`);
  process.exit(1);
}
console.log(`Traductions complètes : ${L.TEXTES.length} textes en ${L.LANGUES.map((x) => x[1]).join(', ')}.`);
