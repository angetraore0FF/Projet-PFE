"""Module de recommandation (cahier des charges, partie 3.6).

Associe à chaque type d'attaque des mesures immédiates, correctives
et préventives. Le logiciel ne corrige rien automatiquement :
l'administrateur valide et applique les mesures.
"""

TYPES_ATTAQUE = ("force_brute", "scan_reseau", "acces_non_autorise", "autre_inconnu")

RECOMMANDATIONS = {
    "force_brute": {
        "immediates": [
            "Bloquer l'adresse IP source au pare-feu",
            "Verrouiller ou surveiller le compte ciblé",
        ],
        "correctives_preventives": [
            "Activer l'authentification multifacteur",
            "Limiter le nombre de tentatives de connexion",
            "Imposer des mots de passe robustes",
            "Restreindre l'accès au service par IP",
        ],
    },
    "scan_reseau": {
        "immediates": [
            "Bloquer l'adresse IP source",
            "Vérifier les ports ouverts exposés",
        ],
        "correctives_preventives": [
            "Fermer les services inutiles",
            "Segmenter le réseau",
            "Renforcer les règles du pare-feu",
        ],
    },
    "acces_non_autorise": {
        "immediates": [
            "Désactiver ou isoler le compte concerné",
            "Contacter l'utilisateur pour vérification",
        ],
        "correctives_preventives": [
            "Revoir les droits d'accès (principe du moindre privilège)",
            "Sensibiliser les utilisateurs",
            "Surveiller les connexions inhabituelles",
        ],
    },
    # Repli : type non reconnu ou réponse IA invalide
    "autre_inconnu": {
        "immediates": [
            "Analyser manuellement les événements bruts de l'incident",
        ],
        "correctives_preventives": [
            "Vérifier et compléter les règles de détection",
        ],
    },
}


def get_recommandations(type_attaque: str, contexte: dict | None = None) -> dict:
    """Retourne les mesures pour un type d'attaque.

    contexte (optionnel) : ip_source, compte, equipement, affichés avec les mesures.
    Un type inconnu retombe sur 'autre_inconnu'.
    """
    cle = type_attaque if type_attaque in RECOMMANDATIONS else "autre_inconnu"
    base = RECOMMANDATIONS[cle]
    return {
        "type_attaque": cle,
        "immediates": list(base["immediates"]),
        "correctives_preventives": list(base["correctives_preventives"]),
        "contexte": dict(contexte or {}),
    }


if __name__ == "__main__":
    import json
    print(json.dumps(get_recommandations("force_brute", {"ip_source": "203.0.113.5"}),
                     ensure_ascii=False, indent=2))
