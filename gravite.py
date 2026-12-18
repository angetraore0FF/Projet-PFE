"""Module de gravité (cahier des charges, partie 3.5).

Grille interne inspirée du CVSS v3.0 : score sur 10 calculé à partir
de 5 critères pondérés. Le score est une aide à la décision.
"""
from dataclasses import dataclass

# Pondération maximale de chaque critère (total = 10)
MAX_POINTS = {
    "impact": 4,       # impact sur confidentialité / intégrité / disponibilité
    "criticite": 2,    # criticité de l'équipement ciblé
    "reussite": 2,     # tentative bloquée, accès partiel, compromission
    "repetition": 1,   # nombre et fréquence des tentatives
    "etendue": 1,      # nombre de comptes / machines / services concernés
}

# Seuils inspirés du CVSS v3.0 : (score minimum, niveau, action attendue)
SEUILS = [
    (9.0, "Critique", "Alerte immédiate (tableau de bord et e-mail)"),
    (7.0, "Élevée", "Alerte à l'administrateur"),
    (4.0, "Moyenne", "Affichage sur le tableau de bord"),
    (0.1, "Faible", "Consignation, consultation à la demande"),
]


@dataclass(frozen=True)
class ResultatGravite:
    score: float
    niveau: str
    action: str


def _verifier(criteres: dict) -> None:
    manquants = set(MAX_POINTS) - set(criteres)
    inconnus = set(criteres) - set(MAX_POINTS)
    if manquants or inconnus:
        raise ValueError(f"Critères manquants: {sorted(manquants)}, inconnus: {sorted(inconnus)}")
    for nom, valeur in criteres.items():
        if not 0 <= valeur <= MAX_POINTS[nom]:
            raise ValueError(f"'{nom}' doit être compris entre 0 et {MAX_POINTS[nom]} (reçu: {valeur})")


def niveau_depuis_score(score: float) -> tuple[str, str]:
    """Retourne (niveau, action attendue) pour un score donné."""
    for minimum, niveau, action in SEUILS:
        if score >= minimum:
            return niveau, action
    return "Aucun", "Aucune action"


def calculer_gravite(impact: float, criticite: float, reussite: float,
                     repetition: float, etendue: float,
                     systeme_critique_compromis: bool = False) -> ResultatGravite:
    """Calcule le score de gravité (0 à 10) et le niveau associé.

    systeme_critique_compromis : réévaluation à la hausse lorsque
    l'attaque a effectivement compromis un système critique
    (serveur, contrôleur de domaine...) -> niveau Critique minimum.
    """
    criteres = {"impact": impact, "criticite": criticite, "reussite": reussite,
                "repetition": repetition, "etendue": etendue}
    _verifier(criteres)
    score = round(sum(criteres.values()), 1)
    if systeme_critique_compromis:
        score = max(score, 9.0)
    niveau, action = niveau_depuis_score(score)
    return ResultatGravite(score, niveau, action)


if __name__ == "__main__":
    # Exemple du cahier des charges : force brute sur un serveur, tentatives bloquées
    print(calculer_gravite(impact=2, criticite=2, reussite=0, repetition=1, etendue=0))
