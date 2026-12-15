# Supervision Cyber : front-end du tableau de bord

Interface web du projet de fin d'études **« Conception et développement d'une solution de supervision et de détection des incidents de cybersécurité »** (B3 Cyber&Réseau).

Ce dépôt contient **uniquement le front-end** (section 2.1 du cahier des charges). Tant que le back-end n'existe pas, l'application tourne en **mode démo** avec des données simulées réalistes (force brute, scan réseau, accès non autorisé…). Pour brancher le vrai back-end, il suffit de **renseigner une URL** (voir plus bas).

---

## 1. Installation et lancement

Prérequis : **Node.js 20 ou plus récent** (https://nodejs.org).

```bash
npm install        # installe les dépendances (une seule fois)
npm run dev        # lance le serveur de développement → http://localhost:5173
```

Autres commandes :

```bash
npm run build      # produit la version finale dans le dossier dist/
npm run preview    # sert le dossier dist/ pour le tester
```

### Se connecter en mode démo

- Identifiant : n'importe lequel (ex. `s.dziengue`).
- Mot de passe : n'importe lequel **de 4 caractères ou plus**. En dessous, la connexion est refusée avec un message générique.
- Après **5 échecs** sur le même identifiant, le compte est verrouillé 5 minutes (simulation de la règle 3.1.4).
- Choisir le **rôle simulé** (Administrateur, Analyste, Utilisateur autorisé) pour voir les menus changer.
- Une nouvelle alerte est simulée environ toutes les 40 secondes : une notification apparaît en haut à droite quand sa gravité est élevée ou critique.

---

## 2. Brancher le vrai back-end

1. Copier `.env.example` en `.env`.
2. Renseigner l'adresse de l'API :
   ```
   VITE_API_URL=https://supervision.local:8443
   ```
3. Relancer `npm run dev` (ou `npm run build`).

Quand `VITE_API_URL` est rempli, le mode démo se désactive tout seul : le sélecteur de rôle disparaît de l'écran de connexion et toutes les requêtes partent vers le back-end. Le dossier `src/api/mock/` peut alors être supprimé.

> **Sécurité.** Le front-end ne fait **aucune vérification de sécurité critique**. Masquer un menu selon le rôle n'est qu'un confort d'affichage. Le back-end doit authentifier l'utilisateur auprès de l'annuaire (LDAP/Active Directory), vérifier le rôle **à chaque requête**, journaliser les connexions et gérer le verrouillage et l'expiration de session.

---

## 3. Écrans et rôles

| Écran | Chemin | Administrateur | Analyste | Utilisateur autorisé |
|---|---|:-:|:-:|:-:|
| Connexion | `/login` | ✓ | ✓ | ✓ |
| Tableau de bord | `/` | ✓ | ✓ | ✓ (lecture seule, sans accès au détail) |
| Disponibilité des équipements | `/equipements` | ✓ | ✓ | |
| Journal des incidents | `/incidents` | ✓ | ✓ | |
| Détail d'un incident | `/incidents/:id` | ✓ | ✓ | |
| Analyse des journaux (logs) | `/journaux` | ✓ | ✓ | |
| Administration (seuils, destinataires, accès utilisateurs, journal d'audit) | `/administration` | ✓ | | |

Ces règles sont définies à un seul endroit : `src/utils/roles.js`.

**Tableau de bord :** 4 cartes KPI (incidents actifs par gravité, équipements en ligne / hors ligne, délai moyen de détection, statut de la collecte IDS Suricata et SIEM Wazuh), graphique d'évolution sur 24 h ou 7 jours, tableau des derniers incidents (type identifié par l'IA, IP source, cible, score, lien vers le détail).

**Analyse des journaux :** vue de tous les logs centralisés par le SIEM, par source (sonde IDS, agents Windows et Linux, pare-feu, équipements réseau, annuaire AD). On y trouve le volume dans le temps (lignes normales et suspectes), la répartition par source, les adresses IP les plus actives, les événements les plus fréquents, et la liste filtrable des lignes. Un clic sur une ligne affiche le log brut et l'analyse : règle de détection déclenchée, type d'attaque et lien vers l'incident.

**Accès au détail d'un incident :** 1 clic depuis « Derniers incidents » du tableau de bord, 2 clics via le menu « Journal des incidents », ou 1 clic depuis une notification.

**Code couleur des gravités** (`src/utils/gravite.js`, seuils CVSS v3 de la section 3.5) :

| Niveau | Score | Couleur | Icône |
|---|---|---|---|
| Faible | 0,1 à 3,9 | vert `#0aac23` | ● |
| Moyenne | 4,0 à 6,9 | jaune `#fbb315` | ▲ |
| Élevée | 7,0 à 8,9 | orange `#f18a59` | ◆ |
| Critique | 9,0 à 10 | rouge `#dc3c3d` | ✖ |

La couleur est toujours accompagnée d'un texte et d'une icône, pour rester lisible par les daltoniens.

**Autres exigences prises en compte :** rafraîchissement automatique (alertes toutes les 15 s, pages toutes les 30 s, équipements toutes les 60 s) ; déconnexion après 15 minutes d'inactivité ; affichage adapté à la tablette ; message d'avertissement si le SIEM ne répond plus (avec la date de la dernière mise à jour réussie) ; confiance de l'IA faible signalée ; repli sur la règle de détection si l'IA est indisponible.

---

## 4. Structure du projet

```
├── index.html               Page HTML de départ
├── vite.config.js           Configuration de Vite
├── .env.example             Modèle de configuration (URL du back-end)
└── src/
    ├── main.jsx             Point d'entrée React (routeur + contexte d'authentification)
    ├── App.jsx              Liste des routes et protection par rôle
    ├── styles.css           Tous les styles de l'application
    ├── api/
    │   ├── config.js        ★ URL du back-end, fréquences de rafraîchissement
    │   ├── client.js        Envoi des requêtes REST/JSON (fetch + jeton)
    │   ├── services.js      Une fonction par route de l'API
    │   └── mock/            Faux serveur du mode démo (à supprimer plus tard)
    │       ├── donnees.js   Équipements, scénarios d'attaque, recommandations
    │       ├── journaux.js  Logs simulés multi-sources et leurs statistiques
    │       └── mockServer.js  Répond aux routes comme le ferait le back-end
    ├── auth/
    │   ├── AuthContext.jsx  Connexion, déconnexion, expiration de session
    │   └── RequireRole.jsx  Bloque un écran si le rôle n'est pas autorisé
    ├── components/          Morceaux réutilisables (menu, badges, graphiques, notifications)
    ├── pages/               Les écrans (Login, Dashboard, Equipements, Incidents, IncidentDetail, Journaux, Administration)
    └── utils/               Rôles, gravités, formats de date, hook useDonnees
```

**Le chemin d'une donnée**, par exemple pour le tableau de bord :
`pages/Dashboard.jsx` → `useDonnees(getTableauDeBord)` → `api/services.js` → `api/client.js` → back-end réel **ou** `api/mock/mockServer.js`.

Technologies : React 19, Vite, React Router (navigation), Recharts (graphiques). Pas de framework CSS : un seul fichier `styles.css`.

---

## 5. Contrat d'API (à partager avec l'équipe back-end)

Toutes les routes sont en **HTTPS**, au format **JSON**. Sauf `/api/auth/login`, chaque requête envoie l'en-tête :

```
Authorization: Bearer <jeton>
```

Codes de réponse attendus :

| Code | Signification | Réaction du front |
|---|---|---|
| 200 / 201 / 204 | Succès | Affiche les données |
| 401 | Non connecté ou session expirée | Retour à l'écran de connexion |
| 403 | Rôle insuffisant | Affiche le message d'erreur |
| 404 | Ressource introuvable | Affiche le message d'erreur |
| 423 | Compte temporairement verrouillé | Affiche le message d'erreur |

En cas d'erreur, le corps contient : `{ "message": "Texte lisible par l'utilisateur." }`

Valeurs utilisées partout :

- `role` : `"administrateur"`, `"analyste"`, `"utilisateur"`
- `niveau` : `"faible"`, `"moyenne"`, `"elevee"`, `"critique"`
- `type_attaque` : `"force_brute"`, `"scan_reseau"`, `"acces_non_autorise"`, `"autre"`
- `statut` (incident) : `"nouveau"`, `"en_cours"`, `"resolu"`
- `statut` (équipement) : `"actif"`, `"deconnecte"`, `"en_attente"`, `"jamais_connecte"`
- Dates : format ISO 8601 en UTC, ex. `"2026-12-15T14:30:00Z"`

### 5.1 Authentification (annuaire d'entreprise)

**`POST /api/auth/login`**

```json
{ "identifiant": "s.dziengue", "mot_de_passe": "••••••••" }
```

Le back-end vérifie le couple identifiant / mot de passe auprès de l'annuaire (LDAP bind sur l'AD), puis déduit le rôle du **groupe AD** de l'utilisateur (ex. `GG_Supervision_Admins` → administrateur). Le champ `role_demo` n'est envoyé qu'en mode démo et doit être ignoré par le vrai back-end.

Réponse `200` :

```json
{
  "jeton": "eyJhbGciOi...",
  "expire_dans_s": 900,
  "utilisateur": { "identifiant": "s.dziengue", "nom": "Splendide Dziengue", "role": "administrateur" }
}
```

Réponse `401` (toujours le même message, que l'erreur vienne de l'identifiant ou du mot de passe) :

```json
{ "message": "Identifiants invalides ou accès non autorisé." }
```

**`POST /api/auth/logout`** → `204`

### 5.2 Tableau de bord (tous les rôles)

**`GET /api/dashboard?periode=7j`** (`periode` : `24h` ou `7j`)

```json
{
  "incidents_actifs_par_gravite": { "faible": 3, "moyenne": 16, "elevee": 5, "critique": 0 },
  "incidents_par_type": { "force_brute": 11, "scan_reseau": 21, "acces_non_autorise": 9, "autre": 5 },
  "equipements": { "en_ligne": 11, "hors_ligne": 5, "total": 16 },
  "delai_moyen_detection_s": 10.9,
  "collecte": [
    { "nom": "IDS Suricata", "statut": "actif", "derniere_reception": "2026-12-15T15:46:57Z" },
    { "nom": "SIEM Wazuh", "statut": "actif", "derniere_reception": "2026-12-15T15:46:52Z" }
  ],
  "derniers_incidents": [ "<Incident résumé>", "..." ],
  "evolution": [
    { "debut": "2026-12-09T00:00:00Z", "faible": 0, "moyenne": 2, "elevee": 1, "critique": 0 }
  ]
}
```

- « Actifs » = incidents dont le statut n'est pas `resolu`.
- `evolution` : 24 tranches d'une heure (`24h`) ou 7 tranches d'un jour (`7j`). `debut` est le début de la tranche.
- `delai_moyen_detection_s` : moyenne, sur 7 jours, du temps entre le premier événement et la création de l'incident.
- `collecte[].statut` : `"actif"` ou `"inactif"`.

### 5.3 Équipements (administrateur, analyste)

**`GET /api/equipements`**

```json
{
  "siem_disponible": true,
  "derniere_mise_a_jour": "2026-12-15T15:20:00Z",
  "equipements": [
    {
      "id": "eq-01",
      "nom": "SRV-AD01",
      "type": "serveur",
      "ip": "192.168.10.10",
      "os": "Windows Server 2022",
      "role": "Contrôleur de domaine",
      "criticite": 2,
      "statut": "actif",
      "dernier_signal": "2026-12-15T15:19:30Z",
      "version_agent": "4.9.2"
    }
  ]
}
```

- `type` : `"serveur"`, `"poste"`, `"reseau"`.
- `criticite` : 0 (poste), 1 (serveur standard), 2 (serveur sensible ou contrôleur de domaine).
- Si le SIEM est injoignable, renvoyer les dernières données connues avec `"siem_disponible": false` et la date de la dernière mise à jour réussie.

### 5.4 Incidents (administrateur, analyste)

**`GET /api/incidents?du=2026-12-01&au=2026-12-15&niveau=critique&statut=actifs&type=force_brute&ip_source=203.0.113&equipement=eq-01`**

Tous les paramètres sont facultatifs. `ip_source` est une recherche partielle. `statut` accepte `actifs` (tous sauf `resolu`) ou un statut précis.

```json
{ "total": 1, "incidents": [ "<Incident résumé>" ] }
```

Un **Incident résumé** contient :

```json
{
  "id": "INC-2026-0042",
  "date": "2026-12-15T14:30:00Z",
  "titre": "Possible force brute SSH",
  "type_attaque": "force_brute",
  "statut": "nouveau",
  "score": 7.5,
  "niveau": "elevee",
  "source": { "ip": "203.0.113.45", "description": "Machine extérieure non identifiée" },
  "cible": {
    "equipement_id": "eq-01", "nom": "SRV-AD01", "ip": "192.168.10.10",
    "role": "Contrôleur de domaine", "port": 22, "service": "SSH"
  },
  "comptes": ["administrateur"],
  "nb_evenements": 42,
  "delai_detection_s": 9,
  "ia": {
    "type_attaque": "force_brute",
    "confiance": 0.92,
    "justification": "42 échecs de connexion SSH depuis la même adresse en 60 secondes",
    "origine": "ia"
  }
}
```

`ia.origine` vaut `"regle"` (avec `confiance: null`) quand le service d'IA était indisponible et que le type vient de la règle de détection.

**`GET /api/incidents/{id}`** renvoie l'incident résumé, plus trois champs :

```json
{
  "criteres": { "impact": 2, "criticite": 2, "reussite": 0, "repetition": 1, "etendue": 0 },
  "evenements": [
    {
      "timestamp": "2026-12-15T14:29:51Z",
      "src_ip": "203.0.113.45", "src_port": 51234,
      "dest_ip": "192.168.10.10", "dest_port": 22,
      "proto": "TCP",
      "signature": "ET SCAN Potential SSH Brute Force",
      "capteur": "IDS-01"
    }
  ],
  "recommandations": {
    "immediates": ["Bloquer l'adresse IP source 203.0.113.45 au pare-feu."],
    "correctives": ["Limiter le nombre de tentatives de connexion sur SRV-AD01."],
    "preventives": ["Activer l'authentification multifacteur."]
  }
}
```

`criteres` reprend la grille de la section 3.5 : impact /4, criticité /2, réussite /2, répétition /1, étendue /1. `score` en est la somme.

**`PATCH /api/incidents/{id}`** pour changer le statut :

```json
{ "statut": "en_cours" }
```

Réponse : l'incident complet mis à jour. L'action est inscrite au journal d'audit.

### 5.5 Journaux (administrateur, analyste)

**`GET /api/journaux?periode=24&source=windows&niveau=avertissement&equipement=eq-01&suspects=true&recherche=203.0.113&limite=100`**

- `periode` : nombre d'heures (`1`, `6` ou `24`). Les autres paramètres sont facultatifs.
- `source` : `"ids"`, `"windows"`, `"linux"`, `"pare_feu"`, `"reseau"`, `"annuaire"`.
- `niveau` : `"info"`, `"avertissement"`, `"erreur"`, `"critique"`.
- `recherche` : texte libre cherché dans le message, le log brut, l'IP et le compte.
- `limite` : nombre maximal de lignes renvoyées (les plus récentes d'abord).

Les `statistiques` portent sur **toute la période**, sans les autres filtres. `total` et `entrees` suivent tous les filtres.

```json
{
  "statistiques": {
    "total": 567,
    "suspects": 80,
    "tranche_minutes": 60,
    "par_tranche": [ { "debut": "2026-12-14T16:00:00Z", "normaux": 31, "suspects": 0 } ],
    "par_source": { "ids": 29, "windows": 176, "linux": 99, "pare_feu": 91, "reseau": 86, "annuaire": 86 },
    "par_niveau": { "info": 324, "avertissement": 199, "erreur": 44, "critique": 0 },
    "top_ip_sources": [ { "ip": "203.0.113.45", "nombre": 14, "suspects": 14 } ],
    "top_evenements": [ { "evenement": "Flux bloqué", "nombre": 63 } ]
  },
  "total": 567,
  "entrees": [
    {
      "id": "LOG-000498",
      "date": "2026-12-15T14:46:12Z",
      "source": "annuaire",
      "equipement": { "id": "eq-01", "nom": "SRV-AD01" },
      "niveau": "avertissement",
      "evenement": "4771 · Échec de pré-authentification Kerberos",
      "message": "Échec Kerberos pour compta01",
      "ip_source": "192.168.30.150",
      "utilisateur": "compta01",
      "brut": "EventID=4771 Computer=SRV-AD01 TargetUserName=compta01 IpAddress=::ffff:192.168.30.150 Status=0x18",
      "suspect": true,
      "analyse": {
        "regle": "Accès non autorisé : refus d'accès répétés sur une ressource protégée",
        "type_attaque": "acces_non_autorise",
        "incident_id": "INC-2026-0001",
        "niveau_incident": "elevee"
      }
    }
  ]
}
```

`tranche_minutes` vaut 5 pour 1 h, 15 pour 6 h et 60 pour 24 h. `analyse` vaut `null` quand aucune règle de détection n'a été déclenchée par la ligne.

### 5.6 Alertes en quasi temps réel (administrateur, analyste)

**`GET /api/alertes?depuis=2026-12-15T15:00:00Z`**

Renvoie les incidents de gravité **élevée ou critique** détectés après la date `depuis`, du plus récent au plus ancien :

```json
{ "alertes": [ "<Incident résumé>" ] }
```

Le front appelle cette route toutes les 15 secondes. Elle pourra plus tard être remplacée par un WebSocket.

### 5.7 Administration (administrateur uniquement)

**`GET /api/admin/parametres`** et **`PUT /api/admin/parametres`** (le corps peut ne contenir que `seuils` ou que `destinataires`) :

```json
{
  "seuils": {
    "force_brute_tentatives": 5,
    "force_brute_fenetre_s": 60,
    "scan_ports": 20,
    "scan_fenetre_s": 120,
    "acces_refuses": 3,
    "deconnexion_delai_min": 5,
    "confiance_ia_min": 0.6
  },
  "destinataires": [
    { "email": "soc@entreprise.local", "niveau_min": "elevee" },
    { "email": "rssi@entreprise.local", "niveau_min": "critique" }
  ]
}
```

**`GET /api/admin/utilisateurs`** : comptes de l'annuaire autorisés dans le logiciel.

```json
{
  "utilisateurs": [
    { "identifiant": "b.guehi", "nom": "Betty Guehi", "role": "analyste", "groupe_ad": "GG_Supervision_Analystes" }
  ]
}
```

- **`POST /api/admin/utilisateurs`**, corps `{ "identifiant": "x.y", "nom": "X Y", "role": "analyste" }`, pour accorder l'accès. Réponse `201`, ou `409` si l'accès existe déjà.
- **`PUT /api/admin/utilisateurs/{identifiant}`**, corps `{ "role": "administrateur" }`, pour changer le profil.
- **`DELETE /api/admin/utilisateurs/{identifiant}`** pour retirer l'accès. Réponse `204`.

Les comptes eux-mêmes restent créés et supprimés dans l'AD. Ces routes gèrent seulement l'accès au logiciel, par exemple en ajoutant ou retirant le compte du groupe AD correspondant.

**`GET /api/admin/audit`**

```json
{
  "entrees": [
    { "date": "2026-12-15T15:02:11Z", "utilisateur": "a.traore", "action": "Connexion", "ip": "192.168.30.42", "resultat": "succès" }
  ]
}
```

`resultat` : `"succès"` ou `"échec"`. Toutes les connexions (réussies ou non) et les actions sensibles doivent y figurer.

---

## 6. Pistes pour la suite

- Remplacer le rafraîchissement périodique des alertes par un WebSocket.
- Ajouter la pagination du journal des incidents quand il y aura beaucoup de données.
- Passer le jeton dans un cookie `HttpOnly` côté back-end, plutôt que dans le `sessionStorage` du navigateur.
