'use strict';
/* Liste des phrases à enregistrer pour avoir la voix dans une autre langue (mooré, dioula…).
   Usage : node outils/textes-voix.js > textes-a-enregistrer.csv
   Chaque ligne donne le nom du fichier à créer dans public/audio/<langue>/ et la phrase française à traduire. */
const path = require('node:path');

global.self = global;
global.window = global;
global.document = { querySelector: () => null };
require(path.join(__dirname, '..', 'public', 'simple.js'));
const FICHES = require(path.join(__dirname, '..', 'shared', 'fiches.json'));
const { PHRASES, consignePoint } = global.PrestartSimple;

const cellule = (v) => (/[";\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
const lignes = [['Fichier', 'Écran', 'Phrase en français à dire dans la langue']];
for (const [cle, texte] of Object.entries(PHRASES)) lignes.push([`${cle}.mp3`, 'Commun', texte]);
for (const f of Object.values(FICHES)) {
  for (const s of f.sections) for (const it of s.items) lignes.push([`${it.id}.mp3`, `${f.title} · ${s.num}. ${s.title}`, consignePoint(it)]);
}
process.stdout.write(`﻿${lignes.map((l) => l.map(cellule).join(';')).join('\r\n')}\r\n`);
