# Prestart WAUD

Application web des fiches d’inspection pré-démarrage de West African United Drilling (site de Bomboré) :
véhicules légers (LV), engins lourds et foreuses. Elle reprend les fiches papier : mêmes rubriques, mêmes points,
un dessin par point, et ✓ conforme / ✗ non conforme / SO sans objet.

## Ce que fait l’application

**Opérateurs (téléphone)** — adresse principale `/`
- Choisir la fiche (LV, engin lourd ou foreuse), remplir les informations (date, heure et shift sont préremplis).
- Pour chaque point : ✓, ✗ ou SO. Si ✗, décrire le défaut et/ou le prendre en photo (facultatif). Les points ★ sont critiques.
- Signer avec le doigt, puis valider. Le résultat s’affiche aussitôt :
  - **Apte** : tout est ✓ ou SO, démarrage autorisé ;
  - **Apte sous réserve** : au moins un ✗ sur un point non critique, démarrage avec l’accord du superviseur ;
  - **Inapte** : au moins un ✗ sur un point ★, engin interdit de démarrer (consigner, prévenir la maintenance).
- **Sans réseau** : après une première ouverture avec réseau, l’appli s’ouvre hors connexion. Les fiches restent
  sur le téléphone (« 1 à envoyer ») et partent toutes seules quand le réseau revient : sur Android, même si l’appli
  est fermée ; sur iPhone et iPad, à la prochaine ouverture de l’appli avec du réseau.
- Une fiche commencée est gardée comme brouillon si l’opérateur quitte l’écran.
- Installable comme une appli sur téléphone et tablette : bouton « Installer » en haut de l’accueil (Android),
  ou dans Safari : Partager › « Sur l’écran d’accueil » (iPhone, iPad). Il faut que l’appli soit en HTTPS.

**Mode images et voix** (pour les opérateurs qui lisent peu) — bouton « Activer » en haut de l’accueil
- Le réglage reste sur le téléphone : on l’active une fois pour l’opérateur.
- Un écran par étape, avec un grand dessin et la consigne lue à voix haute (bouton haut-parleur pour réécouter).
- « C’est toi ? » : le nom de l’opérateur est écrit une seule fois sur le téléphone (le chef peut aider),
  ensuite il suffit d’appuyer sur « C’EST MOI ».
- Numéro de l’engin et compteur sur un gros clavier à chiffres ; les numéros déjà tapés sur ce téléphone
  sont proposés en boutons. Type d’engin et méthode de forage se choisissent sur des dessins.
- Chaque point : gros boutons **BON** (vert), **PAS BON** (rouge), **PAS CONCERNÉ** (gris). Les points ★
  portent un panneau stop « Point important ».
- Après « PAS BON » : une photo du problème remplace le texte.
- Résultat en plein écran, en couleur et à voix haute : vert « Tu peux démarrer », orange « Appelle ton chef »,
  rouge « Ne démarre pas, appelle la maintenance ». Signature au doigt, puis ENVOYER.
- La voix est celle du téléphone, en français. Pour une autre langue, voir « Voix en mooré, dioula… » plus bas.

**Superviseur (ordinateur ou téléphone)** — adresse `/superviseur`
- Fiches du jour : nombre reçu, aptes, sous réserve, inaptes.
- Défauts à traiter : fiches avec au moins un ✗, les engins inaptes en tête ; bouton « Marquer traité »
  (qui a traité, note).
- Historique avec filtres (dates, type de fiche, statut, engin ou opérateur), détail complet d’une fiche
  avec la signature et les photos des défauts (clic pour agrandir), impression, export CSV qui s’ouvre dans Excel.

## Déployer sur Coolify

1. Mettre ce dossier dans un dépôt Git (par exemple `prestart-waud` sur GitHub).
2. Dans Coolify : votre projet › **New Resource** › dépôt Git (public ou privé) › choisir le dépôt.
   Build pack : **Dockerfile**. Port : **3000**.
3. **Persistent Storage** : ajouter un volume monté sur **`/data`**. La base de données est `/data/prestart.db` ;
   sans ce volume, les fiches seraient perdues à chaque redéploiement.
4. **Variables d’environnement** :
   - `SUPERVISEUR_CODE` (obligatoire) : le code de l’espace superviseur ;
   - `CODE_SITE` (conseillé) : un code demandé une seule fois sur chaque téléphone avant d’envoyer des fiches.
     Sans lui, toute personne qui a le lien peut envoyer une fiche.
5. **Domaine** : par exemple `prestart.votre-domaine.com`, avec HTTPS (Coolify s’en occupe).
   HTTPS est indispensable pour le fonctionnement hors connexion.
6. Déployer, puis vérifier que `https://prestart.votre-domaine.com/api/sante` répond `{"ok":true}`.

Donnez ensuite le lien aux opérateurs (et le code du site), et le lien `/superviseur` (avec son code) aux superviseurs.

## Lancer sur un ordinateur

Il faut Node.js 22.13 ou plus récent. Aucune installation de paquet (pas de `npm install`) :

```bash
SUPERVISEUR_CODE=1234 CODE_SITE=5678 npm start
```

Puis ouvrir http://localhost:3000 et http://localhost:3000/superviseur.

## Sauvegarde

Toutes les fiches sont dans `/data/prestart.db` (avec `prestart.db-wal` et `prestart.db-shm` s’ils existent).
Sauvegardez le volume `/data` régulièrement (sauvegarde de volume Coolify ou copie planifiée).

## Voix en mooré, dioula…

La voix du téléphone ne parle que les langues installées (le français, pas le mooré). Pour une autre langue,
on enregistre les phrases une fois :

1. Ouvrir `textes-a-enregistrer.csv` (dans Excel) : une ligne par phrase, avec le nom du fichier à créer.
2. Enregistrer chaque phrase traduite en MP3 (un téléphone suffit), avec exactement ce nom de fichier.
3. Mettre les fichiers dans `public/audio/moore/` (un dossier par langue, nom en minuscules sans accent).
4. Déclarer la langue dans `public/audio/langues.json` : `{"moore": "mooré"}` (ou
   `{"moore": "mooré", "dioula": "dioula"}`), redéployer.

Un menu « Voix en mooré » apparaît alors à l’accueil du mode images et voix. Une phrase sans enregistrement
est lue en français. Les enregistrements restent sur le téléphone après leur première lecture avec réseau.
Si vous modifiez les fiches, refaites la liste : `node outils/textes-voix.js > textes-a-enregistrer.csv`.

## Modifier les fiches

Tout est dans `shared/fiches.json` : rubriques, points, points critiques (`"crit": true`), champs d’en-tête.
Chaque point utilise un dessin de `public/icones.js` (clé `"icon"`). Après une modification :

1. redéployer ;
2. changer `VERSION` dans `public/sw.js` (par exemple `prestart-waud-v4`) pour que les téléphones prennent
   la nouvelle version tout de suite.

Ne changez pas l’`id` d’un point déjà utilisé : les anciennes fiches y font référence.

## Technique

- Serveur Node.js sans dépendance (`node:http` et la base SQLite intégrée `node:sqlite`) : `server.js`.
- Appli opérateur : `public/index.html`, `public/app.js`, `public/simple.js` (mode images et voix),
  `public/sw.js` (cache hors connexion), stockage des fiches en attente dans le navigateur (IndexedDB).
- Espace superviseur : `public/superviseur.html`, `public/sup.js`.
- API :
  - `POST /api/prestarts` : envoi d’une fiche (en-tête `X-Site` si `CODE_SITE` est défini). Renvoyer la même fiche
    ne crée pas de doublon.
  - `GET /api/superviseur/resume`, `GET /api/superviseur/fiches`, `GET /api/superviseur/fiches/:id`,
    `POST /api/superviseur/fiches/:id/traiter`, `GET /api/superviseur/export.csv` : en-tête `X-Code`.
- Le serveur recalcule lui-même le statut (Apte / Sous réserve / Inapte) et refuse une fiche incomplète.
- Photos : réduites sur le téléphone (1024 px, JPEG), seulement pour les points ✗, au plus 12 par fiche ;
  gardées dans la colonne `photos` de la base (ajoutée automatiquement aux bases existantes).
- Sécurité : codes comparés en temps constant, 10 codes faux en 10 minutes bloquent l’adresse 10 minutes,
  requêtes SQL préparées, en-têtes de sécurité (CSP, nosniff).
- Le code superviseur est partagé : il n’y a pas de comptes individuels.
