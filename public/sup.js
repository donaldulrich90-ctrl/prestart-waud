'use strict';
/* Prestart GOOD ENGINEERS — espace superviseur : fiches du jour, défauts à traiter, historique, export. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const app = $('#app');

  function h(tag, attrs, ...enfants) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const e of enfants.flat()) {
      if (e == null || e === false) continue;
      el.append(e instanceof Node ? e : document.createTextNode(String(e)));
    }
    return el;
  }

  const LIBELLE = { APTE: 'Apte', RESERVE: 'Apte sous réserve', INAPTE: 'Inapte' };
  const REP = { ok: ['✓', 'ok'], nc: ['✗', 'nc'], so: ['SO', 'so'] };
  const dateFr = (iso) => { try { return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } catch { return iso || ''; } };
  const jourFr = (j) => (j ? j.split('-').reverse().join('/') : '');
  const pad = (n) => String(n).padStart(2, '0');
  const ilYa = (jours) => { const d = new Date(Date.now() - jours * 86400000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

  let moi = null;
  let ficheOuverte = null;
  let PARC = { sites: [], engins: [], telephones: [], compteurs: {}, limites: {} };
  let FICHES = null;
  let minuterie = null;
  const CATEG = { lv: 'Véhicule léger (LV)', engin: 'Engin lourd', foreuse: 'Foreuse' };
  const MODELES = { engin: ['Pelle', 'Chargeuse', 'Tombereau', 'Bulldozer', 'Niveleuse', 'Autre'] };

  async function appel(url, options = {}) {
    const r = await fetch(url, { credentials: 'same-origin', ...options });
    if (r.status === 401) { const j = await r.json().catch(() => ({})); porteConnexion(j.erreur); throw new Error('Session terminée'); }
    if (r.status === 402) { const j = await r.json().catch(() => ({})); pageBloquee(j.erreur); throw new Error(j.erreur || 'Abonnement suspendu'); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.erreur || `Erreur ${r.status}`);
    }
    return r;
  }
  const envoyerJson = (url, corps) => appel(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps || {}) });

  // ---------------------------------------------------------------- connexion par le portail GOOD ENGINEERS
  function porteConnexion(message) {
    clearInterval(minuterie);
    $('#deconnexion').hidden = true;
    $('#maj').hidden = true;
    const portail = (moi && moi.portail) || 'https://geportail.faeststore.com';
    app.replaceChildren(h('div', { class: 'porte' },
      h('h1', { text: 'Espace chef' }),
      h('p', { text: message && message !== 'Session terminée' ? message : 'Connectez-vous depuis le portail GOOD ENGINEERS, puis ouvrez le module Prestart.' }),
      h('p', {}, h('a', { class: 'btn noir', href: `${portail}/go/prestart/` }, 'Ouvrir depuis le portail'))));
  }

  function pageBloquee(message) {
    clearInterval(minuterie);
    app.replaceChildren(h('div', { class: 'porte' },
      h('h1', { text: 'Abonnement suspendu' }),
      h('p', { text: message || 'Contactez GOOD ENGINEERS pour renouveler votre abonnement Prestart.' }),
      h('p', { class: 'aide', text: 'Vos fiches sont conservées : elles seront de nouveau visibles dès le renouvellement.' })));
  }

  function majEntete() {
    if (!moi) return;
    self.PrestartMarque.entete(moi.entreprise, 'Prestart · espace chef');
    document.title = `Prestart · ${moi.entreprise.nom} — espace chef`;
    $('#qui').textContent = moi.nom;
    $('#qui').hidden = false;
    $('#deconnexion').hidden = false;
  }

  const ONGLETS = [['fiches', 'Fiches'], ['engins', 'Engins'], ['telephones', 'Téléphones'], ['sites', 'Sites'], ['abonnement', 'Abonnement']];
  let ongletActif = 'fiches';

  function cadre() {
    const nav = h('nav', { class: 'onglets', 'aria-label': 'Sections' }, ONGLETS.map(([cle, lib]) =>
      h('button', { type: 'button', class: 'onglet', 'aria-current': String(cle === ongletActif), onclick: () => { ongletActif = cle; afficherOnglet(); } }, lib)));
    const ab = moi.abonnement;
    const bandeau = ab.etat === 'grace'
      ? h('div', { class: 'bandeau-abonnement grace', role: 'alert' }, h('strong', { text: 'Abonnement terminé. ' }),
        `Le Prestart reste utilisable jusqu’au ${jourFr(ab.jusquau)} (${ab.jours_restants} jour${ab.jours_restants > 1 ? 's' : ''}). Contactez GOOD ENGINEERS pour le renouveler.`)
      : null;
    app.replaceChildren(bandeau || '', nav, h('div', { id: 'contenu' }));
  }

  async function afficherOnglet() {
    for (const b of document.querySelectorAll('.onglet')) b.setAttribute('aria-current', String(b.textContent === Object.fromEntries(ONGLETS)[ongletActif]));
    clearInterval(minuterie);
    $('#maj').hidden = true;
    const zone = $('#contenu');
    if (ongletActif === 'fiches') { tableau(zone); return; }
    try { PARC = await (await appel('/api/superviseur/parc')).json(); } catch (e) { zone.replaceChildren(h('p', { class: 'message', text: e.message })); return; }
    if (ongletActif === 'engins') vueEngins(zone);
    else if (ongletActif === 'telephones') vueTelephones(zone);
    else if (ongletActif === 'sites') vueSites(zone);
    else vueAbonnement(zone);
  }

  const estAdmin = () => moi && moi.role === 'admin';
  const compteur = (quoi, lib) => h('p', { class: `compteur${PARC.compteurs[quoi] >= PARC.limites[quoi] ? ' plein' : ''}` },
    h('strong', { text: `${PARC.compteurs[quoi]} / ${PARC.limites[quoi]}` }), ` ${lib} de votre forfait`);
  const nomSite = (id) => (PARC.sites.find((x) => x.id === id) || {}).nom || '';
  const messageAdmin = () => (estAdmin() ? null : h('p', { class: 'aide', text: 'Seul l’administrateur du compte de votre entreprise peut modifier cette liste.' }));

  async function action(fn, err) {
    try { PARC = await (await fn()).json(); afficherOnglet(); }
    catch (e) { if (err) err.textContent = e.message; }
  }

  // ---------------------------------------------------------------- engins
  function vueEngins(zone) {
    const err = h('p', { class: 'aide', role: 'alert' });
    const numero = h('input', { type: 'text', maxlength: '20', placeholder: 'Ex. T-12', 'aria-label': 'Numéro de l’engin' });
    const categorie = h('select', { 'aria-label': 'Type' }, Object.entries(CATEG).map(([k, v]) => h('option', { value: k }, v)));
    const modele = h('input', { type: 'text', maxlength: '40', list: 'modeles-engins', placeholder: 'Ex. Tombereau, Toyota Hilux…', 'aria-label': 'Modèle' });
    const liste = h('datalist', { id: 'modeles-engins' }, MODELES.engin.map((m) => h('option', { value: m })));
    const site = h('select', { 'aria-label': 'Site' }, h('option', { value: '' }, 'Tous les sites'),
      PARC.sites.filter((x) => x.actif).map((x) => h('option', { value: String(x.id) }, x.nom)));
    const ajouter = () => {
      if (!numero.value.trim()) { err.textContent = 'Indiquez le numéro de l’engin.'; numero.focus(); return; }
      action(() => envoyerJson('/api/superviseur/engins', { numero: numero.value, categorie: categorie.value, modele: modele.value, site_id: site.value || null }), err);
    };
    const corps = h('tbody', {}, PARC.engins.map((g) => h('tr', { class: g.actif ? '' : 'inactif' },
      h('td', {}, h('strong', { text: g.numero })), h('td', { text: CATEG[g.categorie] || g.categorie }), h('td', { text: g.modele || '—' }),
      h('td', { text: g.site_id ? nomSite(g.site_id) : 'Tous' }),
      h('td', {}, g.actif ? h('a', { class: 'btn petit', href: `/etiquettes?engin=${g.id}`, target: '_blank', rel: 'noopener' }, '🖨 Étiquette QR') : '—'),
      h('td', {}, estAdmin() ? h('button', { class: 'btn petit', type: 'button',
        onclick: () => action(() => envoyerJson(`/api/superviseur/engins/${g.id}`, { actif: !g.actif }), err) }, g.actif ? 'Retirer' : 'Remettre') : (g.actif ? 'Actif' : 'Retiré')))));
    zone.replaceChildren(h('section', { class: 'bloc' }, h('h2', { text: 'Engins' }),
      compteur('engins', 'engins'),
      h('p', { class: 'aide', text: 'Les opérateurs choisissent leur engin dans cette liste, ou scannent l’étiquette QR collée sur l’engin : sa fiche s’ouvre, l’engin déjà choisi (le téléphone doit être activé). Collez l’étiquette dans la cabine, à l’abri de la poussière et du soleil. Un engin retiré libère une place du forfait ; ses anciennes fiches sont gardées.' }),
      PARC.engins.some((g) => g.actif) ? h('p', {}, h('a', { class: 'btn petit', href: '/etiquettes', target: '_blank', rel: 'noopener' }, '🖨 Imprimer les étiquettes QR de tous les engins')) : null,
      estAdmin() ? h('div', { class: 'filtres' },
        h('label', {}, 'Numéro', numero), h('label', {}, 'Type', categorie), h('label', {}, 'Modèle (facultatif)', modele, liste),
        h('label', {}, 'Site', site), h('button', { class: 'btn petit noir', type: 'button', onclick: ajouter }, 'Ajouter l’engin')) : messageAdmin(),
      err,
      PARC.engins.length ? h('div', { class: 'scroll' }, h('table', { class: 'hist' },
        h('thead', {}, h('tr', {}, ['Numéro', 'Type', 'Modèle', 'Site', 'Étiquette', ''].map((t) => h('th', { scope: 'col', text: t })))), corps))
        : h('p', { class: 'vide', text: 'Aucun engin enregistré.' })));
  }

  // ---------------------------------------------------------------- téléphones
  function vueTelephones(zone) {
    const err = h('p', { class: 'aide', role: 'alert' });
    const corps = h('tbody', {}, PARC.telephones.map((t) => h('tr', { class: t.actif ? '' : 'inactif' },
      h('td', {}, h('strong', { text: t.nom }),
        t.exterieur ? h('div', { class: 'aide', text: `Extérieur${t.societe ? ` · ${t.societe}` : ''}` }) : null),
      h('td', { text: nomSite(t.site_id) }),
      h('td', { text: dateFr(t.cree_le) }), h('td', { text: t.vu_le ? dateFr(t.vu_le) : '—' }),
      h('td', {}, estAdmin() ? h('button', { class: 'btn petit', type: 'button',
        onclick: () => action(() => envoyerJson(`/api/superviseur/telephones/${t.id}`, { actif: !t.actif }), err) }, t.actif ? 'Désactiver' : 'Réactiver') : (t.actif ? 'Activé' : 'Désactivé')))));
    zone.replaceChildren(h('section', { class: 'bloc' }, h('h2', { text: 'Téléphones des opérateurs' }),
      compteur('telephones', 'téléphones'),
      h('p', { class: 'aide' }, 'Pour ajouter un téléphone : scannez le QR code de l’affiche du site (onglet Sites), ou ouvrez ', h('strong', { text: location.origin }),
        ' sur le téléphone et tapez le code à 6 chiffres du site. Les personnes extérieures (sous-traitants, visiteurs) font de même : leur téléphone compte dans le forfait. Un téléphone perdu, changé ou d’un visiteur parti se désactive ici : sa place du forfait est libérée.'),
      err,
      PARC.telephones.length ? h('div', { class: 'scroll' }, h('table', { class: 'hist' },
        h('thead', {}, h('tr', {}, ['Téléphone', 'Site', 'Activé le', 'Dernier passage', ''].map((x) => h('th', { scope: 'col', text: x })))), corps))
        : h('p', { class: 'vide', text: 'Aucun téléphone activé.' })));
  }

  // ---------------------------------------------------------------- sites
  function vueSites(zone) {
    const err = h('p', { class: 'aide', role: 'alert' });
    const nom = h('input', { type: 'text', maxlength: '80', placeholder: 'Ex. Mine de Bomboré', 'aria-label': 'Nom du site' });
    const ajouter = () => {
      if (!nom.value.trim()) { err.textContent = 'Indiquez le nom du site.'; nom.focus(); return; }
      action(() => envoyerJson('/api/superviseur/sites', { nom: nom.value }), err);
    };
    zone.replaceChildren(h('section', { class: 'bloc' }, h('h2', { text: 'Sites' }),
      compteur('sites', 'sites'),
      h('p', { class: 'aide', text: 'Chaque site a son code à 6 chiffres et son affiche avec un QR code : l’opérateur scanne le QR (ou tape le code) une seule fois pour activer son téléphone, en français, en anglais, en hindi ou en chinois. Changez le code s’il a circulé hors de l’équipe : l’ancienne affiche ne marche plus, imprimez la nouvelle (les téléphones déjà activés continuent).' }),
      PARC.sites.some((x) => x.actif) ? h('p', {}, h('a', { class: 'btn petit', href: '/affiche', target: '_blank', rel: 'noopener' }, '🖨 Imprimer les affiches QR de tous les sites')) : null,
      estAdmin() ? h('div', { class: 'filtres' }, h('label', {}, 'Nouveau site', nom),
        h('button', { class: 'btn petit noir', type: 'button', onclick: ajouter }, 'Ajouter le site')) : messageAdmin(),
      err,
      PARC.sites.length ? h('div', { class: 'sites' }, PARC.sites.map((x) => h('article', { class: `site${x.actif ? '' : ' inactif'}` },
        h('div', {}, h('strong', { text: x.nom }), h('span', { class: 'aide', text: ` · ${x.telephones} téléphone(s)` })),
        h('div', { class: 'code-site', 'aria-label': `Code d’activation : ${x.code.split('').join(' ')}`, text: x.actif ? x.code.replace(/(\d{3})(\d{3})/, '$1 $2') : '— — —' }),
        x.actif ? h('a', { class: 'btn petit', href: `/affiche?site=${x.id}`, target: '_blank', rel: 'noopener' }, '🖨 Affiche QR') : null,
        estAdmin() ? h('div', { class: 'actions' },
          x.actif ? h('button', { class: 'btn petit', type: 'button', onclick: () => action(() => envoyerJson(`/api/superviseur/sites/${x.id}/code`), err) }, 'Nouveau code') : null,
          h('button', { class: 'btn petit', type: 'button', onclick: () => action(() => envoyerJson(`/api/superviseur/sites/${x.id}`, { actif: !x.actif }), err) }, x.actif ? 'Fermer le site' : 'Rouvrir')) : null)))
        : h('p', { class: 'vide', text: 'Aucun site : commencez par ajouter un site.' })));
  }

  // ---------------------------------------------------------------- abonnement
  function vueAbonnement(zone) {
    const ab = moi.abonnement;
    const etat = { actif: 'Actif', grace: 'Terminé : période de grâce', bloque: 'Suspendu' }[ab.etat];
    const ligne = (lib, val) => h('div', {}, h('span', { text: lib }), val);
    zone.replaceChildren(h('section', { class: 'bloc' }, h('h2', { text: 'Abonnement Prestart' }),
      h('div', { class: 'grille-infos' },
        ligne('État', etat),
        ligne('Fin', ab.fin ? jourFr(ab.fin) : 'Sans date de fin'),
        ab.etat === 'grace' ? ligne('Utilisable jusqu’au', jourFr(ab.jusquau)) : null,
        ligne('Engins', `${PARC.compteurs.engins} / ${PARC.limites.engins}`),
        ligne('Téléphones', `${PARC.compteurs.telephones} / ${PARC.limites.telephones}`),
        ligne('Sites', `${PARC.compteurs.sites} / ${PARC.limites.sites}`)),
      h('p', { class: 'aide', text: 'Pour changer de forfait ou renouveler, contactez GOOD ENGINEERS. Le forfait et les factures se gèrent dans le portail GOOD ENGINEERS.' })));
  }

  // ---------------------------------------------------------------- fiches du jour, défauts, historique
  function tableau(zone) {
    zone.replaceChildren(
      h('h1', { class: 'titre-page', id: 'titre-jour', text: 'Fiches du jour' }),
      h('div', { class: 'kpis', id: 'kpis' }),
      h('section', { class: 'bloc', id: 'bloc-ouverts' }, h('h2', { text: 'Défauts à traiter' }),
        h('p', { class: 'aide', text: 'Fiches avec au moins un point non conforme, pas encore marquées comme traitées. Les engins inaptes sont en tête.' }),
        h('div', { class: 'ouverts', id: 'ouverts' })),
      historique(),
      h('section', { class: 'bloc' }, h('h2', { text: 'Fiches papier (mode manuel)' }),
        h('p', { class: 'aide', text: 'Sans téléphone, sans réseau, ou en secours : imprimez les fiches vierges, à votre logo. Elles reprennent exactement les points de l’appli.' }),
        h('div', { class: 'actions-papier' }, [['lv', 'Véhicule léger (LV)'], ['engin', 'Engin lourd'], ['foreuse', 'Foreuse']].map(([t, lib]) =>
          h('a', { class: 'btn petit', target: '_blank', rel: 'noopener',
            href: `/imprimer?vierge=${t}${moi && moi.entreprise.marque ? `&m=${encodeURIComponent(moi.entreprise.marque)}` : ''}` }, `Fiche ${lib}`)))));
    rafraichir();
    clearInterval(minuterie);
    minuterie = setInterval(rafraichir, 60_000);
  }

  async function rafraichir() {
    if (!$('#kpis')) return;
    try {
      const r = await (await appel('/api/superviseur/resume')).json();
      $('#titre-jour').textContent = `Fiches du ${jourFr(r.jour)}`;
      const kpi = (cls, n, lib) => h('div', { class: `kpi ${cls}` }, h('b', { text: String(n) }), h('span', { text: lib }));
      $('#kpis').replaceChildren(kpi('', r.total, 'fiches reçues'), kpi('APTE', r.compte.APTE, 'aptes'),
        kpi('RESERVE', r.compte.RESERVE, 'sous réserve'), kpi('INAPTE', r.compte.INAPTE, 'inaptes (engin arrêté)'));
      const zone = $('#ouverts');
      zone.replaceChildren();
      if (!r.ouverts.length) zone.append(h('p', { class: 'vide', text: 'Aucun défaut en attente.' }));
      for (const f of r.ouverts) zone.append(carteOuverte(f));
      const m = $('#maj');
      m.hidden = false;
      m.className = 'puce en-ligne';
      m.textContent = `À jour ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } catch (e) {
      if (e.message === 'Session terminée') return;
      const m = $('#maj');
      m.hidden = false;
      m.className = 'puce hors-ligne';
      m.textContent = 'Serveur injoignable';
    }
  }

  function carteOuverte(f) {
    const titre = FICHES?.[f.type]?.title || f.type;
    const form = h('div', { class: 'form-traiter', hidden: true });
    const par = h('input', { type: 'text', placeholder: 'Traité par (nom)', maxlength: '80', 'aria-label': 'Traité par' });
    const note = h('input', { type: 'text', placeholder: 'Note : réparation faite, pièce commandée…', maxlength: '500', 'aria-label': 'Note' });
    const err = h('p', { class: 'aide' });
    form.append(par, note, err, h('div', { class: 'actions' },
      h('button', { class: 'btn petit noir', type: 'button', onclick: async () => {
        if (!par.value.trim()) { err.textContent = 'Indiquez qui a traité le défaut.'; return; }
        try {
          await appel(`/api/superviseur/fiches/${encodeURIComponent(f.id)}/traiter`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ par: par.value, note: note.value }),
          });
          rafraichir();
          chercher();
        } catch (e) { err.textContent = e.message; }
      } }, 'Enregistrer'),
      h('button', { class: 'btn petit', type: 'button', onclick: () => { form.hidden = true; } }, 'Annuler')));
    return h('article', { class: `ouvert ${f.statut}` },
      h('div', { class: 'ligne1' }, h('strong', { text: f.equipement }), h('span', { text: `· ${titre}` }),
        h('span', { class: `statut ${f.statut}`, text: LIBELLE[f.statut] })),
      h('div', { class: 'aide', text: `${jourFr(f.date)} · shift ${f.shift || '?'} · ${f.operateur} · rempli le ${dateFr(f.rempli_le)}` }),
      f.pec_le ? h('div', { class: 'pec', text: `🔧 Pris en charge par la maintenance le ${dateFr(f.pec_le)} (${f.pec_par})${f.pec_note ? ` : ${f.pec_note}` : ''}` }) : null,
      h('ul', {}, f.points_nc.map((p) => h('li', {}, p.critique ? '★ ' : '', h('strong', { text: p.titre }), p.defaut ? ` : ${p.defaut}` : ''))),
      h('div', { class: 'actions' },
        h('button', { class: 'btn petit', type: 'button', onclick: () => voir(f.id) }, 'Voir la fiche'),
        h('button', { class: 'btn petit', type: 'button', onclick: () => { form.hidden = false; par.focus(); } }, 'Marquer traité')),
      form);
  }

  // ---------------------------------------------------------------- historique
  function historique() {
    const du = h('input', { type: 'date', value: ilYa(7) });
    const au = h('input', { type: 'date', value: ilYa(0) });
    const type = h('select', {}, h('option', { value: '' }, 'Toutes'),
      Object.values(FICHES).map((f) => h('option', { value: f.id }, f.title)));
    const statut = h('select', {}, h('option', { value: '' }, 'Tous'),
      Object.entries(LIBELLE).map(([k, v]) => h('option', { value: k }, v)));
    const q = h('input', { type: 'search', placeholder: 'Engin ou opérateur' });
    const site = h('select', {}, h('option', { value: '' }, 'Tous'), PARC.sites.map((x) => h('option', { value: String(x.id) }, x.nom)));
    const params = () => new URLSearchParams({ du: du.value, au: au.value, type: type.value, statut: statut.value, site: site.value, q: q.value.trim() });
    const corps = h('tbody');
    const info = h('p', { class: 'aide' });
    chercher = async () => {
      try {
        const j = await (await appel(`/api/superviseur/fiches?${params()}`)).json();
        corps.replaceChildren();
        info.textContent = `${j.fiches.length} fiche(s)${j.fiches.length >= 1000 ? ' (1000 au plus : affinez les filtres)' : ''}`;
        for (const f of j.fiches) {
          corps.append(h('tr', { class: 'clic', tabindex: '0', onclick: () => voir(f.id), onkeydown: (e) => { if (e.key === 'Enter') voir(f.id); } },
            h('td', { text: jourFr(f.date) }), h('td', { text: f.shift || '' }), h('td', { text: nomSite(f.site_id) }), h('td', { text: FICHES[f.type]?.title || f.type }),
            h('td', { text: f.equipement }), h('td', { text: f.operateur }),
            h('td', {}, h('span', { class: `statut ${f.statut}`, text: LIBELLE[f.statut] })),
            h('td', { text: f.nb_nc ? `${f.nb_nc}${f.nb_critiques ? ` (dont ${f.nb_critiques} ★)` : ''}` : '—' }),
            h('td', { text: f.nb_nc ? (f.traite_le ? `Traité (${f.traite_par})` : 'À traiter') : '' })));
        }
      } catch (e) { info.textContent = e.message; }
    };
    const exporter = async () => {
      try {
        const blob = await (await appel(`/api/superviseur/export.csv?${params()}`)).blob();
        const a = h('a', { href: URL.createObjectURL(blob), download: `prestarts-${du.value}-au-${au.value}.csv` });
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      } catch (e) { info.textContent = e.message; }
    };
    for (const el of [du, au, type, statut, site]) el.addEventListener('change', () => chercher());
    q.addEventListener('input', () => { clearTimeout(q.t); q.t = setTimeout(() => chercher(), 300); });
    const bloc = h('section', { class: 'bloc', id: 'bloc-hist' }, h('h2', { text: 'Historique' }),
      h('div', { class: 'filtres' },
        h('label', {}, 'Du', du), h('label', {}, 'Au', au), PARC.sites.length > 1 ? h('label', {}, 'Site', site) : null,
        h('label', {}, 'Fiche', type), h('label', {}, 'Statut', statut),
        h('label', {}, 'Recherche', q), h('button', { class: 'btn petit', type: 'button', onclick: exporter }, 'Exporter (CSV, Excel)')),
      info, h('div', { class: 'scroll' }, h('table', { class: 'hist' },
        h('thead', {}, h('tr', {}, ['Date', 'Shift', 'Site', 'Fiche', 'Équipement', 'Opérateur', 'Statut', 'Non conformes', 'Suivi'].map((t) => h('th', { scope: 'col', text: t })))),
        corps)));
    setTimeout(() => chercher(), 0);
    return bloc;
  }
  let chercher = async () => {};

  // ---------------------------------------------------------------- détail d'une fiche
  async function voir(id) {
    const dlg = $('#detail');
    const corps = $('#detail-corps');
    corps.replaceChildren(h('p', { class: 'vide', text: 'Chargement…' }));
    ficheOuverte = id;
    if (!dlg.open) dlg.showModal();
    try {
      const f = await (await appel(`/api/superviseur/fiches/${encodeURIComponent(id)}`)).json();
      const fiche = FICHES[f.type];
      dlg.style.setProperty('--acc', fiche?.accent || '#1a1f26');
      $('#detail-titre').textContent = `${fiche?.title || f.type} · ${f.equipement}`;
      const infos = h('div', { class: 'grille-infos' });
      const ajouter = (lib, val) => infos.append(h('div', {}, h('span', { text: lib }), val || '—'));
      for (const c of fiche?.fields || []) ajouter(c.label, c.type === 'date' ? jourFr(f.donnees.champs[c.key]) : f.donnees.champs[c.key]);
      ajouter('Rempli le', dateFr(f.rempli_le));
      corps.replaceChildren(
        h('p', {}, h('span', { class: `statut ${f.statut}`, text: LIBELLE[f.statut] }),
          f.nb_nc ? ` ${f.nb_nc} point(s) non conforme(s)${f.nb_critiques ? `, dont ${f.nb_critiques} critique(s)` : ''}` : ' Aucun point non conforme'),
        infos);
      if (f.points_nc.length) {
        corps.append(h('h3', { text: 'Points non conformes' }),
          h('ul', {}, f.points_nc.map((p) => h('li', {}, p.critique ? '★ ' : '', h('strong', { text: p.titre }), p.defaut ? ` : ${p.defaut}` : '',
            (f.photos || {})[p.id] ? h('img', { class: 'photo-nc', src: f.photos[p.id], alt: `Photo : ${p.titre}`, title: 'Agrandir',
              onclick: (e) => e.currentTarget.classList.toggle('grande') }) : null))));
      }
      if (f.traite_le) corps.append(h('h3', { text: 'Suivi maintenance' }),
        h('p', { text: `Traité le ${dateFr(f.traite_le)} par ${f.traite_par}${f.traite_note ? ` : ${f.traite_note}` : ''}` }));
      for (const s of fiche?.sections || []) {
        corps.append(h('h3', { text: `${s.num}. ${s.title}` }),
          h('ul', { class: 'rep-liste' }, s.items.map((it) => {
            const r = f.donnees.reponses[it.id];
            const [txt, cls] = REP[r] || [r || '—', ''];
            return h('li', {}, h('span', { class: `r ${cls}`, text: txt }), h('span', {}, it.crit ? '★ ' : '', it.title));
          })));
      }
      corps.append(h('h3', { text: 'Commentaires' }), h('p', { text: f.donnees.commentaire || '—' }));
      if (f.signature) corps.append(h('h3', { text: 'Signature' }), h('img', { class: 'signature-img', src: f.signature, alt: `Signature de ${f.operateur}` }));
    } catch (e) {
      corps.replaceChildren(h('p', { class: 'message', text: e.message }));
    }
  }

  // ---------------------------------------------------------------- démarrage
  $('#fermer').addEventListener('click', () => $('#detail').close());
  $('#imprimer').addEventListener('click', () => {
    if (ficheOuverte) window.open(`/imprimer?fiche=${encodeURIComponent(ficheOuverte)}&auto=1`, '_blank', 'noopener');
  });
  $('#deconnexion').addEventListener('click', async () => {
    try { await fetch('/api/superviseur/deconnexion', { method: 'POST', credentials: 'same-origin' }); } catch { /* rien */ }
    moi = null;
    $('#qui').hidden = true;
    porteConnexion('Vous êtes déconnecté. Pour revenir, passez par le portail GOOD ENGINEERS.');
  });

  (async () => {
    try { FICHES = await (await fetch('/fiches.json', { cache: 'no-cache' })).json(); } catch {
      app.replaceChildren(h('p', { class: 'message', text: 'Serveur injoignable : vérifiez le réseau.' }));
      return;
    }
    try { moi = await (await appel('/api/superviseur/moi')).json(); } catch { return; }
    majEntete();
    // icône de l'appli des téléphones, tirée du logo de l'entreprise (fabriquée ici, une seule fois par logo)
    self.PrestartMarque.preparerIcones(moi.entreprise, '/api/superviseur/icones').then((ent) => { if (ent) moi.entreprise = ent; });
    if (moi.abonnement.etat === 'bloque') { pageBloquee(); return; }
    try { PARC = await (await appel('/api/superviseur/parc')).json(); } catch { return; }
    cadre();
    if (!PARC.sites.length && estAdmin()) ongletActif = 'sites';
    afficherOnglet();
  })();
})();
