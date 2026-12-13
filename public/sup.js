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

  let code = '';
  try { code = sessionStorage.getItem('code-sup') || localStorage.getItem('code-sup') || ''; } catch { /* rien */ }
  let FICHES = null;
  let minuterie = null;

  async function appel(url, options = {}) {
    const r = await fetch(url, { ...options, headers: { ...(options.headers || {}), 'X-Code': code } });
    if (r.status === 401) { oublier(); throw new Error('Code incorrect'); }
    if (!r.ok) {
      const j = await r.json().catch(() => ({}));
      throw new Error(j.erreur || `Erreur ${r.status}`);
    }
    return r;
  }

  function oublier() {
    code = '';
    try { sessionStorage.removeItem('code-sup'); localStorage.removeItem('code-sup'); } catch { /* rien */ }
  }

  // ---------------------------------------------------------------- connexion
  function connexion(msgInitial) {
    clearInterval(minuterie);
    $('#deconnexion').hidden = true;
    app.replaceChildren();
    const champ = h('input', { type: 'password', autocomplete: 'current-password', 'aria-label': 'Code superviseur' });
    const garder = h('input', { type: 'checkbox', id: 'garder' });
    const msg = h('p', { class: 'aide', text: msgInitial || 'Entrez le code superviseur défini sur le serveur.' });
    const valider = async () => {
      const essai = champ.value.trim();
      if (!essai) return;
      try {
        const r = await fetch('/api/superviseur/connexion', { method: 'POST', headers: { 'X-Code': essai } });
        if (!r.ok) {
          const j = await r.json().catch(() => ({}));
          msg.textContent = j.erreur || 'Code incorrect.';
          return;
        }
        code = essai;
        try { (garder.checked ? localStorage : sessionStorage).setItem('code-sup', code); } catch { /* rien */ }
        tableau();
      } catch { msg.textContent = 'Serveur injoignable : vérifiez le réseau.'; }
    };
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') valider(); });
    app.append(h('div', { class: 'porte' }, h('h1', { text: 'Espace superviseur' }), msg, champ,
      h('p', {}, h('label', {}, garder, ' Rester connecté sur cet ordinateur')),
      h('button', { class: 'btn noir', type: 'button', onclick: valider }, 'Se connecter')));
    champ.focus();
  }

  // ---------------------------------------------------------------- tableau de bord
  function tableau() {
    $('#deconnexion').hidden = false;
    app.replaceChildren(
      h('h1', { class: 'titre-page', id: 'titre-jour', text: 'Fiches du jour' }),
      h('div', { class: 'kpis', id: 'kpis' }),
      h('section', { class: 'bloc', id: 'bloc-ouverts' }, h('h2', { text: 'Défauts à traiter' }),
        h('p', { class: 'aide', text: 'Fiches avec au moins un point non conforme, pas encore marquées comme traitées. Les engins inaptes sont en tête.' }),
        h('div', { class: 'ouverts', id: 'ouverts' })),
      historique());
    rafraichir();
    clearInterval(minuterie);
    minuterie = setInterval(rafraichir, 60_000);
  }

  async function rafraichir() {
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
      m.className = 'puce en-ligne';
      m.textContent = `À jour ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
    } catch (e) {
      if (!code) { connexion('Session expirée : entrez de nouveau le code.'); return; }
      const m = $('#maj');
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
    const params = () => new URLSearchParams({ du: du.value, au: au.value, type: type.value, statut: statut.value, q: q.value.trim() });
    const corps = h('tbody');
    const info = h('p', { class: 'aide' });
    chercher = async () => {
      try {
        const j = await (await appel(`/api/superviseur/fiches?${params()}`)).json();
        corps.replaceChildren();
        info.textContent = `${j.fiches.length} fiche(s)${j.fiches.length >= 1000 ? ' (1000 au plus : affinez les filtres)' : ''}`;
        for (const f of j.fiches) {
          corps.append(h('tr', { class: 'clic', tabindex: '0', onclick: () => voir(f.id), onkeydown: (e) => { if (e.key === 'Enter') voir(f.id); } },
            h('td', { text: jourFr(f.date) }), h('td', { text: f.shift || '' }), h('td', { text: FICHES[f.type]?.title || f.type }),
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
    for (const el of [du, au, type, statut]) el.addEventListener('change', () => chercher());
    q.addEventListener('input', () => { clearTimeout(q.t); q.t = setTimeout(() => chercher(), 300); });
    const bloc = h('section', { class: 'bloc', id: 'bloc-hist' }, h('h2', { text: 'Historique' }),
      h('div', { class: 'filtres' },
        h('label', {}, 'Du', du), h('label', {}, 'Au', au), h('label', {}, 'Fiche', type), h('label', {}, 'Statut', statut),
        h('label', {}, 'Recherche', q), h('button', { class: 'btn petit', type: 'button', onclick: exporter }, 'Exporter (CSV, Excel)')),
      info, h('div', { class: 'scroll' }, h('table', { class: 'hist' },
        h('thead', {}, h('tr', {}, ['Date', 'Shift', 'Fiche', 'Équipement', 'Opérateur', 'Statut', 'Non conformes', 'Suivi'].map((t) => h('th', { scope: 'col', text: t })))),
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
  $('#imprimer').addEventListener('click', () => window.print());
  $('#deconnexion').addEventListener('click', () => { oublier(); connexion(); });

  (async () => {
    try { FICHES = await (await fetch('/fiches.json', { cache: 'no-cache' })).json(); } catch {
      app.replaceChildren(h('p', { class: 'message', text: 'Serveur injoignable : vérifiez le réseau.' }));
      return;
    }
    if (!code) { connexion(); return; }
    try { await appel('/api/superviseur/connexion', { method: 'POST' }); tableau(); } catch { connexion(); }
  })();
})();
