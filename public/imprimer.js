'use strict';
/* Impression d'une fiche dans la mise en page de la fiche papier (A4, une page) :
   - ?fiche=<id>  : fiche reçue, depuis l'espace chef (session du chef) ;
   - ?t=<lien>    : fiche reçue, depuis le volet Santé & sécurité de la plateforme (lien signé, 12 heures) ;
   - ?vierge=lv|engin|foreuse[&m=<clé>] : fiche vierge à imprimer pour le mode manuel (papier), au logo de l'entreprise.
   Ajouter &auto=1 pour ouvrir directement la fenêtre d'impression. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const q = new URLSearchParams(location.search);
  const pages = $('#pages');
  const info = $('#info');
  const bouton = $('#imprimer');
  const echapper = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const jourFr = (iso) => (/^\d{4}-\d{2}-\d{2}/.test(iso || '') ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : (iso || ''));
  const dateHeureFr = (iso) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  const STATUTS = { APTE: 'Apte', RESERVE: 'Apte sous réserve', INAPTE: 'Inapte — ne pas démarrer' };
  const IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+=*$/;

  async function json(url) {
    const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erreur || `Erreur ${r.status}`);
    return j;
  }

  function page(html) {
    const p = document.createElement('section');
    p.className = 'page';
    p.innerHTML = html;
    pages.append(p);
    return p;
  }

  const marquer = (el, quoi) => { if (el) el.innerHTML = self.MARQUES_CASES[quoi] || ''; };

  // Logo de l'entreprise en grand, GOOD ENGINEERS en petit.
  function marque(p, entreprise) {
    if (!entreprise) return;
    const zone = p.querySelector('[data-zone="logo"]');
    if (zone && entreprise.logo && IMAGE.test(entreprise.logo)) {
      zone.style.width = 'auto';
      zone.style.minWidth = '110px';
      zone.style.maxWidth = '170px';
      zone.innerHTML = `<div class="logo-client-fiche"><img class="logo" alt="${echapper(entreprise.nom)}" src="${entreprise.logo}">`
        + '<small>par <img src="/logo-ge.png" alt=""> GOOD ENGINEERS</small></div>';
    }
    const pied = p.querySelector('[data-zone="pied"]');
    if (pied) pied.textContent = `${entreprise.nom} · Prestart par GOOD ENGINEERS · Fiche à remettre au superviseur en fin de poste`;
  }

  function remplir(p, type, f) {
    const d = f.donnees || {};
    const champs = d.champs || {};
    const reponses = d.reponses || {};
    const site = p.querySelector('[data-zone="site"]');
    if (site) site.textContent = f.site_nom || '';
    for (const el of p.querySelectorAll('[data-champ]')) {
      const cle = el.dataset.champ;
      let v = champs[cle] ?? '';
      if (cle === 'date') v = jourFr(v);
      if (type === 'engin' && cle === 'equipement' && champs.type_engin) v = `${v} · ${champs.type_engin}`;
      el.textContent = v;
      el.title = v;
    }
    for (const el of p.querySelectorAll('[data-choix]')) {
      for (const c of el.querySelectorAll('[data-case]')) if (c.dataset.case === champs[el.dataset.choix]) marquer(c, 'ok');
    }
    for (const [id, val] of Object.entries(reponses)) {
      const carte = p.querySelector(`[data-item="${CSS.escape(id)}"]`);
      if (!carte) continue;
      const c = [...carte.querySelectorAll('[data-case]')].find((x) => x.dataset.case === val);
      marquer(c, val === 'nc' ? 'nc' : val === 'so' ? 'na' : 'ok');
      if (val === 'nc') carte.classList.add('nc-marque');
    }
    // défauts constatés : en clair dans le cadre « commentaires » (le détail complet est en page 2)
    const lignes = (f.points_nc || []).map((x) => `${x.critique ? '★ ' : ''}${x.titre}${x.defaut ? ` : ${x.defaut}` : ''}`);
    if (d.commentaire) lignes.push(`Commentaire : ${d.commentaire}`);
    const zone = p.querySelector('[data-zone="commentaires"]');
    if (zone) {
      let n = lignes.length;
      zone.textContent = lignes.join(' · ');
      while (n > 1 && zone.scrollHeight > zone.clientHeight + 1) {
        n -= 1;
        zone.textContent = `${lignes.slice(0, n).join(' · ')} … (suite en page 2)`;
      }
    }
    const inapte = f.statut === 'INAPTE';
    marquer(p.querySelector(`[data-case="${inapte ? 'apte-non' : 'apte-oui'}"]`), inapte ? 'nc' : 'ok');
    const nom = p.querySelector('[data-nom="0"]');
    if (nom) nom.textContent = f.operateur || '';
    const sig = p.querySelector('[data-signature="0"]');
    if (sig && f.signature && IMAGE.test(f.signature)) {
      sig.innerHTML = `<img alt="Signature de l’opérateur" src="${f.signature}" style="position:absolute;left:0;bottom:1px;height:34px;max-width:100%;object-fit:contain">`;
    }
    const bandeau = document.createElement('div');
    bandeau.className = 'bandeau-numerique';
    bandeau.innerHTML = `<span>Fiche numérique Prestart · remplie le <strong>${echapper(dateHeureFr(f.rempli_le))}</strong>`
      + (f.traite_le ? ` · défaut traité le ${echapper(dateHeureFr(f.traite_le))} par ${echapper(f.traite_par)}` : '')
      + `</span><span class="statut ${echapper(f.statut)}">${echapper(STATUTS[f.statut] || f.statut)}</span>`;
    p.querySelector('.feuille').append(bandeau);
  }

  function detail(def, f, entreprise) {
    const photos = f.photos || {};
    const lignes = (f.points_nc || []).map((x) => `<tr><td class="${x.critique ? 'critique' : ''}">${x.critique ? '★ ' : ''}${echapper(x.titre)}</td>`
      + `<td>${echapper(x.defaut || '—')}</td><td>${photos[x.id] && IMAGE.test(photos[x.id]) ? `<img alt="Photo du défaut" src="${photos[x.id]}">` : '—'}</td></tr>`).join('');
    const commentaire = f.donnees && f.donnees.commentaire;
    const suivi = f.traite_le
      ? `traité le ${echapper(dateHeureFr(f.traite_le))} par ${echapper(f.traite_par)}${f.traite_note ? ` — ${echapper(f.traite_note)}` : ''}`
      : 'à traiter — nom, date et signature : ____________________________________________';
    return `<div class="detail"><div class="entete"><div><h2>Défauts constatés — ${echapper(def.title)} ${echapper(f.equipement)}</h2>`
      + `<p>${jourFr(f.date)}${f.shift ? ` · ${echapper(f.shift)}` : ''} · ${echapper(f.operateur)}${f.site_nom ? ` · ${echapper(f.site_nom)}` : ''}</p></div>`
      + `<span class="statut ${echapper(f.statut)}">${echapper(STATUTS[f.statut] || f.statut)}</span></div>`
      + (lignes ? `<table><thead><tr><th>Point</th><th>Défaut constaté</th><th>Photo</th></tr></thead><tbody>${lignes}</tbody></table>` : '')
      + (commentaire ? `<div class="suivi"><strong>Commentaire de l’opérateur :</strong> ${echapper(commentaire)}</div>` : '')
      + `<div class="suivi"><strong>Suivi :</strong> ${suivi}</div>`
      + `<div class="pied"><span>${echapper(entreprise ? `${entreprise.nom} · Prestart par GOOD ENGINEERS` : 'Prestart · GOOD ENGINEERS')}</span><span>page 2 / 2</span></div></div>`;
  }

  async function imagesChargees() {
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((ok) => { i.onload = ok; i.onerror = ok; }))));
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  }

  (async () => {
    try {
      const defs = await json('/fiches.json');
      let type;
      let fiche = null;
      let entreprise = null;
      if (q.get('t')) {
        const r = await json(`/api/impression?t=${encodeURIComponent(q.get('t'))}`);
        ({ fiche, entreprise } = r);
        type = fiche.type;
      } else if (q.get('fiche')) {
        fiche = await json(`/api/superviseur/fiches/${encodeURIComponent(q.get('fiche'))}`);
        entreprise = (await json('/api/superviseur/moi')).entreprise;
        type = fiche.type;
      } else {
        type = q.get('vierge');
        if (/^[A-Za-z0-9_-]{12}$/.test(q.get('m') || '')) entreprise = await json(`/api/marque/${q.get('m')}`).catch(() => null);
      }
      if (!self.GABARITS || !self.GABARITS[type] || !defs[type]) throw new Error('Fiche inconnue');
      const p1 = page(self.GABARITS[type]);
      marque(p1, entreprise);
      if (fiche) {
        remplir(p1, type, fiche);
        if ((fiche.points_nc || []).length || (fiche.donnees && fiche.donnees.commentaire)) {
          page(detail(defs[type], fiche, entreprise));
          const num = p1.querySelector('[data-zone="page"]');
          if (num) num.textContent = 'page 1 / 2';
        }
        document.title = `Prestart ${fiche.equipement} ${jourFr(fiche.date)} — ${defs[type].title}`;
        info.textContent = `${defs[type].title} ${fiche.equipement} · ${jourFr(fiche.date)} · ${STATUTS[fiche.statut] || ''} — A4`;
      } else {
        document.title = `Fiche pré-démarrage ${defs[type].title} — à imprimer`;
        info.textContent = `Fiche papier ${defs[type].title} (mode manuel) — A4, à imprimer en autant d’exemplaires que nécessaire`;
      }
      await imagesChargees();
      bouton.disabled = false;
      bouton.addEventListener('click', () => window.print());
      if (q.get('auto') === '1') window.print();
    } catch (e) {
      info.textContent = 'Impression impossible';
      pages.innerHTML = `<div class="erreur"><strong>${echapper(e.message)}</strong>`
        + '<p>Si le lien vient de la plateforme, rouvrez la fiche depuis le volet Santé &amp; sécurité.</p></div>';
    }
  })();
})();
