'use strict';
/* Prestart GOOD ENGINEERS — marque du client : logo de l'entreprise en grand, GOOD ENGINEERS en petit,
   et icône de l'appli installée tirée du logo de l'entreprise. */
self.PrestartMarque = (() => {
  const LOGO_GE = '/logo-ge.png';

  // En-tête : logo du client en grand ; « par [blason] GOOD ENGINEERS » en petit.
  // lieu : à côté du nom (le site, sur le téléphone) ; sousTitre : devant « par GOOD ENGINEERS ».
  function entete(entreprise, sousTitre, lieu) {
    const barre = document.querySelector('.barre');
    if (!barre) return;
    const img = barre.querySelector(':scope > img');
    const nom = barre.querySelector('.nom');
    const el = (tag, attrs, ...enfants) => {
      const n = document.createElement(tag);
      for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
      n.append(...enfants.filter((x) => x !== null && x !== undefined && x !== ''));
      return n;
    };
    // Sur un téléphone, le logo porte déjà le nom de l'entreprise : on n'écrit que le site à côté (voir style.css).
    barre.classList.toggle('avec-logo', Boolean(entreprise && entreprise.logo && lieu));
    if (entreprise) {
      img.src = entreprise.logo || LOGO_GE;
      img.alt = entreprise.nom;
      img.className = entreprise.logo ? 'logo-client' : '';
      nom.replaceChildren(el('span', { class: 'titre' }, el('span', { class: 'ent' }, entreprise.nom), lieu ? el('span', { class: 'lieu' }, lieu) : null),
        el('small', {}, sousTitre ? `${sousTitre} · ` : '', `${self.PrestartLangue ? self.PrestartLangue.t('par') : 'par'} `,
          el('img', { class: 'mini-ge', src: LOGO_GE, alt: '' }), 'GOOD ENGINEERS'));
    } else {
      img.src = LOGO_GE;
      img.alt = 'GOOD ENGINEERS';
      img.className = '';
      nom.replaceChildren(el('span', { class: 'titre' }, 'Prestart'), el('small', {}, 'GOOD ENGINEERS'));
    }
  }

  // Fond de l'icône : la couleur du bord du logo s'il est opaque, sinon blanc (ou sombre pour un logo clair).
  function fond(img) {
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, 48, 48);
    const px = g.getImageData(0, 0, 48, 48).data;
    const coin = [0, 47 * 4, 47 * 48 * 4, (47 * 48 + 47) * 4].map((i) => [px[i], px[i + 1], px[i + 2], px[i + 3]]);
    if (coin.every((p) => p[3] > 250)) {
      const [r, gr, b] = [0, 1, 2].map((k) => Math.round(coin.reduce((s, p) => s + p[k], 0) / 4));
      return `rgb(${r},${gr},${b})`;
    }
    let somme = 0, n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] > 128) { somme += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255; n += 1; }
    }
    return n && somme / n > 0.8 ? '#1f2a37' : '#ffffff';
  }

  function dessiner(img, cote, part, couleur) {
    const c = document.createElement('canvas');
    c.width = c.height = cote;
    const g = c.getContext('2d');
    g.fillStyle = couleur;
    g.fillRect(0, 0, cote, cote);
    const r = Math.min((cote * part) / img.naturalWidth, (cote * part) / img.naturalHeight);
    const w = img.naturalWidth * r, h = img.naturalHeight * r;
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (cote - w) / 2, (cote - h) / 2, w, h);
    return c.toDataURL('image/png');
  }

  async function fabriquerIcones(logo) {
    const img = new Image();
    img.src = logo;
    await img.decode();
    const couleur = fond(img);
    // « maskable » : Android découpe l'icône en rond ou en carré arrondi, le logo reste dans la zone centrale.
    return { 180: dessiner(img, 180, 0.82, couleur), 192: dessiner(img, 192, 0.82, couleur),
      512: dessiner(img, 512, 0.82, couleur), m512: dessiner(img, 512, 0.6, couleur) };
  }

  // Fabrique et envoie les icônes si l'entreprise a un logo mais pas encore d'icônes. Renvoie la nouvelle fiche entreprise.
  async function preparerIcones(entreprise, adresse, entetes) {
    if (!entreprise || !entreprise.logo || !entreprise.logo_version || entreprise.icones) return null;
    try {
      const icones = await fabriquerIcones(entreprise.logo);
      const r = await fetch(adresse, { method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', ...(entetes || {}) },
        body: JSON.stringify({ version: entreprise.logo_version, icones }) });
      return r.ok ? (await r.json()).entreprise : null;
    } catch { return null; }
  }

  // Appli installée sur le téléphone : manifeste et icônes de l'entreprise.
  function appliquerIcones(entreprise) {
    const mettre = (rel, href) => {
      const l = document.querySelector(`link[rel="${rel}"]`);
      if (l && l.getAttribute('href') !== href) l.setAttribute('href', href);
    };
    const base = entreprise && entreprise.marque && entreprise.icones ? `/m/${entreprise.marque}/${entreprise.logo_version}/icone-` : null;
    mettre('manifest', entreprise && entreprise.marque ? `/m/${entreprise.marque}/manifest.webmanifest` : '/manifest.webmanifest');
    mettre('apple-touch-icon', base ? `${base}180.png` : '/icons/icon-192.png');
    mettre('icon', base ? `${base}192.png` : '/icons/icon-192.png');
    document.title = entreprise ? `Prestart · ${entreprise.nom}` : 'Prestart · GOOD ENGINEERS';
  }

  return { entete, fabriquerIcones, preparerIcones, appliquerIcones };
})();
