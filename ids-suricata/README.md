# Module 3 — Supervision et détection avec la sonde IDS (Suricata)

Partie du projet PFE assurée par Ange : observation passive du trafic réseau,
détection de trois comportements suspects, et regroupement des alertes
répétitives en incidents avant transmission au back-end.

## Contenu du dossier

- `rules/local.rules` : règles Suricata (force brute SSH, scan réseau, accès
  non autorisé sur ports sensibles).
- `collector/config.py` : paramètres (chemin eve.json, fenêtre de
  regroupement, URL du back-end, fichier de secours).
- `collector/suricata_collector.py` : lit les alertes JSON de Suricata, les
  regroupe par fenêtre de temps, puis les envoie au back-end (ou les
  sauvegarde en local si le back-end est indisponible).
- `samples/eve_sample.jsonl` : exemple d'alertes pour tester sans Suricata.

## Installation de Suricata (VM de test)

```bash
sudo apt update && sudo apt install -y suricata
sudo sed -i 's/interface: eth[0-9]*/interface: eth0/g' /etc/suricata/suricata.yaml
```

Copier `rules/local.rules` vers `/etc/suricata/rules/local.rules`, puis
référencer le chemin absolu dans `suricata.yaml` :

```bash
sudo cp rules/local.rules /etc/suricata/rules/local.rules
sudo sed -i '/^rule-files:/a\  - /etc/suricata/rules/local.rules' /etc/suricata/suricata.yaml
sudo suricata -T -c /etc/suricata/suricata.yaml -v
```

Lancer en mode observation (ne bloque jamais le trafic) :

```bash
sudo suricata -c /etc/suricata/suricata.yaml -i eth0
```

## Règles et comportements couverts

| Règle (sid) | Comportement | Seuil |
|---|---|---|
| 1000001 | Force brute SSH | 5 tentatives de connexion / 60 s, même source |
| 1000002 | Scan réseau | 10 tentatives de connexion / 30 s, même source |
| 1000003 | Accès non autorisé (445, 3389, 8080) | 5 tentatives / 60 s, même source |

Les règles utilisent `flags:S` pour ne compter que les tentatives de
connexion (SYN), pas tous les paquets d'une session déjà établie, et `any`
en source pour fonctionner aussi bien en labo interne qu'en conditions
réelles (où l'attaquant serait externe).

## Tester le collecteur

Mode démo, sur le fichier d'exemple statique (pas besoin de Suricata) :

```bash
cd collector
SURICATA_EVE_PATH=../samples/eve_sample.jsonl IDS_WINDOW_SECONDS=10 python3 suricata_collector.py --replay
```

Mode réel, sur le vrai `eve.json` produit par Suricata :

```bash
sudo SURICATA_EVE_PATH=/var/log/suricata/eve.json IDS_WINDOW_SECONDS=60 python3 suricata_collector.py
```

Sans back-end démarré, les incidents sont écrits dans
`samples/emitted_incidents.jsonl`.

## Limites connues

- Le seuil `threshold` de Suricata ne déclenche qu'une alerte par fenêtre
  une fois le compte atteint : le regroupement du collecteur sert surtout à
  fusionner plusieurs déclenchements successifs d'une même attaque longue,
  pas à dédoublonner une rafale isolée.
- La détection « accès non autorisé » est ici une approximation réseau
  (connexions répétées vers des ports sensibles). Le cahier des charges
  prévoit aussi une source complémentaire côté annuaire/SIEM (journaux
  d'authentification), hors du périmètre de ce module.
