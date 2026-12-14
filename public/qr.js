'use strict';
/* QR code (norme ISO/IEC 18004), mode octets, versions 1 à 40, sans dépendance.
   PrestartQR.matrice(texte, niveau) → { taille, modules: lignes de booléens (true = noir) }
   PrestartQR.svg(texte, { niveau: 'M', marge: 4 }) → image SVG à imprimer, nette à toute taille. */
(() => {
  const NIVEAUX = { L: 0, M: 1, Q: 2, H: 3 };
  const BITS_FORMAT = [1, 0, 3, 2]; // L, M, Q, H
  // Octets de correction par bloc et nombre de blocs, par niveau puis par version (indice 0 inutilisé)
  const ECC_PAR_BLOC = [
    [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  ];
  const NB_BLOCS = [
    [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
  ];

  const bit = (x, i) => ((x >>> i) & 1) !== 0;

  function modulesBruts(v) {
    let n = (16 * v + 128) * v + 64;
    if (v >= 2) {
      const na = Math.floor(v / 7) + 2;
      n -= (25 * na - 10) * na - 55;
      if (v >= 7) n -= 36;
    }
    return n;
  }
  const octetsDonnees = (v, n) => Math.floor(modulesBruts(v) / 8) - ECC_PAR_BLOC[n][v] * NB_BLOCS[n][v];

  // ---------------------------------------------------------------- Reed-Solomon sur GF(256), polynôme 0x11D
  function mult(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >>> 7) * 0x11d);
      z ^= ((y >>> i) & 1) * x;
    }
    return z;
  }
  function diviseur(degre) {
    const r = new Array(degre).fill(0);
    r[degre - 1] = 1;
    let racine = 1;
    for (let i = 0; i < degre; i++) {
      for (let j = 0; j < r.length; j++) {
        r[j] = mult(r[j], racine);
        if (j + 1 < r.length) r[j] ^= r[j + 1];
      }
      racine = mult(racine, 2);
    }
    return r;
  }
  function reste(donnees, div) {
    const r = div.map(() => 0);
    for (const b of donnees) {
      const f = b ^ r.shift();
      r.push(0);
      div.forEach((c, i) => { r[i] ^= mult(c, f); });
    }
    return r;
  }

  // ---------------------------------------------------------------- codage des données
  function octetsUtf8(texte) {
    return Array.from(new TextEncoder().encode(String(texte)));
  }

  function coder(octets, n) {
    let v = 1;
    for (; v <= 40; v++) {
      const bitsCompte = v <= 9 ? 8 : 16;
      if (4 + bitsCompte + octets.length * 8 <= octetsDonnees(v, n) * 8) break;
    }
    if (v > 40) throw new Error('Texte trop long pour un QR code');
    const bits = [];
    const ajouter = (val, nb) => { for (let i = nb - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    ajouter(0b0100, 4); // mode octets
    ajouter(octets.length, v <= 9 ? 8 : 16);
    for (const o of octets) ajouter(o, 8);
    const capacite = octetsDonnees(v, n) * 8;
    ajouter(0, Math.min(4, capacite - bits.length));
    ajouter(0, (8 - (bits.length % 8)) % 8);
    for (let p = 0xec; bits.length < capacite; p ^= 0xec ^ 0x11) ajouter(p, 8);
    const donnees = [];
    for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
    return { v, donnees };
  }

  function entrelacer(donnees, v, n) {
    const nb = NB_BLOCS[n][v];
    const ecc = ECC_PAR_BLOC[n][v];
    const total = Math.floor(modulesBruts(v) / 8);
    const courts = nb - (total % nb);
    const longCourt = Math.floor(total / nb);
    const div = diviseur(ecc);
    const blocs = [];
    for (let i = 0, k = 0; i < nb; i++) {
      const d = donnees.slice(k, k + longCourt - ecc + (i < courts ? 0 : 1));
      k += d.length;
      const e = reste(d, div);
      if (i < courts) d.push(0);
      blocs.push(d.concat(e));
    }
    const sortie = [];
    for (let i = 0; i < blocs[0].length; i++) {
      blocs.forEach((b, j) => { if (i !== longCourt - ecc || j >= courts) sortie.push(b[i]); });
    }
    return sortie;
  }

  // ---------------------------------------------------------------- dessin
  function positionsAlignement(v, taille) {
    if (v === 1) return [];
    const na = Math.floor(v / 7) + 2;
    const pas = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2;
    const r = [6];
    for (let p = taille - 7; r.length < na; p -= pas) r.splice(1, 0, p);
    return r;
  }

  function matrice(texte, niveau = 'M', masqueImpose = null) {
    const n = NIVEAUX[niveau] ?? 1;
    const { v, donnees } = coder(octetsUtf8(texte), n);
    const taille = v * 4 + 17;
    const m = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const fonction = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const poser = (x, y, noir) => { m[y][x] = noir; fonction[y][x] = true; };

    for (let i = 0; i < taille; i++) { poser(6, i, i % 2 === 0); poser(i, 6, i % 2 === 0); }
    const reperes = (cx, cy) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx; const y = cy + dy;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && x < taille && y >= 0 && y < taille) poser(x, y, d !== 2 && d !== 4);
      }
    };
    reperes(3, 3); reperes(taille - 4, 3); reperes(3, taille - 4);
    const al = positionsAlignement(v, taille);
    for (let i = 0; i < al.length; i++) for (let j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) poser(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    const format = (masque) => {
      const d = (BITS_FORMAT[n] << 3) | masque;
      let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const bits = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) poser(8, i, bit(bits, i));
      poser(8, 7, bit(bits, 6)); poser(8, 8, bit(bits, 7)); poser(7, 8, bit(bits, 8));
      for (let i = 9; i < 15; i++) poser(14 - i, 8, bit(bits, i));
      for (let i = 0; i < 8; i++) poser(taille - 1 - i, 8, bit(bits, i));
      for (let i = 8; i < 15; i++) poser(8, taille - 15 + i, bit(bits, i));
      poser(8, taille - 8, true);
    };
    format(0);
    if (v >= 7) {
      let r = v;
      for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
      const bits = (v << 12) | r;
      for (let i = 0; i < 18; i++) {
        const a = taille - 11 + (i % 3); const b = Math.floor(i / 3);
        poser(a, b, bit(bits, i)); poser(b, a, bit(bits, i));
      }
    }

    const mots = entrelacer(donnees, v, n);
    let k = 0;
    for (let droite = taille - 1; droite >= 1; droite -= 2) {
      if (droite === 6) droite = 5;
      for (let vert = 0; vert < taille; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = droite - j;
          const y = ((droite + 1) & 2) === 0 ? taille - 1 - vert : vert;
          if (!fonction[y][x] && k < mots.length * 8) { m[y][x] = bit(mots[k >>> 3], 7 - (k & 7)); k++; }
        }
      }
    }

    const MASQUES = [
      (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
      (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
    ];
    const masquer = (q) => {
      for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) if (!fonction[y][x] && MASQUES[q](x, y)) m[y][x] = !m[y][x];
    };
    // Pénalités de la norme : suites de même couleur, carrés 2×2, motifs de repère, équilibre noir/blanc
    const penalite = () => {
      let p = 0; let noirs = 0;
      const lignes = (lire) => {
        for (let a = 0; a < taille; a++) {
          let suite = 1;
          for (let b = 1; b <= taille; b++) {
            if (b < taille && lire(a, b) === lire(a, b - 1)) suite++;
            else { if (suite >= 5) p += 3 + (suite - 5); suite = 1; }
          }
          const motif = (debut, seq) => seq.every((c, i) => (debut + i < 0 || debut + i >= taille ? c === 0 : (lire(a, debut + i) ? 1 : 0) === c));
          for (let b = -4; b < taille; b++) {
            if (motif(b, [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0]) || motif(b, [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1])) p += 40;
          }
        }
      };
      lignes((a, b) => m[a][b]);
      lignes((a, b) => m[b][a]);
      for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) {
        if (m[y][x]) noirs++;
        if (x < taille - 1 && y < taille - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
      }
      const total = taille * taille;
      p += (Math.ceil(Math.abs(noirs * 20 - total * 10) / total) - 1) * 10;
      return p;
    };
    let meilleur = 0; let min = Infinity;
    for (let q = 0; q < 8; q++) {
      if (masqueImpose !== null && q !== masqueImpose) continue;
      masquer(q); format(q);
      const p = penalite();
      if (p < min) { min = p; meilleur = q; }
      masquer(q);
    }
    masquer(meilleur); format(meilleur);
    return { version: v, taille, masque: meilleur, modules: m };
  }

  function svg(texte, { niveau = 'M', marge = 4, couleur = '#000' } = {}) {
    const { taille, modules } = matrice(texte, niveau);
    const cote = taille + 2 * marge;
    let chemin = '';
    for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) if (modules[y][x]) chemin += `M${x + marge},${y + marge}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cote} ${cote}" shape-rendering="crispEdges" role="img">`
      + `<rect width="${cote}" height="${cote}" fill="#fff"/><path d="${chemin}" fill="${couleur}"/></svg>`;
  }

  const api = { matrice, svg };
  if (typeof self !== 'undefined') self.PrestartQR = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
