"""Check the published snapshot without downloading the original datasets."""
import json
from pathlib import Path
import unittest


def features(name):
    data = Path(__file__).resolve().parents[1] / "public/data/1096"
    return json.loads((data / f"{name}.geojson").read_text(encoding="utf-8"))["features"]


class FirstCrusade(unittest.TestCase):
    def test_city_points(self):
        cities = features("cities")
        locations = {}
        for city in cities:
            p = city["properties"]
            self.assertEqual(city["geometry"]["type"], "Point")
            lon, lat = city["geometry"]["coordinates"]
            self.assertTrue(-15 < lon < 50 and 25 < lat < 65, p["name"])
            self.assertNotIn(p["name"], locations)
            locations[p["name"]] = [lon, lat]
            if p["source"] == "Buringh":
                self.assertEqual(p["estimateYear"], 1100)
                self.assertGreater(p["population"], 0)
            else:
                self.assertEqual(p["source"], "Wikidata")
                self.assertTrue(p["wikidata"] and p["revision"])
        self.assertEqual(len(locations), 100)
        self.assertEqual(locations["Constantinople"], [28.95, 41.02])
        self.assertEqual(locations["Jerusalem"], [35.234, 31.777])
        self.assertEqual(locations["Clermont"], [3.08, 45.78])

    def test_territories(self):
        territories = features("territories")
        names = set()
        for territory in territories:
            p = territory["properties"]
            self.assertTrue(p["fromYear"] <= 1096 <= p["toYear"])
            self.assertIn(territory["geometry"]["type"], ("Polygon", "MultiPolygon"))
            self.assertNotIn(p["name"], names)
            names.add(p["name"])
        self.assertEqual(len(names), 66)
        for label in features("labels"):
            self.assertIn(label["properties"]["name"], names)
            self.assertEqual(label["geometry"]["type"], "Point")


if __name__ == "__main__":
    unittest.main()
