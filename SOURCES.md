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

[Cities GeoJSON](public/data/1096/cities.geojson) contains 105 selected centres and campaign sites. Each feature pairs a display name with a WGS84 point in longitude, latitude order. City names are editorial English labels, including period names such as Constantinople and Clermont. Display priority balances prominence, geography and relevance to the expedition. It is independent of the population estimates.

- **84 European places** come from E. Buringh, Utrecht University, [European urban population, 700–2000](https://doi.org/10.17026/DANS-XZY-U62Q), DANS, version 1.1, [CC0](https://creativecommons.org/publicdomain/zero/1.0/). [Tab-separated data](https://ssh.datastations.nl/api/access/datafile/20415) · [Dataset metadata](https://ssh.datastations.nl/api/datasets/:persistentId/?persistentId=doi:10.17026/dans-xzy-u62q) · [Methodology](https://doi.org/10.1163/24523666-06010003). [cities.csv](scripts/data/cities.csv) maps original city keys to display names and priorities. The importer takes the nearest available year, 1100, converts decimal commas and scales population from thousands to people. The source marks some values as imputed or derived from proxies. A blank method does not imply a census.
- **21 additional places** in Thrace, Anatolia, the Levant, Egypt and Mesopotamia use [Wikidata structured data](https://www.wikidata.org/wiki/Wikidata:Licensing), CC0. [eastern-cities.csv](scripts/data/eastern-cities.csv) records each item ID, exact revision and P625 coordinate rounded to three decimal places. For example, [Nicaea](https://www.wikidata.org/wiki/Special:EntityData/Q739037.json?revision=2582789647). The points are approximate locators. These records have no population estimate.

The people layer uses five additional locators included in the count above. These are [Selymbria](https://www.wikidata.org/wiki/Q12219946), [Philomelion](https://www.wikidata.org/wiki/Q169974) (modern [Akşehir](https://www1.ku.de/ggf/ag/tabula_peutingeriana/trefferanzeige_en.php?id=1273)), [Arqa](https://www.wikidata.org/wiki/Q2637191), [Ramleh](https://www.wikidata.org/wiki/Q221447) and [Ascalon](https://www.wikidata.org/wiki/Q104664899).

### Rebuild the snapshot

Download the linked Cliopatria ZIP and DANS tab-separated file, then run the [importer](scripts/prepare_1096.py) with Python 3 from the project root. It verifies both SHA-256 digests and reads the three selection files above.

```sh
python3 scripts/prepare_1096.py cliopatria.geojson.zip cities.tab
```

## People and dates

The [observations](src/first-crusade.json) are a selective reading of the user-supplied transcript of [Kings and Generals, First Crusade](https://www.youtube.com/watch?v=kxfP_BSnmyw), reviewed on 2026-12-26. The local input is `transcripts/king_and_generals-first_crusade.txt` (SHA-256 `4ec2ee0f14daa8686b5ab887f0c4efd47a45dac2984990702b375376de0745dc`). No transcript licence was supplied. The application publishes original summaries and links to the video. It does not bundle the transcript.

These are leads from one secondary account, pending independent corroboration. Each entry groups people at a place for one episode. The keys in `actions` refer to distinct people, including two Peters and two Roberts. The `at` field gives the start of a supporting passage in video time. The `place` field matches a city label and represents the general vicinity, including nearby camps and battlefields. Coordinate sources support the location of the city only.

- Keep records in ascending `date` order. Use `YYYY-MM-DD` for a day, `YYYY-MM` for an unspecified day in a month, or `start/end` for a window of possible dates. The endpoints are inclusive for finding related evidence. A window never asserts continuous presence. Overlapping windows are ordered by their lower bounds for browsing only.
- Dates follow the narration, with years supplied from campaign context and no calendar conversion. Record inferred days or windows in `dateNote` and inferred locations in `placeNote`. For example, [the Tarsus passage](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=9067s) dates the battle and describes the surrender the following morning. The second date is derived. A solid pin still represents a claim in the documentary.
- Distinguish people from their armies, intended destinations and namesakes. For example, the [majority of the army reaching Nicaea](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=7436s) leaves individual arrivals unresolved. The [decision to return to Constantinople](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=6142s) gives no arrival date for Peter.
- A second account should retain its own citation and dating, including any disagreements.

### Personal shields

The [shield designs](src/badges.ts) use modern monograms and colours. No personal arms were verified for these campaign dates. Later attributions can be misleading, as discussed by Adrian Ailes in [The Origins of the Royal Arms of England](https://www.reading.ac.uk/gcms/-/media/project/functions/research/graduate-centre-for-medieval-studies/documents/rms1982monograph-a-ailes-the-origins-of-the-royal-arms-of-england.pdf#page=16).

Rim colours are editorial groupings based on the roles described in the transcript. They distinguish crusading participants, the papacy (including its legate Adhemar), Byzantium, the Sultanate of Rum, and the forces of Edessa, Antioch and Mosul under Thoros, Yaghi Siyan and Kerbogha respectively. These broad categories do not track every alliance or change of command. Shield offsets are for readability only. The dot at the end of the connector marks the approximate site.

### Estimated travel, paths and last known positions

The optional layers use the same observations and city coordinates. [Date filtering](src/evidence.ts) includes the selected episode and earlier entries known by the start of the selection. An uncertain window becomes eligible at its upper bound and a month-only entry from the following month. Choosing a window or month explicitly shows that episode.

The [animation](src/travel.ts) derives a separate schedule for each person from consecutive observations. It normally starts a leg when the first report becomes eligible and ends it on the last possible day of the next report. The `timing` table gives illustrative departures and arrivals for selected legs, keyed by person and starting observation date. These are editorial choices for playback. For instance, several travellers share an assumed arrival at Antioch on 20 October 1097. No additional observations are implied.

Between departure and arrival, the shield moves at constant speed along the [short great-circle arc](src/routes.ts). Paths extend only to the current position. Repeated places and early arrivals imply an estimated stay until the next report. There is no interpolation before a delayed departure or beyond the last report. Selecting an entire month or window directly disables interpolation for that selection. The original dates, notes and video references are preserved.

Last known positions retain the original date and video reference. The `deathsBy` entries stop the display of earlier positions after a reported death, while keeping the itinerary. The dates give upper bounds from the narration. In particular, [Thoros](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=9282s) died during March 1098, [Yaghi Siyan](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=11236s) by the account of 5 June 1098, and [Peter Bartholomew](https://www.youtube.com/watch?v=kxfP_BSnmyw&t=13776s) before the departure in the first week of May 1099. These bounds are editorial and should be revised as more evidence becomes available.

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
