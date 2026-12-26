"""Rebuild the local map layers from the two downloads listed in SOURCES.md."""

from hashlib import sha256
import json
from pathlib import Path
import sys

import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_bounds
from rasterio.vrt import WarpedVRT
from rasterio.windows import Window

OUTPUT = Path(__file__).resolve().parents[1] / "public" / "data"


def checked(path, digest):
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError(f"Unexpected source file: {path}")
    return path.resolve()


def relief(archive):
    # The source uses geographic WGS84 coordinates and a TIFF world file.
    limit = 20037508.342789244  # EPSG:3857 half circumference in metres
    size = 1024
    with rasterio.open(f"zip://{archive}!NE2_50M_SR_W/NE2_50M_SR_W.tif") as src:
        for z in range(4):
            count = 2**z
            width = count * size
            transform = from_bounds(-limit, -limit, limit, limit, width, width)
            with WarpedVRT(src, src_crs="EPSG:4326", crs="EPSG:3857",
                           width=width, height=width, transform=transform,
                           resampling=Resampling.bilinear) as world:
                for x in range(count):
                    directory = OUTPUT / "relief" / str(z) / str(x)
                    directory.mkdir(parents=True, exist_ok=True)
                    for y in range(count):
                        tile = world.read(window=Window(x * size, y * size, size, size))
                        with rasterio.open(directory / f"{y}.webp", "w", driver="WEBP",
                                           width=size, height=size, count=3,
                                           dtype="uint8", quality=86) as dst:
                            dst.write(tile)


def lakes(source):
    features = json.loads(source.read_bytes())["features"]
    natural = [f for f in features if f["properties"]["featurecla"] != "Reservoir"]
    for feature in natural:
        feature["properties"] = {}
    data = {"type": "FeatureCollection", "features": natural}
    (OUTPUT / "lakes.geojson").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    raster, vector = map(Path, sys.argv[1:])
    relief(checked(raster, "7e0e07089b699a3cccad98dd1b2446390d8e3f8c5006359d477a329cebcafaa9"))
    lakes(checked(vector, "d350b75978b26fe839b797c2c529b2fb8f47fb3983c03f4964e36d5df9378a52"))
