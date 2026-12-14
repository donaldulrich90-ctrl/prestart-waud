'use strict';
/* Mode « images et voix » : pour les opérateurs qui lisent peu.
   Un point par écran avec un grand dessin, la consigne lue à voix haute, trois gros boutons de couleur,
   une photo du problème au lieu d'un texte, le résultat en plein écran.
   S'appuie sur les outils de app.js (self.Prestart). */
(() => {
  const app = document.querySelector('#app');
  const P = () => self.Prestart;
  const h = (...a) => P().h(...a);
  const L = () => self.PrestartLangue;
  const t = (s, v) => (L() ? L().t(s, v) : s);
  const dessin = (cle) => (self.ICONS || {})[cle] || '';
  const machine = (cle) => (self.MACHINES || {})[cle] || '';

  const TRACES = {
    fermer: '<path d="M8 8 L24 24 M24 8 L8 24"/>',
    retour: '<path d="M20 5 L9 16 L20 27"/>',
    suivant: '<path d="M12 5 L23 16 L12 27"/>',
    voix: '<path d="M4 12 H9 L16 6 V26 L9 20 H4 Z" fill="currentColor"/><path d="M20.5 11.5 A6 6 0 0 1 20.5 20.5 M24 8 A11 11 0 0 1 24 24"/>',
    muet: '<path d="M4 12 H9 L16 6 V26 L9 20 H4 Z" fill="currentColor"/><path d="M21 12 L29 20 M29 12 L21 20"/>',
    bon: '<path d="M5 17 L12.5 24.5 L27 8"/>',
    pasbon: '<path d="M8 8 L24 24 M24 8 L8 24"/>',
    so: '<path d="M6 16 H26"/>',
    photo: '<rect x="3" y="9" width="26" height="18" rx="3"/><circle cx="16" cy="18" r="5"/><path d="M11 9 L13 5 H19 L21 9"/>',
    envoyer: '<path d="M3 15 L29 4 L22 28 L15 19 Z"/><path d="M15 19 L29 4"/>',
    personne: '<circle cx="16" cy="10" r="6"/><path d="M5 29 C5 20 27 20 27 29"/>',
    effacer: '<path d="M11 7 H28 V25 H11 L3 16 Z"/><path d="M15 12 L23 20 M23 12 L15 20"/>',
    stylo: '<path d="M5 27 L7 20 L22 5 L27 10 L12 25 Z"/><path d="M19 8 L24 13"/>',
    attente: '<circle cx="16" cy="16" r="12"/><path d="M16 9 V16 L21 19"/>',
    nuage: '<path d="M9 25 A6 6 0 0 1 9 13 A8 8 0 0 1 24 12 A6.5 6.5 0 0 1 24 25 Z"/><path d="M16 15 V22 M12.5 18.5 L16 22 L19.5 18.5"/>',
    stop: '<path d="M11 3 H21 L29 11 V21 L21 29 H11 L3 21 V11 Z" fill="currentColor" stroke="none"/><path d="M10 16 H22" style="stroke:var(--barre-stop,#fff)" stroke-width="3.4"/>',
    attention: '<path d="M16 3 L30 28 H2 Z"/><path d="M16 12 V19"/><circle cx="16" cy="23.5" r="0.6"/>',
    question: '<circle cx="16" cy="16" r="13"/><path d="M12 12.5 A4 4 0 1 1 17.5 16.2 C16.4 16.8 16 17.6 16 19"/><circle cx="16" cy="23.5" r="0.6"/>',
  };
  const icone = (k) => `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACES[k]}</svg>`;
  const IMAGES_CHOIX = {
    Pelle: ['m', 'pelle'], Chargeuse: ['m', 'chargeuse'], Tombereau: ['m', 'tombereau'], Bulldozer: ['m', 'bulldozer'],
    Niveleuse: ['m', 'niveleuse'], RC: ['i', 'cyclone'], DD: ['i', 'carottier'], Production: ['i', 'plan_foration'],
  };
  const CHAMPS_COMPTEUR = ['compteur', 'compteur_debut', 'heures_moteur'];

  // Phrases lues à voix haute. La clé est aussi le nom du fichier enregistré dans une autre langue :
  // audio/<langue>/<clé>.mp3 (voir README et textes-a-enregistrer.csv).
  const PHRASES = {
    accueil: 'Choisis ton engin.',
    'qui-connu': 'Si c’est bien toi, appuie sur le bouton vert.',
    'qui-inconnu': 'Demande à ton chef d’écrire ton nom. Il faut le faire une seule fois.',
    'nom-dabord': 'Il faut d’abord écrire le nom.',
    numero: 'Touche ton engin.',
    'engins-vides': 'Il n’y a pas encore d’engin. Demande à ton chef de les enregistrer.',
    'choix-type_engin': 'Montre ton engin.',
    'choix-methode': 'Choisis la méthode de forage.',
    compteur: 'Regarde le compteur et tape le chiffre. Si tu ne peux pas, appuie sur passer.',
    'compteur-faux': 'Ce chiffre n’est pas bon. Efface et recommence.',
    probleme: 'Pas bon. Prends une photo du problème, puis appuie sur suivant.',
    'photo-ok': 'Photo prise. Appuie sur suivant.',
    'photo-erreur': 'La photo n’a pas marché. Réessaie.',
    'fin-APTE': 'C’est bon. Tu peux démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.',
    'fin-RESERVE': 'Il y a un problème. Appelle ton chef avant de démarrer. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.',
    'fin-INAPTE': 'Danger ! Ne démarre pas. Appelle la maintenance. Signe avec ton doigt dans le cadre, puis appuie sur envoyer.',
    'signer-dabord': 'Signe d’abord avec ton doigt dans le cadre.',
    'envoye-APTE': 'Merci. La fiche est envoyée. Tu peux démarrer.',
    'envoye-RESERVE': 'Merci. La fiche est envoyée. Appelle ton chef avant de démarrer.',
    'envoye-INAPTE': 'Merci. La fiche est envoyée. Ne démarre pas. Appelle la maintenance.',
    'garde-APTE': 'Merci. La fiche partira quand le réseau revient. Tu peux démarrer.',
    'garde-RESERVE': 'Merci. La fiche partira quand le réseau revient. Appelle ton chef avant de démarrer.',
    'garde-INAPTE': 'Merci. La fiche partira quand le réseau revient. Ne démarre pas. Appelle la maintenance.',
  };
  // Phrase dans la langue de l'appli (les enregistrements audio/<langue>/<clé>.mp3 gardent la même clé)
  const phrase = (cle) => t(PHRASES[cle]);
  const consignePoint = (it) => `${it.crit ? `${t('Attention, point important.')} ` : ''}${it.title}.${it.sub ? ` ${it.sub}.` : ''} ${t(it.options ? 'Montre le niveau.' : 'C’est bon ?')}`;
  const RESULTATS = {
    APTE: ['C’est bon. Tu peux démarrer.', 'bon'],
    RESERVE: ['Appelle ton chef avant de démarrer.', 'attention'],
    INAPTE: ['Ne démarre pas. Appelle la maintenance.', 'stop'],
  };
  const resultat = (statut) => [t(RESULTATS[statut][0]), RESULTATS[statut][1]];

  // ---------------------------------------------------------------- voix
  const voix = {
    audio: null,
    actif() { return P().stock.lire('voix', true); },
    langue() { const l = P().stock.lire('langue-voix', 'fr'); return /^[a-z]{2,12}$/.test(l) ? l : 'fr'; },
    stop() {
      try { if ('speechSynthesis' in window) speechSynthesis.cancel(); } catch { /* rien */ }
      if (this.audio) { this.audio.pause(); this.audio = null; }
    },
    // texte : lu par la voix du téléphone dans la langue de l'appli ; cle : enregistrement dans la langue choisie, s'il existe
    dire(texte, cle) {
      if (!this.actif() || !texte) return;
      this.stop();
      const langue = this.langue();
      if (langue !== 'fr' && cle) {
        const a = new Audio(`audio/${langue}/${cle}.mp3`);
        this.audio = a;
        a.play().catch(() => { if (this.audio === a) this.synthese(texte); });
        return;
      }
      this.synthese(texte);
    },
    synthese(texte) {
      try {
        if (!('speechSynthesis' in window)) return;
        const u = new SpeechSynthesisUtterance(texte);
        const lang = L() ? L().voix() : 'fr-FR';
        u.lang = lang;
        u.rate = 0.9;
        const prefixe = lang.slice(0, 2).toLowerCase();
        const v = speechSynthesis.getVoices().find((x) => String(x.lang).toLowerCase().replace('_', '-').startsWith(prefixe));
        if (v) u.voice = v;
        speechSynthesis.speak(u);
      } catch { /* pas de voix sur ce téléphone */ }
    },
  };
  try { if ('speechSynthesis' in window) speechSynthesis.getVoices(); } catch { /* rien */ }

  // Langues enregistrées (audio/langues.json, par exemple {"moore": "mooré"}) : rien ne s'affiche s'il n'y en a pas.
  let langues = null;
  const chargerLangues = () => (langues ||= fetch('audio/langues.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => { if (j) P().stock.ecrire('langues-voix', j); return j; })
    .catch(() => P().stock.lire('langues-voix', null)));

  function choixLangue() {
    const { stock } = P();
    const sel = h('select', { class: 'langue', 'aria-label': t('Langue de la voix'), hidden: true }, h('option', { value: 'fr' }, t('Voix de l’appli')));
    const remplir = (liste) => {
      for (const [code, nom] of Object.entries(liste && typeof liste === 'object' ? liste : {})) {
        if (/^[a-z]{2,12}$/.test(code) && code !== 'fr' && typeof nom === 'string') sel.append(h('option', { value: code }, t('Voix en {n}', { n: nom })));
      }
      sel.value = voix.langue();
      if (!sel.value) sel.value = 'fr';
      sel.hidden = sel.options.length < 2;
    };
    sel.addEventListener('change', () => { stock.ecrire('langue-voix', sel.value); voix.dire(phrase('accueil'), 'accueil'); });
    chargerLangues().then(remplir);
    return sel;
  }

  // ---------------------------------------------------------------- étapes et navigation
  const une = (fn) => { let fait = false; return (...a) => { if (fait) return; fait = true; fn(...a); }; };

  function etapes(f) {
    const liste = [{ type: 'qui' }, { type: 'engin' }];
    for (const c of f.fields) if (c.type === 'choice' && c.required && c.key !== 'shift') liste.push({ type: 'choix', champ: c });
    const compteur = f.fields.find((c) => CHAMPS_COMPTEUR.includes(c.key));
    if (compteur) liste.push({ type: 'nombre', champ: compteur });
    for (const s of f.sections) for (const it of s.items) liste.push({ type: 'point', it, section: s });
    liste.push({ type: 'fin' });
    return liste;
  }

  const cleEngin = (f) => (f.fields.find((c) => c.role === 'equipement') || {}).key;
  // L'engin choisi remplit aussi le type d'engin (pelle, tombereau…) quand son modèle en est un.
  function poserEngin(f, etat, g) {
    etat.champs[cleEngin(f)] = g.numero;
    etat.auto = {};
    for (const x of f.fields) {
      if (x.type === 'choice' && x.key !== 'shift' && g.modele && x.options.includes(g.modele)) {
        etat.champs[x.key] = g.modele;
        etat.auto[x.key] = true;
      }
    }
  }
  const enginScanne = (f, etat) => Boolean(etat.scan) && etat.champs[cleEngin(f)] === etat.scan;

  // engin : numéro lu sur l'étiquette QR de l'engin ; l'écran du choix de l'engin est alors sauté.
  function ouvrir(type, { engin = '' } = {}) {
    const { stock, uuid, valeursParDefaut } = P();
    const f = P().fiches && P().fiches[type];
    if (!f) return;
    let brouillon = stock.lire(`brouillon-${type}`, null);
    if (engin && brouillon && brouillon.champs && brouillon.champs[cleEngin(f)] && brouillon.champs[cleEngin(f)] !== engin) {
      stock.effacer(`brouillon-${type}`);
      brouillon = null;
    }
    const etat = brouillon && brouillon.type === type ? brouillon
      : { id: uuid(), type, champs: valeursParDefaut(f), reponses: {}, defauts: {}, photos: {}, commentaire: '', signature: '' };
    const g = engin ? P().enginsDe(f.id).find((x) => x.numero === engin) : null;
    if (g) { poserEngin(f, etat, g); etat.scan = g.numero; stock.ecrire(`brouillon-${type}`, etat); }
    else if (!engin) delete etat.scan; // ouverte depuis l'accueil : l'écran du choix de l'engin revient
    etat.photos ||= {};
    etat.pas = Number.isInteger(etat.pas) ? etat.pas : 0;
    const cleOp = (f.fields.find((c) => c.role === 'operateur') || {}).key;
    const nom = stock.lire('operateur-telephone', '');
    if (nom && cleOp && !etat.champs[cleOp]) etat.champs[cleOp] = nom;
    const ctx = { f, etat, liste: etapes(f), sauver: () => stock.ecrire(`brouillon-${type}`, etat) };
    afficher(ctx);
  }

  function afficher(ctx) {
    // changement de langue : l'écran en cours est réaffiché avec la fiche traduite
    P().rafraichir = () => {
      const f = P().fiches && P().fiches[ctx.f.id];
      if (f) { ctx.f = f; ctx.liste = etapes(f); }
      afficher(ctx);
    };
    if (!ctx.liste[ctx.etat.pas]) ctx.etat.pas = 0;
    let e = ctx.liste[ctx.etat.pas];
    while ((e.type === 'choix' && ctx.etat.auto && ctx.etat.auto[e.champ.key] && ctx.etat.champs[e.champ.key])
      || (e.type === 'engin' && enginScanne(ctx.f, ctx.etat))) {
      const pas = ctx.etat.pas + (ctx.sens || 1);
      if (!ctx.liste[pas]) break;
      ctx.etat.pas = pas;
      e = ctx.liste[pas];
    }
    if (e.type === 'qui') return ecranQui(ctx);
    if (e.type === 'engin') return ecranEngin(ctx);
    if (e.type === 'choix') return ecranChoix(ctx, e);
    if (e.type === 'nombre') return ecranNombre(ctx, e);
    if (e.type === 'point') return ecranPoint(ctx, e);
    return ecranFin(ctx);
  }
  function suivant(ctx) { ctx.sens = 1; ctx.etat.pas = Math.min(ctx.etat.pas + 1, ctx.liste.length - 1); ctx.sauver(); afficher(ctx); }
  function precedent(ctx) { if (ctx.etat.pas === 0) { quitter(ctx); return; } ctx.sens = -1; ctx.etat.pas -= 1; ctx.sauver(); afficher(ctx); }
  function quitter(ctx) { voix.stop(); ctx.sauver(); P().accueil(); }

  // parole : [texte lu par le téléphone, clé de l'enregistrement]
  function ecran(ctx, parole, contenu, { sansBarre = false } = {}) {
    window.scrollTo(0, 0);
    const [texte, cle] = parole;
    const part = Math.round((100 * ctx.etat.pas) / (ctx.liste.length - 1));
    const bVoix = h('button', { class: 's-rond', type: 'button', 'aria-label': t('Écouter la consigne'), svg: icone(voix.actif() ? 'voix' : 'muet'),
      onclick: () => { if (!voix.actif()) { P().stock.ecrire('voix', true); bVoix.innerHTML = icone('voix'); } voix.dire(texte, cle); } });
    const barre = sansBarre ? null : h('div', { class: 's-barre' },
      h('button', { class: 's-rond', type: 'button', 'aria-label': t('Quitter (la fiche est gardée)'), svg: icone('fermer'), onclick: () => quitter(ctx) }),
      h('button', { class: 's-rond', type: 'button', 'aria-label': t('Revenir en arrière'), svg: icone('retour'), onclick: () => precedent(ctx) }),
      h('div', { class: 's-progres', role: 'progressbar', 'aria-label': t('Avancement'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(part) },
        h('i', { style: `width:${part}%` })),
      bVoix);
    app.replaceChildren(h('div', { class: 's-ecran', style: `--acc:${ctx.f.accent};--tint:${ctx.f.tint}` }, barre, contenu));
    voix.dire(texte, cle);
  }

  const grandBouton = (cls, ic, texte, action) =>
    h('button', { class: `s-grand ${cls}`, type: 'button', onclick: action }, ic ? h('span', { class: 's-ic', svg: icone(ic) }) : null, h('span', { text: texte }));

  // Clavier à gros chiffres (numéro d'engin, compteur)
  function clavier(depart, { max = 20, autre = '-', raccourcis = [] } = {}) {
    const k = { v: String(depart || ''), siChange: () => {} };
    k.affichage = h('div', { class: 's-affichage', 'aria-live': 'polite' });
    k.mettre = (x) => { k.v = String(x).slice(0, max); k.affichage.textContent = k.v || '—'; k.siChange(k.v); };
    k.touches = h('div', { class: 's-clavier' },
      [...'123456789'].map((t) => h('button', { type: 'button', onclick: () => k.mettre(k.v + t) }, t)),
      autre ? h('button', { type: 'button', 'aria-label': t(autre === ',' ? 'Virgule' : 'Tiret'), onclick: () => k.mettre(k.v + autre) }, autre) : h('span'),
      h('button', { type: 'button', onclick: () => k.mettre(`${k.v}0`) }, '0'),
      h('button', { type: 'button', 'aria-label': t('Effacer le dernier signe'), svg: icone('effacer'), onclick: () => k.mettre(k.v.slice(0, -1)) }));
    k.rangee = raccourcis.length ? h('div', { class: 's-recents' },
      raccourcis.map(([texte, valeur, cls]) => h('button', { type: 'button', class: cls || null, onclick: () => k.mettre(valeur) }, texte))) : null;
    k.affichage.textContent = k.v || '—';
    return k;
  }

  // ---------------------------------------------------------------- qui es-tu ?
  function ecranQui(ctx) {
    const { f, etat } = ctx;
    const role = f.fields.find((c) => c.role === 'operateur');
    const nom = etat.champs[role.key] || '';
    const champ = h('input', { class: 's-saisie', type: 'text', maxlength: '80', autocomplete: 'off', 'aria-label': t('Nom et prénom de l’opérateur'), placeholder: t('Nom et prénom') });
    champ.value = nom;
    const zoneSaisie = h('div', { class: 's-colonne', hidden: Boolean(nom) },
      h('div', { class: 's-aide', text: t('À écrire une seule fois sur ce téléphone (le chef peut aider).') }), champ);
    const valider = () => {
      const v = champ.value.trim();
      if (!v) { zoneSaisie.hidden = false; champ.focus(); voix.dire(phrase('nom-dabord'), 'nom-dabord'); return; }
      etat.champs[role.key] = v;
      P().stock.ecrire('operateur-telephone', v);
      suivant(ctx);
    };
    const bouton = grandBouton('vert', 'bon', t(nom ? 'C’EST MOI' : 'VALIDER'), valider);
    const titre = nom ? h('div', { class: 's-titre', text: nom }) : null;
    const autre = nom ? h('button', { class: 'btn petit', type: 'button', onclick: () => {
      zoneSaisie.hidden = false; champ.value = ''; champ.focus();
      bouton.lastChild.textContent = t('VALIDER'); autre.hidden = true; titre.hidden = true;
    } }, t('Ce n’est pas moi')) : null;
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') valider(); });
    const scanne = enginScanne(f, etat) ? h('div', { class: 's-carte ligne s-scanne' }, h('span', { class: 's-image machine', svg: machine(f.machine) }),
      h('span', { class: 's-numero', text: etat.scan })) : null;
    ecran(ctx, nom ? [`${t('Bonjour {n}.', { n: nom })} ${phrase('qui-connu')}`, 'qui-connu'] : [phrase('qui-inconnu'), 'qui-inconnu'], h('div', { class: 's-colonne' },
      scanne,
      h('div', { class: 's-carte' }, h('span', { class: 's-image petit', svg: icone('personne') }), titre),
      zoneSaisie, bouton, autre));
  }

  // ---------------------------------------------------------------- engin : liste enregistrée par le chef
  function ecranEngin(ctx) {
    const { f, etat } = ctx;
    const c = f.fields.find((x) => x.role === 'equipement');
    const liste = P().enginsDe(f.id);
    if (!liste.length) {
      ecran(ctx, [phrase('engins-vides'), 'engins-vides'], h('div', { class: 's-colonne' },
        h('div', { class: 's-carte' }, h('span', { class: 's-image machine', svg: machine(f.machine) }),
          h('div', { class: 's-titre', text: t('Aucun engin') }),
          h('div', { class: 's-sous', text: t('Le chef doit enregistrer ses engins dans l’espace chef.') })),
        grandBouton('noir', 'fermer', t('QUITTER'), () => quitter(ctx))));
      return;
    }
    const choisir = une((g) => {
      poserEngin(f, etat, g);
      setTimeout(() => suivant(ctx), 200);
    });
    const grille = h('div', { class: 's-engins' }, liste.map((g) => {
      const b = h('button', { type: 'button', 'aria-pressed': String(etat.champs[c.key] === g.numero),
        onclick: () => { b.setAttribute('aria-pressed', 'true'); choisir(g); } },
      h('span', { class: 's-image machine', svg: machine(f.machine) }),
      h('span', { class: 's-numero', text: g.numero }),
      g.modele ? h('span', { class: 's-modele', text: g.modele }) : null);
      return b;
    }));
    ecran(ctx, [phrase('numero'), 'numero'], grille);
  }

  // ---------------------------------------------------------------- choix en images (type d'engin, méthode)
  function ecranChoix(ctx, etape) {
    const { etat } = ctx;
    const c = etape.champ;
    const choisir = une((o) => { etat.champs[c.key] = o; if (etat.auto) delete etat.auto[c.key]; setTimeout(() => suivant(ctx), 250); });
    const grille = h('div', { class: 's-images' }, c.options.map((o) => {
      const [genre, cle] = IMAGES_CHOIX[o] || [];
      const svg = genre === 'm' ? machine(cle) : genre === 'i' ? dessin(cle) : icone('question');
      const b = h('button', { type: 'button', 'aria-pressed': String(etat.champs[c.key] === o),
        onclick: () => { b.setAttribute('aria-pressed', 'true'); choisir(o); } },
      h('span', { class: `s-image ${genre === 'm' ? 'machine' : 'mini'}`, svg }), h('span', { text: t(o) }));
      return b;
    }));
    ecran(ctx, [PHRASES[`choix-${c.key}`] ? phrase(`choix-${c.key}`) : `${c.label}.`, `choix-${c.key}`], grille);
  }

  // ---------------------------------------------------------------- compteur
  function ecranNombre(ctx, etape) {
    const { etat } = ctx;
    const c = etape.champ;
    const k = clavier(etat.champs[c.key], { max: 10, autre: ',' });
    const ok = grandBouton('vert', 'bon', t('OK'), () => {
      const v = k.v.replace(/,$/, '');
      if (v && !/^\d+(,\d+)?$/.test(v)) { voix.dire(phrase('compteur-faux'), 'compteur-faux'); return; }
      etat.champs[c.key] = v;
      suivant(ctx);
    });
    ecran(ctx, [phrase('compteur'), 'compteur'], h('div', { class: 's-colonne' },
      h('div', { class: 's-carte ligne' }, h('span', { class: 's-image mini', svg: dessin('tableau_bord') }),
        h('div', {}, h('div', { class: 's-sous', text: c.label }), k.affichage)),
      k.touches,
      h('div', { class: 's-deux' }, grandBouton('gris', 'suivant', t('PASSER'), () => suivant(ctx)), ok)));
  }

  // ---------------------------------------------------------------- un point de contrôle
  function ecranPoint(ctx, etape) {
    const { etat } = ctx;
    const it = etape.it;
    const rep = etat.reponses[it.id];
    const carte = h('div', { class: `s-carte${it.crit ? ' critique' : ''}` },
      h('div', { class: 's-rubrique', text: `${etape.section.num}. ${etape.section.title}` }),
      it.crit ? h('div', { class: 's-alerte' }, h('span', { class: 's-ic', svg: icone('stop') }), t('Point important')) : null,
      h('div', { class: 's-image', svg: dessin(it.icon) }),
      h('div', { class: 's-titre', text: it.title }),
      it.sub ? h('div', { class: 's-sous', text: it.sub }) : null);
    let zone;
    if (it.options) {
      const choisir = une((o) => { etat.reponses[it.id] = o; setTimeout(() => suivant(ctx), 200); });
      zone = h('div', { class: 's-options' }, it.options.map((o) => {
        const b = h('button', { type: 'button', 'aria-pressed': String(rep === o), onclick: () => { b.setAttribute('aria-pressed', 'true'); choisir(o); } }, t(o));
        return b;
      }));
    } else {
      const boutons = [];
      const choisir = une((v) => {
        etat.reponses[it.id] = v;
        for (const b of boutons) b.setAttribute('aria-pressed', String(b.dataset.v === v));
        if (v === 'nc') { ctx.sauver(); ecranProbleme(ctx, etape); return; }
        setTimeout(() => suivant(ctx), 220);
      });
      const bouton = (v, cls, ic, texte) => {
        const b = h('button', { type: 'button', class: cls, 'data-v': v, 'aria-pressed': String(rep === v), onclick: () => choisir(v) },
          h('span', { class: 's-ic', svg: icone(ic) }), texte);
        boutons.push(b);
        return b;
      };
      zone = h('div', { class: 's-choix' },
        bouton('ok', 's-bon', 'bon', t('BON')), bouton('nc', 's-pasbon', 'pasbon', t('PAS BON')), bouton('so', 's-so', 'so', t('PAS CONCERNÉ')));
    }
    ecran(ctx, [consignePoint(it), it.id], h('div', { class: 's-colonne' }, carte, zone));
  }

  // ---------------------------------------------------------------- photo du problème
  function ecranProbleme(ctx, etape) {
    const { etat } = ctx;
    const it = etape.it;
    const apercu = h('img', { class: 's-photo', alt: t('Photo du problème : {p}', { p: it.title }), hidden: !etat.photos[it.id] });
    if (etat.photos[it.id]) apercu.src = etat.photos[it.id];
    const entree = h('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true });
    const prendre = grandBouton('blanc', 'photo', t(etat.photos[it.id] ? 'REPRENDRE LA PHOTO' : 'PRENDRE UNE PHOTO'), () => entree.click());
    entree.addEventListener('change', async () => {
      const fichier = entree.files && entree.files[0];
      entree.value = '';
      if (!fichier) return;
      try {
        etat.photos[it.id] = await P().reduirePhoto(fichier);
        apercu.src = etat.photos[it.id];
        apercu.hidden = false;
        prendre.lastChild.textContent = t('REPRENDRE LA PHOTO');
        ctx.sauver();
        voix.dire(phrase('photo-ok'), 'photo-ok');
      } catch { voix.dire(phrase('photo-erreur'), 'photo-erreur'); }
    });
    ecran(ctx, [phrase('probleme'), 'probleme'], h('div', { class: 's-colonne' },
      h('div', { class: 's-carte probleme ligne' }, h('span', { class: 's-image mini', svg: dessin(it.icon) }),
        h('div', {}, h('div', { class: 's-titre', text: it.title }), h('div', { class: 's-sous rouge' }, h('span', { class: 's-ic', svg: icone('pasbon') }), t('PAS BON')))),
      prendre, entree, apercu,
      h('div', { class: 's-deux' },
        grandBouton('gris', 'retour', t('CORRIGER'), () => { delete etat.reponses[it.id]; delete etat.photos[it.id]; ctx.sauver(); afficher(ctx); }),
        grandBouton('vert', 'suivant', t('SUIVANT'), une(() => suivant(ctx))))));
  }

  // ---------------------------------------------------------------- résultat, signature, envoi
  function ecranFin(ctx) {
    const { f, etat } = ctx;
    const cle = (role) => (f.fields.find((c) => c.role === role) || {}).key;
    const manque = ctx.liste.findIndex((e) => (e.type === 'qui' && !etat.champs[cle('operateur')])
      || (e.type === 'engin' && !etat.champs[cle('equipement')])
      || (e.type === 'choix' && !etat.champs[e.champ.key])
      || (e.type === 'point' && !e.it.options && !etat.reponses[e.it.id]));
    if (manque >= 0) { etat.pas = manque; ctx.sauver(); afficher(ctx); return; }
    const ev = P().evaluer(f, etat.reponses);
    const [texteResultat, ic] = resultat(ev.statut);
    const sig = P().zoneSignature(() => { etat.signature = sig.image(); ctx.sauver(); });
    sig.charger(etat.signature);
    const msg = h('p', { class: 's-aide', role: 'alert' });
    const envoyer = grandBouton('vert', 'envoyer', t('ENVOYER'), async () => {
      if (sig.estVide()) { msg.textContent = t('Signe d’abord dans le cadre.'); voix.dire(phrase('signer-dabord'), 'signer-dabord'); return; }
      envoyer.disabled = true;
      try {
        const fiche = await P().enregistrerFiche(f, etat, sig.image());
        ecranEnvoi(ctx, fiche, ev);
      } catch {
        msg.textContent = t('Impossible d’enregistrer la fiche sur ce téléphone.');
        envoyer.disabled = false;
      }
    });
    ecran(ctx, [phrase(`fin-${ev.statut}`), `fin-${ev.statut}`], h('div', { class: 's-colonne' },
      h('div', { class: `s-resultat ${ev.statut}` }, h('span', { class: 's-gros', svg: icone(ic) }),
        h('strong', { text: P().libelle(ev.statut) }), h('span', { text: texteResultat })),
      ev.pointsNc.length ? h('div', { class: 's-nc' }, ev.pointsNc.map((it) => h('div', { class: 's-nc-point' },
        etat.photos[it.id] ? h('img', { src: etat.photos[it.id], alt: '' }) : h('span', { class: 's-image mini', svg: dessin(it.icon) }),
        h('span', { text: it.title })))) : null,
      h('div', { class: 's-aide ligne' }, h('span', { class: 's-ic', svg: icone('stylo') }), t('Signe ici avec ton doigt')),
      h('div', { class: 'signature-boite' }, sig.canvas),
      h('button', { class: 'btn petit', type: 'button', onclick: () => sig.effacer() }, t('Effacer la signature')),
      msg, envoyer));
  }

  async function ecranEnvoi(ctx, fiche, ev) {
    const [texteResultat, ic] = resultat(ev.statut);
    P().rafraichir = null;
    const etatEnvoi = h('div', { class: 's-envoi', role: 'status' }, h('span', { class: 's-gros petit', svg: icone('attente') }), h('strong', { text: t('Envoi…') }));
    ecran(ctx, ['', ''], h('div', { class: 's-colonne' },
      h('div', { class: `s-resultat ${ev.statut}` }, h('span', { class: 's-gros', svg: icone(ic) }), h('strong', { text: P().libelle(ev.statut) }), h('span', { text: texteResultat })),
      etatEnvoi,
      grandBouton('noir', 'bon', t('TERMINÉ'), () => { voix.stop(); P().accueil(); })), { sansBarre: true });
    await P().synchroniser();
    let reste = true;
    try { reste = (await P().base.tout('attente')).some((x) => x.id === fiche.id); } catch { /* rien */ }
    etatEnvoi.replaceChildren(h('span', { class: 's-gros petit', svg: icone(reste ? 'nuage' : 'bon') }),
      h('strong', { text: t(reste ? 'Fiche gardée sur le téléphone : elle partira quand le réseau revient.' : 'Fiche envoyée au chef.') }));
    const cle = `${reste ? 'garde' : 'envoye'}-${ev.statut}`;
    voix.dire(phrase(cle), cle);
  }

  self.PrestartSimple = { ouvrir, voix, icone, choixLangue, PHRASES, phrase, consignePoint };
})();
