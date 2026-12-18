import unittest
from gravite import calculer_gravite, niveau_depuis_score
from recommandations import get_recommandations, TYPES_ATTAQUE


class TestGravite(unittest.TestCase):
    def test_exemple_cahier_des_charges(self):
        r = calculer_gravite(2, 2, 0, 1, 0)
        self.assertEqual(r.score, 5.0)
        self.assertEqual(r.niveau, "Moyenne")

    def test_seuils(self):
        self.assertEqual(niveau_depuis_score(0.1)[0], "Faible")
        self.assertEqual(niveau_depuis_score(3.9)[0], "Faible")
        self.assertEqual(niveau_depuis_score(4.0)[0], "Moyenne")
        self.assertEqual(niveau_depuis_score(6.9)[0], "Moyenne")
        self.assertEqual(niveau_depuis_score(7.0)[0], "Élevée")
        self.assertEqual(niveau_depuis_score(8.9)[0], "Élevée")
        self.assertEqual(niveau_depuis_score(9.0)[0], "Critique")
        self.assertEqual(niveau_depuis_score(10.0)[0], "Critique")

    def test_score_maximal(self):
        self.assertEqual(calculer_gravite(4, 2, 2, 1, 1).score, 10.0)

    def test_reevaluation_systeme_critique(self):
        r = calculer_gravite(2, 2, 0, 1, 0, systeme_critique_compromis=True)
        self.assertEqual(r.niveau, "Critique")

    def test_valeur_hors_limite(self):
        with self.assertRaises(ValueError):
            calculer_gravite(5, 2, 0, 1, 0)


class TestRecommandations(unittest.TestCase):
    def test_tous_les_types_ont_des_mesures(self):
        for t in TYPES_ATTAQUE:
            r = get_recommandations(t)
            self.assertTrue(r["immediates"])
            self.assertTrue(r["correctives_preventives"])

    def test_type_inconnu_repli(self):
        self.assertEqual(get_recommandations("xyz")["type_attaque"], "autre_inconnu")

    def test_contexte(self):
        r = get_recommandations("force_brute", {"ip_source": "203.0.113.5"})
        self.assertEqual(r["contexte"]["ip_source"], "203.0.113.5")


if __name__ == "__main__":
    unittest.main()
