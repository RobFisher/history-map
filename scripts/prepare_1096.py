"""Build the First Crusade snapshot from the pinned downloads in SOURCES.md."""

import csv
from hashlib import sha256
import json
from pathlib import Path
import sys
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "public/data/1096"
YEAR = 1096


def checked(path, digest):
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected source file: {path}")
    return path


def selection(filename):
    with (HERE / "data" / filename).open(encoding="utf-8") as data:
        return list(csv.DictReader(data))


def feature(geometry, **properties):
    return {"type": "Feature", "geometry": geometry, "properties": properties}


def point(row):
    lon, lat = (float(row[key].replace(",", ".")) for key in ("longitude", "latitude"))
    if not (-30 < lon < 55 and 20 < lat < 72):
        raise ValueError(f"Unexpected coordinates: {row}")
    return {"type": "Point", "coordinates": [lon, lat]}


def write(filename, features):
    rows = (json.dumps(f, ensure_ascii=False) for f in features)
    with (OUT / filename).open("w", encoding="utf-8") as out:
        out.write('{"type": "FeatureCollection", "features": [\n')
        out.write(",\n".join(rows))
        out.write("\n]}\n")
    print(filename, len(features))


def realms(archive):
    wanted = {r["name"]: r for r in selection("realms.csv")}
    areas, labels = [], []
    # This release has one feature per line. Stream it to avoid loading the global history.
    with ZipFile(archive) as z, z.open("cliopatria.geojson") as source:
        for line in source:
            if not line.startswith(b'{ "type": "Feature"'):
                continue
            row = json.loads(line.rstrip(b",\r\n "))
            p = row["properties"]
            if p["Type"] != "POLITY" or not p["FromYear"] <= YEAR <= p["ToYear"]:
                continue
            style = wanted.pop(p["Name"], None)
            if not style:
                continue
            name = p["Name"].strip("()")
            areas.append(feature(row["geometry"], name=name, sourceName=p["Name"], source="Cliopatria",
                                 fromYear=p["FromYear"], toYear=p["ToYear"],
                                 wikidata=p["Wikidata"], colour=style["colour"]))
            if style["label"]:
                labels.append(feature(point(style), name=name, label=style["label"],
                                      minZoom=float(style["minzoom"])))
    if wanted:
        raise ValueError(f"Missing territories: {list(wanted)}")
    write("territories.geojson", areas)
    write("labels.geojson", labels)


def cities(table):
    wanted = {r["city"]: r for r in selection("cities.csv")}
    places = []
    with table.open(encoding="utf-8") as f:
        for row in csv.DictReader(f, delimiter="\t"):
            if float(row["year"]) != 1100 or row["city"] not in wanted:
                continue
            style = wanted.pop(row["city"])
            location = point({"longitude": row["longitudeindegrees"], "latitude": row["latitudeindegrees"]})
            places.append(feature(location, name=style["label"] or row["city"],
                                  source="Buringh", sourceName=row["city"], rank=int(style["rank"]),
                                  population=int(float(row["inhabitantsin000-s"]) * 1000),
                                  estimateYear=1100, method=row["natureofestimate"]))
    if wanted:
        raise ValueError(f"Missing cities: {list(wanted)}")
    for row in selection("eastern-cities.csv"):
        places.append(feature(point(row), name=row["name"], rank=int(row["rank"]),
                              source="Wikidata", wikidata=row["wikidata"], revision=row["revision"]))
    write("cities.geojson", sorted(places, key=lambda f: f["properties"]["rank"]))


if __name__ == "__main__":
    archive, table = map(Path, sys.argv[1:])
    OUT.mkdir(parents=True, exist_ok=True)
    realms(checked(archive, "20d8e38baf8ea958d149883bc9b8e10f72c703bfdc79cb655b4fe16534c2f003"))
    cities(checked(table, "d799dbeaafe7e00f897696cf828e55146394ae1bdd7618aee3d37d0364291a31"))
