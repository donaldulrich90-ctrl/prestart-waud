'use strict';
/* Affiche A4 du site, à coller au bureau ou à l'entrée du site : le QR code ouvre le Prestart avec le code
   du site. Employés de l'entreprise et personnes extérieures (sous-traitants, visiteurs) activent leur téléphone
   en le scannant, en français, en anglais ou en hindi. Une page par site ouvert.
   /affiche?site=<id> ou /affiche (tous les sites) depuis l'espace chef ; /affiche?t=<lien signé> depuis le portail. */
(() => {
  const $ = (s) => document.querySelector(s);
  const IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;
  const el = (tag, cls, texte) => { const e = document.createElement(tag); if (cls) e.className = cls; if (texte != null) e.textContent = texte; return e; };
  const trois = (fr, en, hi) => {
    const p = el('div', 'trois');
    for (const [l, t] of [['fr', fr], ['en', en], ['hi', hi]]) { const s = el('span', `l-${l}`, t); s.lang = l; p.append(s); }
    return p;
  };
  const ETAPES = [
    ['photo', 'Scannez ce QR code avec l’appareil photo du téléphone', 'Scan this QR code with the phone camera', 'फ़ोन के कैमरे से यह QR कोड स्कैन करें'],
    ['langue', 'Choisissez votre langue et activez le téléphone (une seule fois)', 'Choose your language and activate the phone (only once)', 'अपनी भाषा चुनें और फ़ोन सक्रिय करें (सिर्फ़ एक बार)'],
    ['fiche', 'Avant chaque démarrage, remplissez la fiche de l’engin', 'Before every start, fill in the machine checklist', 'हर बार शुरू करने से पहले मशीन की चेकलिस्ट भरें'],
  ];
  const PICTOS = {
    photo: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="14" height="26" rx="3"/><path d="M14 25.5 H18"/><path d="M12.5 8 H15.5 M12.5 8 V11 M19.5 8 H16.5 M19.5 8 V11 M12.5 19 V16 M12.5 19 H15.5 M19.5 19 V16 M19.5 19 H16.5"/></svg>',
    langue: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="16" r="12"/><path d="M4 16 H28 M16 4 C11 9 11 23 16 28 C21 23 21 9 16 4"/></svg>',
    fiche: '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="20" height="25" rx="2.5"/><path d="M11 11 L13 13 L17 9 M11 18 L13 20 L17 16 M20 12 H22 M20 19 H22 M11 25 H21"/></svg>',
  };

  function page(entreprise, site) {
    const p = el('section', 'page');
    const tete = el('header', 'tete');
    const marque = el('div', 'marque');
    if (entreprise.logo && IMAGE.test(entreprise.logo)) {
      const img = el('img', 'logo-client');
      img.alt = entreprise.nom;
      img.src = entreprise.logo;
      marque.append(img);
    }
    marque.append(el('div', 'nom-client', entreprise.nom));
    const ge = el('div', 'par-ge');
    const logoGe = el('img');
    logoGe.src = '/logo-ge.png';
    logoGe.alt = '';
    ge.append(el('span', null, 'par'), logoGe, el('strong', null, 'GOOD ENGINEERS'));
    tete.append(marque, ge);

    const titre = el('div', 'titre');
    titre.append(el('h1', null, 'PRESTART'),
      trois('Fiche de pré-démarrage des engins', 'Machine pre-start checklist', 'मशीन की प्री-स्टार्ट चेकलिस्ट'));
    const lieu = el('div', 'site');
    lieu.append(el('span', 'site-lib', 'Site'), el('strong', null, site.nom));

    const centre = el('div', 'centre');
    const qr = el('div', 'qr');
    qr.innerHTML = self.PrestartQR.svg(site.lien, { niveau: 'M', marge: 4 }); // dessin produit ici, sans texte reçu
    qr.firstChild.setAttribute('aria-label', `QR code : ${site.lien}`);
    const code = el('div', 'code');
    code.append(trois('Code du site', 'Site code', 'साइट कोड'), el('div', 'chiffres', String(site.code).replace(/(\d{3})(\d{3})/, '$1 $2')));
    centre.append(qr, code);

    const engins = el('div', 'engins');
    for (const [m, fr, en, hi] of [['pickup', 'LV', 'Light vehicle', 'हल्का वाहन'], ['tombereau', 'Engin lourd', 'Heavy equipment', 'भारी मशीन'], ['foreuse', 'Foreuse', 'Drill rig', 'ड्रिल रिग']]) {
      const c = el('div', 'engin');
      const d = el('span', 'dessin');
      d.innerHTML = (self.MACHINES || {})[m] || ''; // nos propres dessins (icones.js)
      c.append(d, trois(fr, en, hi));
      engins.append(c);
    }

    const etapes = el('ol', 'etapes');
    ETAPES.forEach(([picto, fr, en, hi], i) => {
      const li = el('li');
      const n = el('span', 'num', String(i + 1));
      const pic = el('span', 'picto');
      pic.innerHTML = PICTOS[picto];
      li.append(n, pic, trois(fr, en, hi));
      etapes.append(li);
    });

    const pied = el('footer', 'pied');
    pied.append(
      trois('Pour le personnel de l’entreprise et les personnes extérieures (sous-traitants, visiteurs).',
        'For company staff and outside people (subcontractors, visitors).',
        'कंपनी के कर्मचारियों और बाहरी लोगों (सब-कॉन्ट्रैक्टर, आगंतुक) के लिए।'),
      trois(`Sans QR : ouvrez ${new URL(site.lien).host} et tapez le code du site.`,
        `Without QR: open ${new URL(site.lien).host} and type the site code.`,
        `QR के बिना: ${new URL(site.lien).host} खोलें और साइट कोड लिखें।`));
    p.append(tete, titre, lieu, centre, engins, etapes, pied);
    return p;
  }

  async function demarrer() {
    const q = new URLSearchParams(location.search);
    const adresse = q.get('t') ? `/api/affiche?t=${encodeURIComponent(q.get('t'))}`
      : `/api/superviseur/affiche${q.get('site') ? `?site=${encodeURIComponent(q.get('site'))}` : ''}`;
    const info = $('#info');
    let r;
    let j = {};
    try {
      r = await fetch(adresse, { cache: 'no-store', credentials: 'same-origin' });
      j = await r.json().catch(() => ({}));
    } catch { info.textContent = 'Pas de réseau : réessayez.'; return; }
    if (!r.ok) {
      info.textContent = r.status === 401 ? 'Ouvrez l’affiche depuis l’espace chef du Prestart (onglet Sites) ou depuis le portail GOOD ENGINEERS.'
        : (j.erreur || 'Affiche indisponible.');
      return;
    }
    if (!j.sites || !j.sites.length) { info.textContent = 'Aucun site ouvert : ajoutez d’abord un site dans l’espace chef (onglet Sites).'; return; }
    document.title = `Affiche QR — ${j.entreprise.nom}`;
    $('#pages').replaceChildren(...j.sites.map((s) => page(j.entreprise, s)));
    info.textContent = j.sites.length > 1 ? `${j.sites.length} affiches (une par site), format A4.` : 'Affiche du site, format A4.';
    const bouton = $('#imprimer');
    bouton.disabled = false;
    bouton.addEventListener('click', () => window.print());
  }
  demarrer();
})();
