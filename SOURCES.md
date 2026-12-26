# Map data sources

Record each new layer here when it is first used. Include the publisher, exact release or revision, retrieval date, original URL, licence and required wording, local files, transformations and known limitations. Keep the public credits in the [Sources dialog](src/main.tsx) in sync with this register.

## First Crusade snapshot, 1096 CE

The main expedition [departed in 1096](https://www.history.org.uk/files/download/15061/1416400412/The__First_Crusade.pdf). This snapshot covers the opening year, before the fighting at Nicaea and Antioch and the capture of Jerusalem in 1099. [Mark Cartwright, *First Crusade*, World History Encyclopedia (2018)](https://www.worldhistory.org/First_Crusade/) informed the selection of places associated with the campaign. The map does not trace army routes.

All three data sources were retrieved on 2026-12-26. Files under [public/data/1096](public/data/1096) are published independently of the relief tiles.

### Territories

**Adapted from Ed Chalstrey and James Bennett, [Cliopatria v0.2.2](https://doi.org/10.5281/zenodo.24518977), Seshat Global History Databank, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).** [Release and licence](https://github.com/Seshat-Global-History-Databank/cliopatria/tree/v0.2.2) · [Data ZIP](https://raw.githubusercontent.com/Seshat-Global-History-Databank/cliopatria/v0.2.2/cliopatria.geojson.zip)

- [territories.geojson](public/data/1096/territories.geojson) contains 66 selected POLITY records with `FromYear ≤ 1096 ≤ ToYear`. It retains their geometry, source names, year ranges and Wikidata IDs. The importer uses the combined French outline in place of its constituent territories and omits duplicate aggregates and RELATION records. Other regions include smaller polities, such as Italian republics and Iberian counties.
- [realms.csv](scripts/data/realms.csv) records the selection, colours, abbreviated display labels, zoom thresholds and hand-placed label anchors. [labels.geojson](public/data/1096/labels.geojson) contains these text positions, which do not indicate capitals.
- Frontiers are a coarse reconstruction with uneven time coverage. Unshaded areas indicate gaps in this selection. Political control could be layered or disputed. Some polygons follow a different coastline from the terrain, so the map does not assign cities to rulers by polygon containment.

### Cities

[Cities GeoJSON](public/data/1096/cities.geojson) contains 100 selected centres and campaign sites. Each feature pairs a display name with a WGS84 point in longitude, latitude order. City names are editorial English labels, including period names such as Constantinople and Clermont. Display priority balances prominence, geography and relevance to the expedition. It is independent of the population estimates.

- **84 European places** come from E. Buringh, Utrecht University, [European urban population, 700–2000](https://doi.org/10.17026/DANS-XZY-U62Q), DANS, version 1.1, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [Tab-separated data](https://ssh.datastations.nl/api/access/datafile/20415) · [Dataset metadata](https://ssh.datastations.nl/api/datasets/:persistentId/?persistentId=doi:10.17026/dans-xzy-u62q) · [Methodology](https://doi.org/10.1163/24523666-06010003). [cities.csv](scripts/data/cities.csv) maps original city keys to display names and priorities. The importer takes the nearest available year, 1100, converts decimal commas and scales population from thousands to people. The source marks some values as imputed or derived from proxies. A blank method does not imply a census.
- **16 additional places** in Anatolia, the Levant, Egypt and Mesopotamia use [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0. [eastern-cities.csv](scripts/data/eastern-cities.csv) records each item ID, exact revision and P625 coordinate rounded to three decimal places. For example, [Nicaea](https://www.wikidata.org/wiki/Special:EntityData/Q739037.json?revision=2582789647). The points are approximate locators. These records have no population estimate.

### Rebuild the snapshot

Download the linked Cliopatria ZIP and DANS tab-separated file, then run the [importer](scripts/prepare_1096.py) with Python 3 from the project root. It verifies both SHA-256 digests and reads the three selection files above.

```sh
python3 scripts/prepare_1096.py cliopatria.geojson.zip cities.tab
```

## Natural Earth

Both layers below were retrieved on 2026-12-26. Natural Earth publishes its raster and vector products in the [public domain](https://www.naturalearthdata.com/about/terms-of-use/). The map displays the provider's suggested short credit, **Made with Natural Earth**, linked to [Natural Earth](https://www.naturalearthdata.com/). This shared credit covers both layers.

| Map layer | Release and source | Local data and processing |
| --- | --- | --- |
| Land, oceans and relief | [Natural Earth II with Shaded Relief and Water](https://www.naturalearthdata.com/downloads/50m-raster-data/50m-natural-earth-2/), 1:50m, v3.2.0, [NE2_50M_SR_W.zip](https://naturalearth.s3.amazonaws.com/50m_raster/NE2_50M_SR_W.zip) | Reprojected from WGS84 to Web Mercator using bilinear resampling. Stored under `public/data/relief/{z}/{x}/{y}.webp` as 1024-pixel XYZ tiles at levels 0–3. MapLibre adjusts contrast, brightness and saturation. |
| Lakes | [Natural Earth 1:50m lakes](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-lakes/), natural-earth-vector release [v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2), [ne_50m_lakes.geojson](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_50m_lakes.geojson) | Retained 360 of 412 features, excluding the 52 classified as reservoirs. Removed all properties, including modern names, and kept the original geometries in `public/data/lakes.geojson`. |

These are generalised physical features. Coastlines, lake extents and land cover are approximations when used for historical periods. The relief is intended for world and regional views. Zooming in beyond the last tile level enlarges the same raster. The browser draws the 15° grid mathematically.

## Rebuild the geography

The processed data is included in the project. To reproduce it, download the ZIP and GeoJSON linked above and run the following command from the project root. The [preparation script](scripts/prepare_geography.py) verifies the SHA-256 digest of each download. The initial build used Rasterio 1.5.2 with GDAL 3.12.2 and WebP support.

```sh
uv run --no-project --with rasterio==1.5.2 python scripts/prepare_geography.py NE2_50M_SR_W.zip ne_50m_lakes.geojson
```

## Software and typography

[MapLibre GL JS](https://maplibre.org/) renders the map. [Lucide](https://lucide.dev/) supplies control icons. [Inter](https://rsms.me/inter/) and [Source Serif 4](https://github.com/adobe-fonts/source-serif) are bundled locally under the SIL Open Font License 1.1. The dependency versions are pinned in [package-lock.json](package-lock.json). Production builds include software and font notices.
