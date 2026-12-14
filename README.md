# Prestart GOOD ENGINEERS

Application web des fiches d’inspection pré-démarrage, vendue par abonnement par GOOD ENGINEERS à des entreprises
clientes : véhicules légers (LV), engins lourds et foreuses. Elle reprend les fiches papier : mêmes rubriques,
mêmes points, un dessin par point, et ✓ conforme / ✗ non conforme / SO sans objet.

Chaque entreprise cliente a son espace séparé, à son nom et à son logo (« par GOOD ENGINEERS » en petit).
Son abonnement (nombre d’engins, de téléphones et de sites, date de fin) se gère dans le portail GOOD ENGINEERS.

## Ce que fait l’application

**Opérateurs (téléphone)** — adresse principale `/`
- **Activation, une seule fois** : l’opérateur scanne le QR code de l’affiche du site (ou tape le code à 6 chiffres
  du site, donné par son chef). Le téléphone prend alors le nom, le logo et la liste des engins de l’entreprise.
  Employé de l’entreprise ou **personne extérieure** (sous-traitant, visiteur : on lui demande son entreprise) :
  chaque téléphone activé compte dans le forfait. Un téléphone déjà activé qui scanne l’affiche d’un autre site de la
  même entreprise y passe sans prendre de place de plus ; venant d’une autre entreprise, il libère sa place là-bas.
- **Langues** : français, anglais, hindi, chinois simplifié (choix sur l’écran d’activation et dans le bandeau ; par défaut la langue du
  téléphone). Tout est traduit : écrans, fiches, mode images et voix (voix du téléphone dans la langue choisie).
  Les valeurs enregistrées restent en français : l’espace chef, l’impression et la plateforme lisent les fiches comme
  avant. Après une modification de l’appli ou des fiches : `node outils/verifier-langues.js`.
- Choisir la fiche (LV, engin lourd ou foreuse), puis l’engin dans la liste enregistrée par le chef
  (date, heure et shift sont préremplis ; le type d’engin vient de la liste).
- **Ou scanner l’étiquette QR collée sur l’engin** : la fiche de cet engin s’ouvre, l’engin déjà choisi (en mode
  images et voix, l’écran du choix de l’engin est sauté), même hors connexion. Le téléphone doit être activé :
  sinon l’appli demande d’abord le code du site, puis ouvre la fiche de l’engin (le scan est gardé 30 minutes).
  Engin d’un autre site, retiré du service ou d’une autre entreprise : l’appli le dit. L’étiquette n’active pas
  un téléphone : seul le code du site le fait.
- Pour chaque point : ✓, ✗ ou SO. Si ✗, décrire le défaut et/ou le prendre en photo (facultatif). Les points ★ sont critiques.
- Signer avec le doigt, puis valider. Le résultat s’affiche aussitôt :
  - **Apte** : tout est ✓ ou SO, démarrage autorisé ;
  - **Apte sous réserve** : au moins un ✗ sur un point non critique, démarrage avec l’accord du superviseur ;
  - **Inapte** : au moins un ✗ sur un point ★, engin interdit de démarrer (consigner, prévenir la maintenance).
- **Sans réseau** : après une première ouverture avec réseau, l’appli s’ouvre hors connexion. Les fiches restent
  sur le téléphone (« 1 à envoyer ») et partent toutes seules quand le réseau revient : sur Android, même si l’appli
  est fermée ; sur iPhone et iPad, à la prochaine ouverture de l’appli avec du réseau.
- Une fiche commencée est gardée comme brouillon si l’opérateur quitte l’écran.
- Installable comme une appli sur téléphone et tablette, **avec le logo de l’entreprise comme icône** : bouton
  « Installer » en haut de l’accueil (Android), ou dans Safari : Partager › « Sur l’écran d’accueil » (iPhone, iPad).
  Installez-la après l’activation du téléphone. Il faut que l’appli soit en HTTPS.

**Mode images et voix** (pour les opérateurs qui lisent peu) — bouton « Activer » en haut de l’accueil
- Le réglage reste sur le téléphone : on l’active une fois pour l’opérateur.
- Un écran par étape, avec un grand dessin et la consigne lue à voix haute (bouton haut-parleur pour réécouter).
- « C’est toi ? » : le nom de l’opérateur est écrit une seule fois sur le téléphone (le chef peut aider),
  ensuite il suffit d’appuyer sur « C’EST MOI ».
- L’engin se choisit en touchant son gros bouton (numéro et modèle) ; le compteur se tape sur un gros clavier
  à chiffres. Méthode de forage sur des dessins.
- Chaque point : gros boutons **BON** (vert), **PAS BON** (rouge), **PAS CONCERNÉ** (gris). Les points ★
  portent un panneau stop « Point important ».
- Après « PAS BON » : une photo du problème remplace le texte.
- Résultat en plein écran, en couleur et à voix haute : vert « Tu peux démarrer », orange « Appelle ton chef »,
  rouge « Ne démarre pas, appelle la maintenance ». Signature au doigt, puis ENVOYER.
- La voix est celle du téléphone, dans la langue de l’appli (français, anglais, hindi ou chinois). Pour le mooré,
  le dioula…, voir « Voix en mooré, dioula… » plus bas.

**Espace chef (ordinateur ou téléphone)** — adresse `/superviseur`, ouverte **depuis le portail GOOD ENGINEERS**
(connexion unique : pas de mot de passe propre au Prestart).
- **Fiches** : fiches du jour (aptes, sous réserve, inaptes), défauts à traiter (inaptes en tête, « Marquer traité »),
  historique avec filtres (dates, site, type de fiche, statut, engin ou opérateur), détail avec signature et photos,
  impression, export CSV qui s’ouvre dans Excel.
- **Engins**, **Téléphones**, **Sites** : l’administrateur du compte client enregistre ses engins et ses sites
  (chaque site a son code d’activation), désactive un téléphone perdu ou celui d’un visiteur parti, change un code
  qui a circulé — dans la limite de son forfait. Un chef non administrateur voit ces listes sans les modifier.
  Les téléphones des personnes extérieures sont marqués « Extérieur » avec leur entreprise.
- **Affiche QR du site** (onglet Sites, adresse `/affiche`) : A4 au logo de l’entreprise, grand QR code, code du site
  en clair et consignes en français, anglais, hindi et chinois, à coller au bureau ou à l’entrée du site. Après « Nouveau
  code », réimprimer l’affiche (l’ancienne ne marche plus).
- **Étiquettes QR des engins** (onglet Engins, adresse `/etiquettes`) : planches A4 de 8 étiquettes autocollantes de
  105 × 74 mm, au logo de l’entreprise, avec le numéro de l’engin en grand, son type, son QR code et la consigne en
  français, anglais, hindi et chinois. Tous les engins en service ou un seul ; plusieurs exemplaires par engin ;
  départ à n’importe quelle étiquette d’une planche entamée. À coller dans la cabine ; dehors, papier vinyle ou
  étiquette plastifiée. Le code d’un engin ne change jamais : l’étiquette reste bonne tant que l’engin est en service.
- **Abonnement** : état, date de fin, et utilisation du forfait (par exemple « 12 / 20 engins »).

**Impression (fiche papier)** — adresse `/imprimer`
- Chaque fiche reçue s’imprime dans la mise en page exacte de la fiche papier (A4, une page), cochée ✓ ✗ SO,
  avec le logo de l’entreprise, la signature de l’opérateur et une page 2 de détail des défauts (photos, suivi).
  Le superviseur signe à la main sur le papier.
- **Mode manuel (papier)** : les fiches vierges (LV, engin lourd, foreuse), au logo de l’entreprise, s’impriment
  depuis l’espace chef ou depuis le volet Santé & sécurité de la plateforme. Elles restent disponibles même avec
  le Prestart numérique, et pour les entreprises qui ne l’ont pas.

**Volet Santé & sécurité de la plateforme** (GEDRILLING, GEMining) : un onglet Prestart montre les fiches du jour,
les défauts à traiter et les fiches récentes, avec un bouton « Imprimer » sur chaque fiche.

**Fin d’abonnement** : 7 jours de grâce avec un avertissement sur les téléphones et dans l’espace chef, puis
blocage : plus de nouvelle fiche (les opérateurs reprennent les fiches papier), espace chef fermé. Rien n’est
effacé : les fiches gardées sur les téléphones partent dès le renouvellement.

## Abonnements : liaison avec le portail GOOD ENGINEERS

Le portail est la seule source des abonnements. Il appelle le Prestart avec l’en-tête `X-Service-Key`
(même valeur que `SERVICE_API_KEY` des deux côtés) :

| Appel | Rôle |
|---|---|
| `POST /api/service/enterprise` | crée ou met à jour l’entreprise : `{tenant, name, logo, active, fin, max_engins, max_telephones, max_sites}` |
| `POST /api/service/module-state` | active ou suspend : `{tenant, active}` (suspension : 7 jours de grâce puis blocage) |
| `GET /api/service/usage?tenant=` | engins, téléphones, sites utilisés, fiches du mois, limites, état de l’abonnement |
| `GET /api/service/metrics?tenant=&start=&end=` | nombre de fiches, aptes, réserves, inaptes, défauts ouverts |
| `GET /api/service/hse?forage=` ou `?mine=` ou `?tenant=` | volet Santé & sécurité : fiches du jour, défauts à traiter, fiches des 7 derniers jours (`jours=` jusqu’à 31) avec leur lien d’impression (valable 12 h), fiches vierges. 404 `code: absent` (avec les fiches vierges) si l’entreprise n’a pas le Prestart |
| `GET /api/service/affiches?tenant=` (ou `forage=`, `mine=`) | sites ouverts et lien signé (12 h) vers leurs affiches QR ; nombre d’engins en service (`engins`) et lien signé (12 h) vers leurs étiquettes QR (`lien_etiquettes`), pour la fiche client du portail |
| `GET /api/service/defauts?forage=` ou `?mine=` ou `?tenant=` | maintenance de la plateforme : tous les défauts à traiter (200 au plus, critiques d’abord) avec l’engin enregistré, le site, la prise en charge et le lien d’impression |
| `POST /api/service/fiches/<id>/pec` | la maintenance de la plateforme prend le défaut en charge : `{forage|mine|tenant, par, note}` (intervention planifiée, panne confirmée). Visible dans l’espace chef |
| `POST /api/service/fiches/<id>/traiter` | la maintenance a réparé : `{forage|mine|tenant, par, note}`. Le défaut sort des « défauts à traiter » |

Le portail envoie aussi, dans `POST /api/service/enterprise`, les identifiants de la même entreprise dans
GEDRILLING (`forage_id`) et GEMining (`mine_id`) : c’est ainsi que leur volet Santé & sécurité retrouve ses fiches.

Les chefs arrivent par `GET /sso?token=…` : jeton JWT HS256 signé avec `SSO_SHARED_SECRET`, émetteur `portail-ge`,
audience `prestart`, valable une minute et une seule fois (champs `sub`, `name`, `role`, `ent` = identifiant de
l’entreprise). Rôle `admin` : gestion du parc ; autre rôle : lecture et suivi des fiches. Session de 12 heures.

Le logo de l’entreprise (PNG, JPEG, WebP ou GIF en data URI, 300 Ko au plus) s’affiche en grand dans l’appli et
l’espace chef. L’icône de l’appli installée est fabriquée à partir de ce logo par le navigateur du chef (ou d’un
téléphone) à la première ouverture, puis servie à une adresse propre à l’entreprise (`/m/<clé>/…`).

## Déployer sur Coolify

1. Mettre ce dossier dans un dépôt Git (par exemple `prestart-waud` sur GitHub).
2. Dans Coolify : votre projet › **New Resource** › dépôt Git (public ou privé) › choisir le dépôt.
   Build pack : **Dockerfile**. Port : **3000**.
3. **Persistent Storage** : ajouter un volume monté sur **`/data`**. La base de données est `/data/prestart.db` ;
   sans ce volume, les fiches seraient perdues à chaque redéploiement.
4. **Variables d’environnement** :
   - `SERVICE_API_KEY` (obligatoire) : la même valeur que `SERVICE_API_KEY` du portail ;
   - `SSO_SHARED_SECRET` (obligatoire) : la même valeur que `SSO_SHARED_SECRET` du portail ;
   - `PORTAIL_URL` (facultatif) : adresse du portail, par défaut `https://geportail.faeststore.com` ;
   - `SSO_ISSUER` (facultatif, `portail-ge`) et `JOURS_GRACE` (facultatif, `7`) ;
   - `PRESTART_URL` (facultatif) : adresse publique du Prestart, pour les liens d’impression (par défaut
     `https://prestart.faeststore.com`).
5. **Domaine** : par exemple `prestart.votre-domaine.com`, avec HTTPS (Coolify s’en occupe).
   HTTPS est indispensable pour le fonctionnement hors connexion.
6. Déployer, puis vérifier que `https://prestart.votre-domaine.com/api/sante` répond `{"ok":true}`.

Côté portail : `PRESTART_BASE_URL` = l’adresse du Prestart, puis activer le module Prestart d’une entreprise
dans sa fiche client (forfait et date de fin).

### Sans le portail (dépannage, essais)

Dans Coolify › l’application › **Terminal** :

```bash
node outils/entreprise.js waud "WAUD" --engins 30 --telephones 15 --sites 2 --fin 2027-12-31 --logo logo.png
node outils/lien-chef.js waud "Sawadogo Paul" admin   # lien de connexion à l’espace chef, valable 10 minutes
```

`outils/entreprise.js` accepte aussi `--suspendre`, `--reactiver` et `--sans-fin`.

## Lancer sur un ordinateur

Il faut Node.js 22.13 ou plus récent. Aucune installation de paquet (pas de `npm install`) :

```bash
SERVICE_API_KEY=cle-locale SSO_SHARED_SECRET=secret-local npm start
node outils/entreprise.js essai "Entreprise d’essai" --engins 10 --telephones 5 --sites 1
SSO_SHARED_SECRET=secret-local PRESTART_URL=http://localhost:3000 node outils/lien-chef.js essai "Chef" admin
```

Ouvrir le lien affiché (espace chef : créer un site et des engins), puis http://localhost:3000 sur un téléphone
ou un autre navigateur et taper le code du site.

## Sauvegarde

Toutes les fiches sont dans `/data/prestart.db` (avec `prestart.db-wal` et `prestart.db-shm` s’ils existent).
Sauvegardez le volume `/data` régulièrement (sauvegarde de volume Coolify ou copie planifiée).

## Voix en mooré, dioula…

La voix du téléphone ne parle que les langues installées (le français ou l’anglais, pas le mooré). Pour une autre langue,
on enregistre les phrases une fois :

1. Ouvrir `textes-a-enregistrer.csv` (dans Excel) : une ligne par phrase, avec le nom du fichier à créer.
2. Enregistrer chaque phrase traduite en MP3 (un téléphone suffit), avec exactement ce nom de fichier.
3. Mettre les fichiers dans `public/audio/moore/` (un dossier par langue, nom en minuscules sans accent).
4. Déclarer la langue dans `public/audio/langues.json` : `{"moore": "mooré"}` (ou
   `{"moore": "mooré", "dioula": "dioula"}`), redéployer.

Un menu « Voix en mooré » apparaît alors à l’accueil du mode images et voix. Une phrase sans enregistrement
est lue par la voix du téléphone, dans la langue de l’appli. Les enregistrements restent sur le téléphone après leur première lecture avec réseau.
Si vous modifiez les fiches, refaites la liste : `node outils/textes-voix.js > textes-a-enregistrer.csv`.

## Modifier les fiches

Tout est dans `shared/fiches.json` : rubriques, points, points critiques (`"crit": true`), champs d’en-tête.
Chaque point utilise un dessin de `public/icones.js` (clé `"icon"`). Après une modification :

1. redéployer ;
2. changer `VERSION` dans `public/sw.js` (par exemple `prestart-ge-v7`) pour que les téléphones prennent
   la nouvelle version tout de suite.

Ne changez pas l’`id` d’un point déjà utilisé : les anciennes fiches y font référence.

## Technique

- Serveur Node.js sans dépendance (`node:http` et la base SQLite intégrée `node:sqlite`) : `server.js`.
- Appli opérateur : `public/index.html`, `public/app.js`, `public/simple.js` (mode images et voix),
  `public/marque.js` (logo du client, icône de l’appli), `public/sw.js` (cache hors connexion), fiches en attente
  dans le navigateur (IndexedDB).
- Espace chef : `public/superviseur.html`, `public/sup.js`.
- Impression : `public/imprimer.html`, `public/imprimer.js`, `public/imprimer.css` ; gabarits des fiches papier
  `public/gabarits.js`, générés depuis les fiches imprimées (mêmes points, mêmes dessins).
- Chaque donnée porte l’entreprise : un chef, un téléphone ou un appel ne voit que son entreprise.
- Téléphones : `POST /api/appareil/activer` (code du site) donne un jeton secret, gardé sur le téléphone et envoyé
  dans l’en-tête `X-Appareil` ; le serveur n’en garde que l’empreinte. `GET /api/appareil/config` : logo, site,
  engins, abonnement. `POST /api/prestarts` : envoi d’une fiche ; renvoyer la même fiche ne crée pas de doublon.
- Étiquettes des engins : chaque engin a un code fixe de 8 caractères (`engins.qr`) ; son QR ouvre `/?e=<code>`.
  La liste des engins du téléphone porte ces codes, d’où l’ouverture hors connexion. `GET /api/appareil/engin?e=`
  explique un engin absent de la liste (autre site, retiré) ; il ne renseigne que sur l’entreprise du téléphone.
- Le serveur recalcule lui-même le statut (Apte / Sous réserve / Inapte), refuse une fiche incomplète ou pour
  un engin que l’entreprise n’a pas enregistré.
- Photos : réduites sur le téléphone (1024 px, JPEG), seulement pour les points ✗, au plus 12 par fiche.
- Sécurité : clés comparées en temps constant, 10 codes d’activation faux en 10 minutes bloquent l’adresse
  10 minutes, jetons du portail à usage unique, cookie de session `HttpOnly`, requêtes SQL préparées,
  en-têtes de sécurité (CSP, nosniff).
- Tests de bout en bout (Playwright) : activation, limites du forfait, séparation des entreprises, grâce et blocage,
  hors connexion, photos, mode images et voix, installation.
