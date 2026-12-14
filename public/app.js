'use strict';
/* Prestart GOOD ENGINEERS — appli opérateur. Fonctionne hors connexion : les fiches attendent sur le téléphone
   et partent dès que le réseau revient. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');
  // Langue de l'appli (français, anglais, hindi, chinois) : textes traduits, valeurs enregistrées toujours en français
  const L = () => self.PrestartLangue;
  const t = (s, v) => (L() ? L().t(s, v) : s);

  function h(tag, attrs, ...enfants) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'svg') el.innerHTML = v; // uniquement nos propres dessins (icones.js)
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const e of enfants.flat()) {
      if (e == null || e === false) continue;
      el.append(e instanceof Node ? e : document.createTextNode(String(e)));
    }
    return el;
  }

  const stock = {
    lire(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    ecrire(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* stockage plein ou bloqué */ } },
    effacer(k) { try { localStorage.removeItem(k); } catch { /* rien */ } },
  };

  // ---------------------------------------------------------------- base locale (IndexedDB)
  const base = (() => {
    let ouverture;
    const ouvrir = () => (ouverture ||= new Promise((ok, ko) => {
      const r = indexedDB.open('prestart-waud', 1);
      r.onupgradeneeded = () => {
        r.result.createObjectStore('attente', { keyPath: 'id' });
        r.result.createObjectStore('envoyees', { keyPath: 'id' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    }));
    const faire = async (nom, mode, fn) => {
      const d = await ouvrir();
      return new Promise((ok, ko) => {
        const t = d.transaction(nom, mode);
        const req = fn(t.objectStore(nom));
        t.oncomplete = () => ok(req ? req.result : undefined);
        t.onerror = () => ko(t.error);
        t.onabort = () => ko(t.error);
      });
    };
    return {
      mettre: (n, v) => faire(n, 'readwrite', (s) => s.put(v)),
      suppr: (n, k) => faire(n, 'readwrite', (s) => s.delete(k)),
      tout: (n) => faire(n, 'readonly', (s) => s.getAll()),
    };
  })();

  // ---------------------------------------------------------------- outils
  const pad = (n) => String(n).padStart(2, '0');
  const dateDuJour = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const heure = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('').replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'));
  const ICONE_MODE = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12 H9 L16 6 V26 L9 20 H4 Z" fill="currentColor"/><path d="M20.5 11.5 A6 6 0 0 1 20.5 20.5 M24 8 A11 11 0 0 1 24 24"/></svg>';
  const LIBELLE = { APTE: 'Apte', RESERVE: 'Apte sous réserve', INAPTE: 'Inapte', ATTENTE: 'En attente', ERREUR: 'Refusée' };
  const libelle = (statut) => t(LIBELLE[statut] || statut);
  const dateFr = (iso) => { try { return new Date(iso).toLocaleString(L() ? L().locale() : 'fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } catch { return iso; } };
  const tServeur = (m) => (L() ? L().serveur(m) : m);

  async function reduirePhoto(fichier, max = 1024, qualite = 0.7) {
    const url = URL.createObjectURL(fichier);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * r));
      c.height = Math.max(1, Math.round(img.naturalHeight * r));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', qualite);
    } finally { URL.revokeObjectURL(url); }
  }

  function zonePhoto(etat, id, siChange) {
    etat.photos ||= {};
    const apercu = h('img', { class: 'photo-apercu', alt: t('Photo du défaut'), hidden: !etat.photos[id] });
    if (etat.photos[id]) apercu.src = etat.photos[id];
    const entree = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    const bouton = h('button', { class: 'btn petit', type: 'button', onclick: () => entree.click() },
      t(etat.photos[id] ? 'Reprendre la photo' : 'Ajouter une photo'));
    entree.addEventListener('change', async () => {
      const fichier = entree.files && entree.files[0];
      entree.value = '';
      if (!fichier) return;
      try {
        etat.photos[id] = await reduirePhoto(fichier);
        apercu.src = etat.photos[id];
        apercu.hidden = false;
        bouton.textContent = t('Reprendre la photo');
        siChange();
      } catch { bouton.textContent = t('Photo illisible : réessayer'); }
    });
    return h('div', { class: 'photo-zone' }, bouton, entree, apercu);
  }

  let FICHES = null; // fiches affichées (traduites) ; FICHES_BRUTES : fiches d'origine, valeurs en français
  let FICHES_BRUTES = null;
  let synchroEnCours = false;
  let etatAffiche = 'actif';
  // Téléphone activé par le code du chef : jeton (secret) et réglages de l'entreprise (logo, site, engins, abonnement).
  const jeton = () => stock.lire('jeton-appareil', '');
  const reglages = () => stock.lire('appareil', null);
  const enginsDe = (type) => ((reglages() || {}).engins || []).filter((g) => g.categorie === type);

  // État de l'abonnement, recalculé sur le téléphone quand il est hors ligne.
  function abonnement() {
    const ab = (reglages() || {}).abonnement || { etat: 'actif' };
    const jour = dateDuJour();
    if (ab.etat === 'grace' && ab.jusquau && jour > ab.jusquau) return { ...ab, etat: 'bloque' };
    if (ab.etat === 'actif' && ab.fin && jour > ab.fin) return { ...ab, etat: 'grace' };
    return ab;
  }

  // Logo de l'entreprise en grand, GOOD ENGINEERS en petit ; l'appli installée prend le logo de l'entreprise.
  function majMarque() {
    const r = reglages();
    const ent = r && r.entreprise ? r.entreprise : null;
    self.PrestartMarque.entete(ent, '', ent && r.site && r.site.nom ? r.site.nom : '');
    self.PrestartMarque.appliquerIcones(ent);
  }

  async function chargerReglages() {
    if (!jeton() || !navigator.onLine) return reglages();
    try {
      const r = await fetch('/api/appareil/config', { cache: 'no-store', headers: { 'X-Appareil': jeton() } });
      if (r.ok) {
        stock.ecrire('appareil', await r.json());
        majMarque();
        // première fois avec ce logo : le téléphone fabrique l'icône de l'appli si le chef ne l'a pas déjà fait
        const ent = await self.PrestartMarque.preparerIcones(reglages().entreprise, '/api/appareil/icones', { 'X-Appareil': jeton() });
        if (ent && reglages()) { stock.ecrire('appareil', { ...reglages(), entreprise: ent }); majMarque(); }
      } else if (r.status === 401) { stock.effacer('jeton-appareil'); stock.effacer('appareil'); majMarque(); }
    } catch { /* hors ligne : on garde les derniers réglages */ }
    return reglages();
  }

  function evaluer(fiche, reponses) {
    let nc = 0, critiques = 0, manquants = 0, total = 0;
    const pointsNc = [];
    for (const s of fiche.sections) for (const it of s.items) {
      if (it.options) continue;
      total++;
      const r = reponses[it.id];
      if (!r) { manquants++; continue; }
      if (r === 'nc') { nc++; pointsNc.push(it); if (it.crit) critiques++; }
    }
    return { nc, critiques, manquants, total, pointsNc, statut: critiques ? 'INAPTE' : nc ? 'RESERVE' : 'APTE' };
  }

  // ---------------------------------------------------------------- réseau et envoi
  function majReseau() {
    const p = $('#puce-reseau');
    const enLigne = navigator.onLine;
    p.className = `puce ${enLigne ? 'en-ligne' : 'hors-ligne'}`;
    p.textContent = t(enLigne ? 'En ligne' : 'Hors ligne');
  }

  async function majAttente() {
    let n = 0;
    try { n = (await base.tout('attente')).length; } catch { /* IndexedDB indisponible */ }
    const p = $('#puce-attente');
    p.hidden = n === 0;
    p.textContent = t('{n} à envoyer', { n });
    return n;
  }

  async function synchroniser() {
    if (synchroEnCours || !navigator.onLine) return;
    synchroEnCours = true;
    let changement = false;
    try {
      const liste = (await base.tout('attente')).sort((a, b) => a.rempli_le.localeCompare(b.rempli_le));
      for (const f of liste) {
        if (f.erreur) continue;
        let r;
        const { appareil, ...corps } = f; // le jeton du téléphone part dans l'en-tête, pas dans la fiche
        try {
          r = await fetch('/api/prestarts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Appareil': jeton() || appareil || '' },
            body: JSON.stringify(corps),
          });
        } catch { break; } // pas de réseau : on réessaiera plus tard
        if (r.ok) {
          const j = await r.json();
          await base.suppr('attente', f.id);
          await base.mettre('envoyees', { id: f.id, type: f.type, resume: f.resume, statut: j.statut, rempli_le: f.rempli_le, envoye_le: new Date().toISOString() });
          changement = true;
        } else if (r.status === 401) {
          stock.effacer('jeton-appareil'); // téléphone désactivé par le chef : il faudra un nouveau code
          stock.effacer('appareil');
          changement = true;
          break;
        } else if (r.status === 402) {
          const j = await r.json().catch(() => ({}));
          const reg = reglages();
          if (reg && j.abonnement) stock.ecrire('appareil', { ...reg, abonnement: j.abonnement });
          changement = true;
          break; // abonnement suspendu : les fiches restent sur le téléphone
        } else if (r.status >= 400 && r.status < 500 && r.status !== 429) {
          const j = await r.json().catch(() => ({}));
          f.erreur = j.erreur || `Refusée (${r.status})`;
          await base.mettre('attente', f);
          changement = true;
        } else break;
      }
      const envoyees = await base.tout('envoyees');
      if (envoyees.length > 40) {
        envoyees.sort((a, b) => a.rempli_le.localeCompare(b.rempli_le));
        for (const v of envoyees.slice(0, envoyees.length - 40)) await base.suppr('envoyees', v.id);
      }
    } catch { /* on réessaiera */ } finally {
      synchroEnCours = false;
      await majAttente();
      if (changement) document.dispatchEvent(new CustomEvent('synchro'));
    }
  }

  // ---------------------------------------------------------------- envoi en arrière-plan (Android) et installation
  // Quand le réseau revient, le téléphone envoie les fiches en attente même si l'appli est fermée (voir sw.js).
  function demanderEnvoiArrierePlan() {
    try {
      const sw = navigator.serviceWorker;
      if (sw && sw.ready) sw.ready.then((r) => r.sync && r.sync.register('envoi-fiches')).catch(() => { /* pas pris en charge */ });
    } catch { /* pas pris en charge */ }
  }

  let invitation = null; // proposition d'installation du navigateur (Android, ordinateur)
  const estInstallee = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const estIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  function majInstallation() {
    const zone = $('#zone-installer');
    if (!zone) return;
    zone.replaceChildren();
    if (self.PRESTART_DEMO || estInstallee()) return;
    if (invitation) {
      zone.append(h('div', { class: 'installer' },
        h('div', {}, h('strong', { text: t('Installer l’appli sur cet appareil') }),
          h('span', { text: t('Elle s’ouvre ensuite comme une appli, même sans réseau.') })),
        h('button', { class: 'btn noir', type: 'button', onclick: async () => {
          const inv = invitation;
          invitation = null;
          inv.prompt();
          await inv.userChoice.catch(() => null);
          majInstallation();
        } }, t('Installer'))));
    } else if (estIOS()) {
      zone.append(h('div', { class: 'installer' },
        h('div', {}, h('strong', { text: t('Installer l’appli sur cet iPhone ou iPad') }),
          h('span', { text: t('Dans Safari : bouton Partager, puis « Sur l’écran d’accueil ».') }))));
    }
  }
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; majInstallation(); });
  window.addEventListener('appinstalled', () => { invitation = null; majInstallation(); });

  // ---------------------------------------------------------------- activation du téléphone
  // Le QR de l'affiche du site ouvre l'appli avec le code du site (/?site=123456) : personnel de l'entreprise
  // ou personne extérieure (sous-traitant, visiteur), chaque téléphone activé compte dans l'abonnement.
  const codeQr = () => { try { const c = new URLSearchParams(location.search).get('site') || ''; return /^\d{6}$/.test(c) ? c : ''; } catch { return ''; } };
  const oublierQr = () => { try { if (location.search) history.replaceState(null, '', '/'); } catch { /* rien */ } };

  function porteActivation(suite, message, { deja = null } = {}) {
    majMarque();
    rafraichir = () => porteActivation(suite, message, { deja });
    app.replaceChildren();
    const depuisQr = codeQr();
    const code = h('input', { class: 'code-activation', type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code',
      maxlength: '7', placeholder: '000000', 'aria-label': t('Code à 6 chiffres') });
    if (depuisQr) code.value = depuisQr;
    const nom = h('input', { type: 'text', maxlength: '60', autocomplete: 'off', placeholder: t('Ex. Ouedraogo Issa, ou Téléphone LV-07'),
      'aria-label': t('Votre nom') });
    const societe = h('input', { type: 'text', maxlength: '60', autocomplete: 'organization', placeholder: t('Ex. TRANSPORTS SAWADOGO'),
      'aria-label': t('Votre entreprise') });
    const zoneSociete = h('div', { class: 'champ', hidden: true }, h('label', { class: 'aide', text: t('Votre entreprise') }), societe);
    let exterieur = false;
    const groupe = h('div', { class: 'segments', role: 'group', 'aria-label': t('Qui utilise ce téléphone ?') });
    for (const [val, lib] of [[false, 'Personnel de l’entreprise'], [true, 'Personne extérieure (sous-traitant, visiteur)']]) {
      const b = h('button', { type: 'button', 'aria-pressed': String(val === exterieur), onclick: () => {
        exterieur = val;
        for (const x of groupe.children) x.setAttribute('aria-pressed', String(x === b));
        zoneSociete.hidden = !exterieur;
        if (exterieur) societe.focus();
      } }, t(lib));
      groupe.append(b);
    }
    const msg = h('p', { class: 'aide', role: 'alert' }, message || '');
    const bouton = h('button', { class: 'btn noir', type: 'button' }, t('Activer ce téléphone'));
    const valider = async () => {
      const c = code.value.replace(/\D/g, '');
      if (c.length !== 6) { msg.textContent = t('Le code a 6 chiffres.'); code.focus(); return; }
      if (exterieur && !societe.value.trim()) { msg.textContent = t('Indiquez votre entreprise.'); societe.focus(); return; }
      if (!navigator.onLine) { msg.textContent = t('Il faut du réseau pour activer le téléphone (une seule fois).'); return; }
      bouton.disabled = true;
      try {
        const entetes = { 'Content-Type': 'application/json' };
        if (jeton()) entetes['X-Appareil'] = jeton(); // téléphone déjà activé : il passe sur ce site
        const r = await fetch('/api/appareil/activer', { method: 'POST', headers: entetes,
          body: JSON.stringify({ code: c, nom: nom.value.trim(), exterieur, societe: exterieur ? societe.value.trim() : '' }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          msg.textContent = j.code === 'limite' ? t('Plus de place pour un nouveau téléphone dans l’abonnement de l’entreprise : demandez au chef d’en libérer un.')
            : tServeur(j.erreur) || t('Activation impossible.');
          return;
        }
        if (j.jeton) stock.ecrire('jeton-appareil', j.jeton);
        stock.ecrire('appareil', { entreprise: j.entreprise, site: j.site, telephone: j.telephone, abonnement: { etat: 'actif' }, engins: [] });
        oublierQr();
        await chargerReglages();
        majMarque();
        suite();
      } catch { msg.textContent = t('Pas de réseau : réessayez.'); } finally { bouton.disabled = false; }
    };
    bouton.addEventListener('click', valider);
    code.addEventListener('keydown', (e) => { if (e.key === 'Enter') valider(); });
    app.append(h('div', { class: 'porte' },
      L() ? L().selecteur(changerLangue, { grand: true }) : null,
      h('h1', { text: t('Activer ce téléphone') }),
      !deja && scanEnAttente() ? h('p', { class: 'note-scan' }, t('Étiquette de l’engin lue. Activez d’abord ce téléphone avec le code du site (affiche QR du site, ou code donné par votre chef) : la fiche de l’engin s’ouvrira ensuite.')) : null,
      deja ? h('p', { class: 'note-brouillon' }, t('Ce téléphone est déjà activé pour {e} ({s}). Activez-le ici pour le passer sur ce site.', deja), ' ',
        h('button', { class: 'btn petit', type: 'button', onclick: () => { oublierQr(); suite(); } }, t('Garder l’activation actuelle'))) : null,
      h('p', { text: t(depuisQr ? 'Code du site lu sur l’affiche. Il n’est demandé qu’une fois sur ce téléphone.'
        : 'Tapez le code à 6 chiffres donné par votre chef, ou scannez le QR code de l’affiche du site. Il n’est demandé qu’une fois sur ce téléphone.') }),
      code,
      h('label', { class: 'aide', text: t('Qui utilise ce téléphone ?') }), groupe, zoneSociete,
      h('label', { class: 'aide', text: t('Votre nom (facultatif)') }), nom,
      msg, bouton,
      h('p', { class: 'aide' }, t('Chaque téléphone activé compte dans l’abonnement de l’entreprise.')),
      h('p', { class: 'aide' }, `${t('Vous êtes chef ?')} `, h('a', { href: '/superviseur' }, t('Espace chef')))));
    (depuisQr ? nom : code).focus();
  }

  // ---------------------------------------------------------------- étiquette QR collée sur l'engin
  // Elle ouvre l'appli avec /?e=<code> : la fiche de cet engin s'ouvre, l'engin déjà choisi, même hors connexion
  // (les codes viennent avec la liste des engins du téléphone). Téléphone pas encore activé : le scan est gardé
  // 30 minutes, le temps d'activer le téléphone avec le code du site ; la fiche de l'engin s'ouvre ensuite.
  const codeEnginQr = () => { try { const c = new URLSearchParams(location.search).get('e') || ''; return /^[a-z0-9]{6,16}$/.test(c) ? c : ''; } catch { return ''; } };
  const scanEnAttente = () => { const s = stock.lire('engin-scanne', null); return s && s.code && Date.now() - (s.le || 0) < 30 * 60_000 ? s : null; };
  const enginDuCode = (code) => ((reglages() || {}).engins || []).find((g) => g.qr === code && FICHES[g.categorie]);

  function ouvrirEngin(g) {
    if (stock.lire('mode-simple', false) && self.PrestartSimple) self.PrestartSimple.ouvrir(g.categorie, { engin: g.numero });
    else ouvrirFiche(g.categorie, { engin: g.numero });
  }

  // Vrai si l'étiquette scannée a ouvert un écran (la fiche de l'engin, ou l'explication s'il n'est pas sur ce téléphone).
  function ouvrirEnginScanne() {
    const s = scanEnAttente();
    stock.effacer('engin-scanne');
    if (!s || abonnement().etat === 'bloque') return false;
    const g = enginDuCode(s.code);
    if (g) ouvrirEngin(g); else enginIntrouvable(s.code);
    return true;
  }

  async function enginIntrouvable(code) {
    rafraichir = () => enginIntrouvable(code);
    window.scrollTo(0, 0);
    app.replaceChildren();
    const texte = h('p', { role: 'status' }, t('Recherche de l’engin…'));
    app.append(h('div', { class: 'porte' }, h('h1', { text: t('Engin pas trouvé sur ce téléphone') }), texte,
      h('button', { class: 'btn noir', type: 'button', onclick: accueil }, t('Choisir l’engin dans la liste'))));
    if (!navigator.onLine) {
      texte.textContent = t('Cet engin n’est pas dans la liste de ce téléphone. Avec du réseau, la liste se met à jour : scannez de nouveau l’étiquette, ou choisissez l’engin dans la liste.');
      return;
    }
    try {
      const r = await fetch(`/api/appareil/engin?e=${encodeURIComponent(code)}`, { cache: 'no-store', headers: { 'X-Appareil': jeton() } });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ici) { // liste du téléphone pas encore à jour
        await chargerReglages();
        const g = enginDuCode(code);
        if (g) { ouvrirEngin(g); return; }
      }
      if (r.ok && !j.actif) texte.textContent = t('L’engin {n} est retiré du service : prévenez votre chef.', { n: j.numero });
      else if (r.ok && j.site) {
        texte.textContent = t('L’engin {n} est enregistré sur le site {s}. Demandez à votre chef de le rattacher à votre site, ou scannez l’affiche QR du site {s}.', { n: j.numero, s: j.site.nom });
      } else if (r.status === 404) texte.textContent = t('Cette étiquette n’est pas celle d’un engin de votre entreprise.');
      else texte.textContent = tServeur(j.erreur) || t('Engin pas trouvé.');
    } catch { texte.textContent = t('Pas de réseau : réessayez.'); }
  }

  // Changement de langue : les fiches et l'écran en cours sont réaffichés dans la nouvelle langue.
  let rafraichir = null;
  function changerLangue(code) {
    if (!L()) return;
    L().changer(code);
    if (FICHES_BRUTES) FICHES = L().fiches(FICHES_BRUTES);
    majMarque();
    majReseau();
    majAttente();
    majLangueEntete();
    if (rafraichir) rafraichir();
  }
  function majLangueEntete() {
    const zone = $('.barre .etat');
    if (!zone || !L()) return;
    const ancien = $('#choix-langue', zone);
    const sel = L().selecteur(changerLangue);
    sel.id = 'choix-langue';
    if (ancien) ancien.replaceWith(sel); else zone.prepend(sel);
  }

  // ---------------------------------------------------------------- accueil
  function nbPoints(f) { return f.sections.reduce((n, s) => n + s.items.length, 0); }

  function accueil() {
    rafraichir = accueil;
    window.scrollTo(0, 0);
    majAttente();
    app.replaceChildren();
    const simple = stock.lire('mode-simple', false) && Boolean(self.PrestartSimple);
    const voixActive = stock.lire('voix', true);
    app.append(h('div', { id: 'zone-installer' }));
    majInstallation();
    const ab = abonnement();
    etatAffiche = ab.etat;
    if (ab.etat === 'grace') {
      const reste = ab.jusquau ? Math.max(1, Math.round((Date.parse(ab.jusquau) - Date.parse(dateDuJour())) / 86_400_000) + 1) : null;
      app.append(h('div', { class: 'bandeau-abonnement grace', role: 'alert' }, h('strong', { text: `${t('Abonnement terminé.')} ` }),
        reste ? `${t(reste > 1 ? 'Encore {n} jours d’utilisation.' : 'Encore {n} jour d’utilisation.', { n: reste })} ` : '', t('Prévenez votre responsable.')));
    }
    if (ab.etat === 'bloque') {
      app.append(h('div', { class: 'bandeau-abonnement bloque', role: 'alert' }, h('strong', { text: `${t('Abonnement suspendu.')} ` }),
        t('Contactez GOOD ENGINEERS. En attendant, utilisez les fiches papier.')));
    }
    if (ab.etat !== 'bloque') app.append(h('div', { class: `mode-bascule${simple ? ' actif' : ''}` },
      h('span', { class: 'mode-icone', svg: ICONE_MODE }),
      h('div', { class: 'mode-texte' }, h('strong', { text: t('Mode images et voix') }),
        h('span', { text: t(simple ? 'Activé : un point par écran, gros boutons, consignes lues à voix haute.'
          : 'Pour les opérateurs qui lisent peu : un point par écran, gros boutons, voix.') })),
      h('div', { class: 'mode-actions' },
        simple ? self.PrestartSimple.choixLangue() : null,
        simple ? h('button', { class: 'btn petit', type: 'button', 'aria-pressed': String(voixActive),
          onclick: () => { stock.ecrire('voix', !voixActive); accueil(); } }, t(voixActive ? 'Voix : oui' : 'Voix : non')) : null,
        h('button', { class: `btn petit${simple ? ' noir' : ''}`, type: 'button', 'aria-pressed': String(simple),
          onclick: () => { stock.ecrire('mode-simple', !simple); accueil(); } }, t(simple ? 'Désactiver' : 'Activer')))));
    if (ab.etat !== 'bloque') app.append(h('h1', { class: 'titre-page', text: t(simple ? 'Choisis ton engin' : 'Nouvelle fiche de pré-démarrage') }));
    if (simple && ab.etat !== 'bloque') self.PrestartSimple.voix.dire(self.PrestartSimple.phrase('accueil'), 'accueil');
    const types = h('div', { class: `types${simple ? ' grands' : ''}`, hidden: ab.etat === 'bloque' });
    for (const f of Object.values(FICHES)) {
      const brouillon = stock.lire(`brouillon-${f.id}`, null);
      types.append(h('button', { class: 'type', type: 'button', style: `--acc:${f.accent}`, onclick: () => (simple ? self.PrestartSimple.ouvrir(f.id) : ouvrirFiche(f.id)) },
        h('span', { class: 'type-dessin', svg: (self.MACHINES || {})[f.machine] || '' }),
        h('span', { class: 'type-nom', text: f.title }),
        h('span', { class: 'type-nb' }, t('{n} points', { n: nbPoints(f) }), brouillon ? h('span', { class: 'brouillon' }, ` · ${t('brouillon en cours')}`) : null)));
    }
    app.append(types);
    const attente = h('section', { class: 'bloc' }, h('h2', { text: t('À envoyer') }), h('div', { id: 'liste-attente' }));
    const recentes = h('section', { class: 'bloc' }, h('h2', { text: t('Dernières fiches envoyées depuis ce téléphone') }), h('div', { id: 'liste-envoyees' }));
    const tel = reglages();
    app.append(attente, recentes, h('p', { class: 'lien-sup' },
      tel && tel.telephone ? `${tel.telephone.nom} · ` : '', h('a', { href: '/superviseur' }, t('Espace chef'))));
    remplirListes();
  }

  async function remplirListes() {
    const zoneA = $('#liste-attente');
    const zoneE = $('#liste-envoyees');
    if (!zoneA || !zoneE) return;
    let attente = [], envoyees = [];
    try { [attente, envoyees] = await Promise.all([base.tout('attente'), base.tout('envoyees')]); } catch { /* rien */ }
    const ligne = (f, statut, detail) => h('li', {},
      h('div', { class: 'quoi' }, h('strong', { text: f.resume || '' }), h('span', { text: detail })),
      h('span', { class: `statut ${statut}`, text: libelle(statut) }),
      statut === 'ERREUR' ? h('button', { class: 'btn petit', type: 'button', onclick: async () => {
        await base.suppr('attente', f.id); await majAttente(); remplirListes();
      } }, t('Supprimer')) : null);
    zoneA.replaceChildren();
    if (!attente.length) zoneA.append(h('p', { class: 'vide', text: t('Rien en attente : toutes les fiches sont parties.') }));
    else {
      zoneA.append(h('ul', { class: 'liste' }, attente.sort((a, b) => b.rempli_le.localeCompare(a.rempli_le))
        .map((f) => ligne(f, f.erreur ? 'ERREUR' : 'ATTENTE', f.erreur ? tServeur(f.erreur) : t('Remplie le {d}', { d: dateFr(f.rempli_le) })))));
      zoneA.append(h('p', { class: 'aide' }, t(navigator.onLine ? 'Envoi automatique en cours…' : 'Hors ligne : les fiches partiront dès que le réseau revient.')));
      const bouton = h('button', { class: 'btn petit', type: 'button', onclick: async () => {
        bouton.disabled = true;
        // une fiche refusée (engin pas encore enregistré, par exemple) est retentée : le chef a pu corriger entre-temps
        for (const f of attente) if (f.erreur) { delete f.erreur; await base.mettre('attente', f); }
        await synchroniser(); remplirListes();
      } }, t('Envoyer maintenant'));
      zoneA.append(h('p', {}, bouton));
    }
    zoneE.replaceChildren();
    envoyees.sort((a, b) => b.rempli_le.localeCompare(a.rempli_le));
    if (!envoyees.length) zoneE.append(h('p', { class: 'vide', text: t('Aucune fiche envoyée pour l’instant.') }));
    else zoneE.append(h('ul', { class: 'liste' }, envoyees.slice(0, 15).map((f) => ligne(f, f.statut, t('Remplie le {d}', { d: dateFr(f.rempli_le) })))));
  }

  // ---------------------------------------------------------------- signature
  function zoneSignature(siChange) {
    const cv = h('canvas', { class: 'signature', width: 700, height: 220, 'aria-label': t('Zone de signature : signer avec le doigt') });
    const ctx = cv.getContext('2d');
    const regler = () => { ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1f26'; };
    regler();
    let trace = false, vide = true, dernier = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => { trace = true; vide = false; dernier = pos(e); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => {
      if (!trace) return;
      const p = pos(e);
      ctx.beginPath(); ctx.moveTo(dernier[0], dernier[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
      dernier = p;
    });
    const fin = () => { if (trace) { trace = false; siChange(); } };
    cv.addEventListener('pointerup', fin);
    cv.addEventListener('pointercancel', fin);
    return {
      canvas: cv,
      estVide: () => vide,
      effacer() { ctx.clearRect(0, 0, cv.width, cv.height); vide = true; regler(); siChange(); },
      image: () => (vide ? '' : cv.toDataURL('image/png')),
      charger(src) {
        if (!src) return;
        const img = new Image();
        img.onload = () => { ctx.drawImage(img, 0, 0, cv.width, cv.height); vide = false; };
        img.src = src;
      },
    };
  }

  // ---------------------------------------------------------------- formulaire
  function valeursParDefaut(f) {
    const champs = {};
    const memo = stock.lire(`memo-${f.id}`, {});
    for (const c of f.fields) {
      if (c.auto === 'date') champs[c.key] = dateDuJour();
      else if (c.auto === 'time') champs[c.key] = heure();
      else if (c.key === 'shift') { const hh = new Date().getHours(); champs[c.key] = hh >= 6 && hh < 18 ? 'Jour' : 'Nuit'; }
      else if (memo[c.key] && (c.role || ['immat', 'type_engin', 'marque', 'methode', 'zone'].includes(c.key))) champs[c.key] = memo[c.key];
      else champs[c.key] = '';
    }
    return champs;
  }

  // engin : numéro lu sur l'étiquette QR de l'engin (déjà choisi dans la fiche)
  function ouvrirFiche(type, { engin = '' } = {}) {
    const f = FICHES[type];
    const cleEngin = (f.fields.find((c) => c.role === 'equipement') || {}).key;
    let brouillon = stock.lire(`brouillon-${type}`, null);
    // étiquette d'un autre engin que celui du brouillon : fiche neuve pour l'engin scanné
    if (engin && brouillon && brouillon.champs && brouillon.champs[cleEngin] && brouillon.champs[cleEngin] !== engin) {
      stock.effacer(`brouillon-${type}`);
      brouillon = null;
    }
    const etat = brouillon && brouillon.type === type ? brouillon
      : { id: uuid(), type, champs: valeursParDefaut(f), reponses: {}, defauts: {}, photos: {}, commentaire: '', signature: '' };
    if (engin && cleEngin) { etat.champs[cleEngin] = engin; etat.scan = engin; }
    let minuterie = null;
    const sauver = () => { clearTimeout(minuterie); minuterie = setTimeout(() => stock.ecrire(`brouillon-${type}`, etat), 300); };
    rafraichir = () => { clearTimeout(minuterie); stock.ecrire(`brouillon-${type}`, etat); ouvrirFiche(type); };

    window.scrollTo(0, 0);
    app.replaceChildren();
    const progres = h('span', { class: 'progres' });
    const resultat = h('div', { class: 'resultat', role: 'status' });
    const message = h('div', { class: 'message', role: 'alert', hidden: true });
    const cartes = {};

    const maj = () => {
      const ev = evaluer(f, etat.reponses);
      progres.textContent = `${ev.total - ev.manquants} / ${ev.total}`;
      if (ev.manquants) {
        resultat.className = 'resultat';
        resultat.replaceChildren(h('strong', { text: t('{n} point(s) à contrôler', { n: ev.manquants }) }),
          ev.critiques ? t('Déjà {n} point critique non conforme : l’engin ne pourra pas démarrer.', { n: ev.critiques }) : t('Le résultat s’affiche quand tous les points ont une réponse.'));
      } else {
        resultat.className = `resultat ${ev.statut}`;
        const texte = { APTE: t('Tous les points sont conformes ou sans objet : démarrage autorisé.'),
          RESERVE: t('{n} point(s) non conforme(s), aucun critique : démarrage seulement avec l’accord du superviseur.', { n: ev.nc }),
          INAPTE: t('{n} point(s) critique(s) non conforme(s) : engin interdit de démarrer. Consigner et prévenir la maintenance.', { n: ev.critiques }) };
        resultat.replaceChildren(h('strong', { text: libelle(ev.statut) }), texte[ev.statut]);
      }
      sauver();
    };

    // En-tête
    app.append(h('div', { class: 'fiche-tete', style: `--acc:${f.accent}` },
      h('button', { class: 'retour', type: 'button', onclick: accueil }, `← ${t('Accueil')}`),
      h('h1', { text: f.title }), progres));
    const form = h('form', { class: 'fiche', style: `--acc:${f.accent};--tint:${f.tint}`, novalidate: true });
    app.append(form);
    if (brouillon) {
      form.append(h('div', { class: 'note-brouillon' }, `${t('Brouillon repris.')} `,
        h('button', { class: 'btn petit', type: 'button', onclick: () => { stock.effacer(`brouillon-${type}`); ouvrirFiche(type, { engin: etat.scan || '' }); } }, t('Recommencer à zéro'))));
    }
    if (etat.scan && etat.champs[cleEngin] === etat.scan) {
      form.append(h('div', { class: 'note-scan', role: 'status' }, t('Engin scanné : {n}', { n: etat.scan })));
    }

    // Informations
    const champsBloc = h('div', { class: 'champs' });
    const blocsChamps = {};
    for (const c of f.fields) {
      const id = `champ-${c.key}`;
      const lab = h('label', { for: id }, c.label, c.required ? h('span', { class: 'req', text: ' *' }) : null);
      let saisie;
      if (c.role === 'equipement') {
        const liste = enginsDe(f.id);
        saisie = h('select', { id, onchange: (e) => {
          etat.champs[c.key] = e.target.value;
          const note = $('.note-scan', form);
          if (note) note.hidden = e.target.value !== etat.scan;
          appliquerModele(liste.find((g) => g.numero === e.target.value));
          blocsChamps[c.key].classList.remove('invalide');
          sauver();
        } }, h('option', { value: '' }, t(liste.length ? 'Choisir l’engin…' : 'Aucun engin enregistré pour ce type')),
        liste.map((g) => h('option', { value: g.numero }, g.modele ? `${g.numero} · ${g.modele}` : g.numero)));
        saisie.value = liste.some((g) => g.numero === etat.champs[c.key]) ? etat.champs[c.key] : '';
        etat.champs[c.key] = saisie.value;
        if (!liste.length) {
          blocsChamps[c.key] = h('div', { class: 'champ' }, lab, saisie,
            h('p', { class: 'aide', text: t('Votre chef doit d’abord enregistrer ses engins dans l’espace chef.') }));
          champsBloc.append(blocsChamps[c.key]);
          continue;
        }
      } else if (c.type === 'choice') {
        const groupe = h('div', { class: 'segments', role: 'group', 'aria-label': c.label });
        for (const o of c.options) {
          const b = h('button', { type: 'button', 'data-v': o, 'aria-pressed': String(etat.champs[c.key] === o), onclick: () => {
            etat.champs[c.key] = o;
            for (const x of groupe.children) x.setAttribute('aria-pressed', String(x === b));
            blocsChamps[c.key].classList.remove('invalide');
            sauver();
          } }, t(o));
          groupe.append(b);
        }
        saisie = groupe;
        lab.removeAttribute('for');
      } else {
        const type = { number: 'text', date: 'date', time: 'time' }[c.type] || 'text';
        saisie = h('input', { id, type, value: etat.champs[c.key] || '', autocomplete: 'off',
          inputmode: c.type === 'number' ? 'decimal' : null, maxlength: '120',
          oninput: (e) => { etat.champs[c.key] = e.target.value; blocsChamps[c.key].classList.remove('invalide'); sauver(); } });
      }
      blocsChamps[c.key] = h('div', { class: 'champ' }, lab, saisie);
      champsBloc.append(blocsChamps[c.key]);
    }
    const site = (reglages() || {}).site;
    form.append(h('section', { class: 'bloc' }, h('h2', { text: t('Informations') }), champsBloc,
      site && site.nom ? h('p', { class: 'aide' }, t('Site : {s}', { s: site.nom })) : null));

    // Le modèle de l'engin enregistré par le chef remplit le type d'engin (pelle, tombereau…).
    function appliquerModele(g) {
      if (!g || !g.modele) return;
      for (const c of f.fields) {
        if (c.type !== 'choice' || c.key === 'shift' || !c.options.includes(g.modele)) continue;
        etat.champs[c.key] = g.modele;
        for (const b of blocsChamps[c.key].querySelectorAll('.segments button')) b.setAttribute('aria-pressed', String(b.dataset.v === g.modele));
        blocsChamps[c.key].classList.remove('invalide');
      }
    }

    if (engin) { appliquerModele(enginsDe(f.id).find((g) => g.numero === engin)); sauver(); }

    // Rubriques et points
    for (const s of f.sections) {
      const grille = h('div', { class: 'points' });
      for (const it of s.items) {
        const rep = etat.reponses[it.id];
        const defaut = h('textarea', { class: 'defaut', placeholder: t('Défaut constaté (facultatif)…'), maxlength: '300',
          hidden: rep !== 'nc', oninput: (e) => { etat.defauts[it.id] = e.target.value; sauver(); } });
        defaut.value = etat.defauts[it.id] || '';
        const photo = zonePhoto(etat, it.id, sauver);
        photo.hidden = rep !== 'nc';
        const carte = h('div', { class: `point${it.crit ? ' critique' : ''}`, 'data-id': it.id },
          h('div', { class: 'point-tete' },
            h('span', {}, it.crit ? h('span', { class: 'etoile', text: '★ ' }) : null, it.title),
            it.sub ? h('small', { text: it.sub }) : null),
          h('div', { class: 'point-img', svg: (self.ICONS || {})[it.icon] || '' }));
        const choix = h('div', { class: 'choix', role: 'group', 'aria-label': it.title });
        const options = it.options
          ? it.options.map((o) => [o, t(o), 'c-opt', t(o)])
          : [['ok', '✓', 'c-ok', t('Conforme')], ['nc', '✗', 'c-nc', t('Non conforme')], ['so', t('SO'), 'c-so', t('Sans objet')]];
        for (const [val, txt, cls, lib] of options) {
          choix.append(h('button', { type: 'button', class: cls, 'aria-pressed': String(rep === val), 'aria-label': `${it.title} : ${lib}`, title: lib,
            onclick: () => {
              etat.reponses[it.id] = etat.reponses[it.id] === val && it.options ? '' : val;
              const v = etat.reponses[it.id];
              for (const b of choix.children) b.setAttribute('aria-pressed', String(b === choix.children[options.findIndex((x) => x[0] === v)]));
              carte.classList.remove('rep-ok', 'rep-nc', 'rep-so', 'manque');
              if (['ok', 'nc', 'so'].includes(v)) carte.classList.add(`rep-${v}`);
              defaut.hidden = v !== 'nc';
              photo.hidden = v !== 'nc';
              if (v === 'nc') defaut.focus({ preventScroll: true });
              maj();
            } }, txt));
        }
        if (['ok', 'nc', 'so'].includes(rep)) carte.classList.add(`rep-${rep}`);
        carte.append(choix, defaut, photo);
        cartes[it.id] = carte;
        grille.append(carte);
      }
      form.append(h('section', { class: 'rubrique' },
        h('h2', {}, h('span', { class: 'num', text: String(s.num) }), s.title, s.sub ? h('small', { text: `· ${s.sub}` }) : null), grille));
    }

    // Commentaires, résultat, signature
    const comm = h('textarea', { class: 'zone-texte', id: 'commentaire', maxlength: '2000', placeholder: t('Défauts constatés, à qui ils ont été signalés…'),
      oninput: (e) => { etat.commentaire = e.target.value; sauver(); } });
    comm.value = etat.commentaire || '';
    form.append(h('section', { class: 'bloc' }, h('h2', {}, h('label', { for: 'commentaire', text: t('Commentaires') })), comm));
    form.append(resultat);
    const sig = zoneSignature(() => { etat.signature = sig.image(); sauver(); });
    sig.charger(etat.signature);
    const role = f.roles && f.roles[0] ? f.roles[0].replace(/\s*\(.*\)$/, '') : t('Opérateur');
    form.append(h('section', { class: 'bloc' }, h('h2', { text: t('Signature : {r}', { r: role }) }),
      h('div', { class: 'signature-boite' }, sig.canvas),
      h('div', { class: 'signature-actions' }, h('span', { text: t('Signez avec le doigt dans le cadre.') }),
        h('button', { class: 'btn petit', type: 'button', onclick: () => sig.effacer() }, t('Effacer')))));
    form.append(message);

    const bouton = h('button', { class: 'btn plein', type: 'button', style: `--acc:${f.accent}` }, t('Valider la fiche'));
    app.append(h('div', { class: 'envoyer-barre' }, bouton));
    maj();

    bouton.addEventListener('click', async () => {
      message.hidden = true;
      const erreurs = [];
      let premier = null;
      for (const c of f.fields) {
        if (c.type === 'number') etat.champs[c.key] = String(etat.champs[c.key] || '').replace(/\s/g, '');
        if (c.type === 'number' && etat.champs[c.key] && !/^-?\d+([.,]\d+)?$/.test(etat.champs[c.key])) {
          blocsChamps[c.key].classList.add('invalide');
          premier ||= blocsChamps[c.key];
          erreurs.push(t('{c} (nombre)', { c: c.label }));
          continue;
        }
        if (c.required && !String(etat.champs[c.key] || '').trim()) {
          blocsChamps[c.key].classList.add('invalide');
          premier ||= blocsChamps[c.key];
          erreurs.push(c.label);
        }
      }
      const ev = evaluer(f, etat.reponses);
      if (ev.manquants) {
        for (const s of f.sections) for (const it of s.items) {
          if (!it.options && !etat.reponses[it.id]) { cartes[it.id].classList.add('manque'); premier ||= cartes[it.id]; }
        }
      }
      if (erreurs.length || ev.manquants || sig.estVide()) {
        const parts = [];
        if (erreurs.length) parts.push(t('à remplir : {l}', { l: erreurs.join(', ') }));
        if (ev.manquants) parts.push(t('{n} point(s) sans réponse', { n: ev.manquants }));
        if (sig.estVide()) parts.push(t('signature manquante'));
        message.textContent = t('Fiche incomplète : {l}.', { l: parts.join(' ; ') });
        message.hidden = false;
        (premier || message).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      bouton.disabled = true;
      clearTimeout(minuterie);
      let fiche;
      try {
        fiche = await enregistrerFiche(f, etat, sig.image());
      } catch {
        message.textContent = t('Impossible d’enregistrer la fiche sur ce téléphone (stockage plein ou bloqué).');
        message.hidden = false;
        bouton.disabled = false;
        return;
      }
      confirmation(f, fiche, ev);
    });
  }

  async function enregistrerFiche(f, etat, signature) {
    const equipement = etat.champs[(f.fields.find((c) => c.role === 'equipement') || {}).key] || '';
    const operateur = etat.champs[(f.fields.find((c) => c.role === 'operateur') || {}).key] || '';
    const garder = (obj) => Object.fromEntries(Object.entries(obj || {}).filter(([k, v]) => etat.reponses[k] === 'nc' && v));
    const fiche = {
      id: etat.id, type: f.id, champs: etat.champs, reponses: etat.reponses, defauts: garder(etat.defauts), photos: garder(etat.photos),
      commentaire: etat.commentaire || '', signature, rempli_le: new Date().toISOString(),
      resume: `${f.title} · ${equipement} · ${operateur}`,
      appareil: jeton(),
    };
    await base.mettre('attente', fiche);
    await majAttente();
    demanderEnvoiArrierePlan();
    const memo = {};
    for (const c of f.fields) if (!c.auto && c.key !== 'shift') memo[c.key] = etat.champs[c.key];
    stock.ecrire(`memo-${f.id}`, memo);
    if (equipement) stock.ecrire(`engins-${f.id}`, [equipement, ...stock.lire(`engins-${f.id}`, []).filter((x) => x !== equipement)].slice(0, 6));
    stock.effacer(`brouillon-${f.id}`);
    return fiche;
  }

  // ---------------------------------------------------------------- confirmation
  async function confirmation(f, fiche, ev) {
    rafraichir = null;
    window.scrollTo(0, 0);
    app.replaceChildren();
    const texte = {
      APTE: t('Démarrage autorisé.'),
      RESERVE: t('Démarrage seulement avec l’accord du superviseur.'),
      INAPTE: t('Engin interdit de démarrer : consigner (cadenas + étiquette) et prévenir la maintenance.'),
    };
    const envoi = h('p', { class: 'envoi', role: 'status', text: t('Envoi en cours…') });
    app.append(h('div', { class: `confirmation ${ev.statut}` },
      h('div', { class: 'gros', text: libelle(ev.statut) }), h('p', { text: texte[ev.statut] })));
    const infos = h('section', { class: 'bloc' }, h('h2', { text: fiche.resume }));
    if (ev.pointsNc.length) {
      infos.append(h('p', { class: 'aide', text: t('Points non conformes :') }),
        h('ul', {}, ev.pointsNc.map((it) => h('li', {}, it.crit ? '★ ' : '', it.title, fiche.defauts[it.id] ? ` : ${fiche.defauts[it.id]}` : ''))));
    }
    infos.append(envoi);
    app.append(infos, h('p', {}, h('button', { class: 'btn noir', type: 'button', onclick: accueil }, t('Nouvelle fiche'))));
    await synchroniser();
    let restante = true;
    try { restante = (await base.tout('attente')).some((x) => x.id === fiche.id); } catch { /* rien */ }
    envoi.textContent = t(restante
      ? 'Fiche enregistrée sur ce téléphone : elle partira automatiquement dès que le réseau revient.'
      : 'Fiche envoyée au superviseur.');
  }

  // ---------------------------------------------------------------- démarrage
  async function chargerFiches() {
    try {
      const r = await fetch('/fiches.json', { cache: 'no-cache' });
      if (r.ok) { const j = await r.json(); stock.ecrire('fiches', j); return j; }
    } catch { /* hors ligne */ }
    return stock.lire('fiches', null);
  }

  async function demarrer() {
    if (L()) L().appliquer();
    majLangueEntete();
    majReseau();
    window.addEventListener('online', () => { majReseau(); synchroniser(); });
    window.addEventListener('offline', majReseau);
    document.addEventListener('synchro', () => {
      if (!jeton() && $('#liste-attente')) { porteActivation(() => { accueil(); synchroniser(); }, t('Ce téléphone n’est plus activé : demandez un nouveau code à votre chef. Les fiches en attente sont gardées.')); return; }
      if (!$('#liste-attente')) return;
      if (abonnement().etat !== etatAffiche) accueil(); else remplirListes();
    });
    try {
      navigator.serviceWorker?.addEventListener?.('message', (e) => {
        if (e.data && e.data.type === 'synchro') { majAttente(); remplirListes(); }
      });
    } catch { /* rien */ }
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* pas de cache hors ligne */ });
    FICHES_BRUTES = await chargerFiches();
    FICHES = FICHES_BRUTES && L() ? L().fiches(FICHES_BRUTES) : FICHES_BRUTES;
    if (!FICHES) {
      app.replaceChildren(h('div', { class: 'porte' }, h('h1', { text: t('Pas de réseau') }),
        h('p', { text: t('Ouvrez l’appli une première fois avec du réseau pour la charger sur ce téléphone.') })));
      return;
    }
    majMarque();
    await chargerReglages();
    if (await majAttente()) demanderEnvoiArrierePlan();
    const scan = codeEnginQr();
    if (scan) { stock.ecrire('engin-scanne', { code: scan, le: Date.now() }); if (!codeQr()) oublierQr(); }
    const suite = () => { if (!ouvrirEnginScanne()) accueil(); synchroniser(); };
    const r = reglages();
    if (!jeton()) porteActivation(suite);
    else if (codeQr()) porteActivation(suite, '', { deja: { e: r && r.entreprise ? r.entreprise.nom : '', s: r && r.site ? r.site.nom : '' } });
    else suite();
    setInterval(() => { synchroniser(); }, 60_000);
    setInterval(() => { chargerReglages(); }, 15 * 60_000);
  }

  self.Prestart = {
    h, stock, base, evaluer, synchroniser, majAttente, uuid, valeursParDefaut, zoneSignature, zonePhoto, reduirePhoto,
    enregistrerFiche, accueil, LIBELLE, libelle, reglages, enginsDe, abonnement, porteActivation, t,
    get fiches() { return FICHES; },
    set rafraichir(fn) { rafraichir = fn; },
  };

  demarrer();
})();
