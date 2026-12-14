'use strict';
/* Étiquettes QR des engins, à coller dans la cabine (ou près du poste de conduite) : l'opérateur scanne
   l'étiquette avec un téléphone déjà activé et la fiche de cet engin s'ouvre, l'engin déjà choisi.
   Planche A4 de 8 étiquettes de 105 × 74 mm (2 colonnes, 4 rangées).
   /etiquettes (tous les engins en service) ou /etiquettes?engin=<id> depuis l'espace chef ;
   /etiquettes?t=<lien signé> depuis le portail. */
(() => {
  const $ = (s) => document.querySelector(s);
  const IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;
  const PAR_PAGE = 8;
  const el = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte != null) e.textContent = texte; return e; };
  const CATEG = {
    lv: { nom: 'Véhicule léger (LV)', dessin: 'pickup', couleur: '#1F4E8C' },
    engin: { nom: 'Engin lourd', dessin: 'tombereau', couleur: '#B35400' },
    foreuse: { nom: 'Foreuse', dessin: 'foreuse', couleur: '#2D6A3E' },
  };
  // le modèle choisit le dessin d'un engin lourd (pelle, chargeuse…)
  const DESSIN_MODELE = [[/pelle|excavat/, 'pelle'], [/chargeu|loader/, 'chargeuse'], [/bull|dozer/, 'bulldozer'],
    [/nivel|grader/, 'niveleuse'], [/tombereau|dumper|camion|benne/, 'tombereau']];
  const sansAccent = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  function dessin(g) {
    if (g.categorie === 'engin') {
      const m = DESSIN_MODELE.find(([re]) => re.test(sansAccent(g.modele)));
      if (m) return m[1];
    }
    return (CATEG[g.categorie] || CATEG.engin).dessin;
  }
  const CONSIGNE = [
    ['fr', 'Scannez avant chaque démarrage'], ['en', 'Scan before every start'],
    ['hi', 'हर बार शुरू करने से पहले स्कैन करें'], ['zh', '每次启动前请扫描'],
  ];

  function etiquette(entreprise, g) {
    const c = CATEG[g.categorie] || CATEG.engin;
    const e = el('article', 'etiquette');
    e.style.setProperty('--acc', c.couleur);
    const tete = el('header', 'tete');
    const marque = el('div', 'marque');
    if (entreprise.logo && IMAGE.test(entreprise.logo)) {
      const img = el('img', 'logo-client');
      img.alt = '';
      img.src = entreprise.logo;
      marque.append(img);
    }
    marque.append(el('span', 'nom-client', entreprise.nom));
    const ge = el('div', 'par-ge');
    const logoGe = el('img');
    logoGe.src = '/logo-ge.png';
    logoGe.alt = '';
    ge.append(el('span', null, 'par'), logoGe, el('strong', null, 'GOOD ENGINEERS'));
    tete.append(marque, ge);

    const corps = el('div', 'corps');
    const qr = el('div', 'qr');
    qr.innerHTML = self.PrestartQR.svg(g.lien, { niveau: 'Q', marge: 4 }); // dessin produit ici, sans texte reçu
    qr.firstChild.setAttribute('aria-label', `QR code : ${g.lien}`);
    const infos = el('div', 'infos');
    const type = el('div', 'type');
    const d = el('span', 'dessin');
    d.innerHTML = (self.MACHINES || {})[dessin(g)] || ''; // nos propres dessins (icones.js)
    type.append(d, el('span', null, g.modele ? `${c.nom} · ${g.modele}` : c.nom));
    const consigne = el('div', 'consigne');
    for (const [l, t] of CONSIGNE) { const s = el('span', `l-${l}`, t); s.lang = l; consigne.append(s); }
    infos.append(el('div', 'prestart', 'PRESTART'), el('div', 'numero', g.numero), type);
    if (g.site) infos.append(el('div', 'site', `Site : ${g.site}`));
    infos.append(consigne);
    corps.append(qr, infos);
    e.append(tete, corps);
    return e;
  }

  // Numéro de l'engin aussi grand que la place le permet
  function ajusterNumeros() {
    for (const n of document.querySelectorAll('.numero')) {
      let taille = 26;
      n.style.fontSize = `${taille}pt`;
      while (n.scrollWidth > n.clientWidth && taille > 11) { taille -= 1; n.style.fontSize = `${taille}pt`; }
    }
  }

  let DONNEES = null;
  function composer() {
    const exemplaires = Number($('#exemplaires').value) || 1;
    const depart = Number($('#depart').value) || 1;
    const cases = Array.from({ length: depart - 1 }, () => null);
    for (const g of DONNEES.engins) for (let i = 0; i < exemplaires; i += 1) cases.push(g);
    const pages = [];
    for (let i = 0; i < cases.length; i += PAR_PAGE) {
      const p = el('section', 'page');
      for (const g of cases.slice(i, i + PAR_PAGE)) p.append(g ? etiquette(DONNEES.entreprise, g) : el('div', 'etiquette vide'));
      pages.push(p);
    }
    $('#pages').replaceChildren(...pages);
    ajusterNumeros();
    const n = DONNEES.engins.length * exemplaires;
    $('#info').textContent = `${n} étiquette${n > 1 ? 's' : ''} (${DONNEES.engins.length} engin${DONNEES.engins.length > 1 ? 's' : ''}), ${pages.length} planche${pages.length > 1 ? 's' : ''} A4.`;
  }

  async function demarrer() {
    const q = new URLSearchParams(location.search);
    const adresse = q.get('t') ? `/api/etiquettes?t=${encodeURIComponent(q.get('t'))}`
      : `/api/superviseur/etiquettes${q.get('engin') ? `?engin=${encodeURIComponent(q.get('engin'))}` : ''}`;
    const info = $('#info');
    for (const [id, max] of [['#exemplaires', PAR_PAGE], ['#depart', PAR_PAGE]]) {
      const s = $(id);
      for (let i = 1; i <= max; i += 1) s.append(new Option(String(i), String(i)));
      s.addEventListener('change', () => { if (DONNEES) composer(); });
    }
    let r;
    let j = {};
    try {
      r = await fetch(adresse, { cache: 'no-store', credentials: 'same-origin' });
      j = await r.json().catch(() => ({}));
    } catch { info.textContent = 'Pas de réseau : réessayez.'; return; }
    if (!r.ok) {
      info.textContent = r.status === 401 ? 'Ouvrez les étiquettes depuis l’espace chef du Prestart (onglet Engins) ou depuis le portail GOOD ENGINEERS.'
        : (j.erreur || 'Étiquettes indisponibles.');
      return;
    }
    if (!j.engins || !j.engins.length) { info.textContent = 'Aucun engin en service : ajoutez d’abord vos engins dans l’espace chef (onglet Engins).'; return; }
    DONNEES = j;
    document.title = `Étiquettes QR — ${j.entreprise.nom}`;
    composer();
    const bouton = $('#imprimer');
    bouton.disabled = false;
    bouton.addEventListener('click', () => window.print());
  }
  demarrer();
})();
