# History Map

An interactive map of Europe and the eastern Mediterranean in 1096 built with React, TypeScript, Vite and MapLibre GL JS. See the [design brief](history-map-browser-design.md) and [data sources and credits](SOURCES.md).

Use Node.js 24 and npm to run the local server.

```sh
npm ci
npm run dev
```

Open the address Vite prints in a WebGL 2 browser. The map opens in the First Crusade period. Toggle borders and cities independently, then click a territory or city for details. Names are selectable HTML text. Zoom in to reveal more cities. Drag to pan the map or rotate the globe and scroll or pinch to zoom. The flat view uses Web Mercator. Reset returns to the starting extent of the active view.

The map data and fonts are served locally. No API key, database or separate tile service is needed. Run `npm run build` to type-check and build the static site in `dist/`, then `npm run preview` to serve that build locally.

## Following people, 1095–1099

Turn on **People** in the footer. Pick a recorded date, step between observations with the arrows, or use the calendar to check a particular day. Changing the date keeps the map centre and zoom fixed, even if the next stop is off screen. Choose a name to see that person's recorded stops. Select **All people** to see who else appears on the same date. A timestamp opens the relevant passage on YouTube.

Each person has a coloured shield with initials that match their entry in the panel. Hover over a shield or name to identify the person, place and date. Click a shield to find the corresponding entry, then choose the name to follow that person. Shields spread out around nearby sites. Follow the thin line to the location dot. A dashed line indicates uncertainty. The key at the foot of the panel explains rim colours.

Try **10 August 1099** for two groups at different places, or **28 June 1098** for several people at Antioch. The latter date also links to a meeting reported only as occurring in June. Borders stay at 1096.

Two options in the People panel are off by default. With either enabled, selecting a person keeps the current date.

- **Paths** draws dotted great-circle arcs between successive recorded places up to the selected date. Choose a person to highlight their path in red. These connections can cross water or mountains and do not establish how someone travelled.
- **Last known** shows a shield with a blue clock for each person with an earlier observation and no entry for the selection. Select a name to see the place and date on the map. For example, Robert of Flanders appears at Jerusalem on 9 August 1099. On 10 August his marker still shows the 9 August report. His path reaches Ascalon on 12 August.

The [sample observations](src/first-crusade.json) are provisional. See [how they were extracted](SOURCES.md#people-and-dates) before extending them. Run `node --test scripts/test-*.mjs` to check the data, date filtering and shield layout. With the local transcript present, the tests also verify the timestamp references.

## Editing the 1096 snapshot

[City points](public/data/1096/cities.geojson) pair each name with `[longitude, latitude]`. [Territory shapes](public/data/1096/territories.geojson) and [realm label points](public/data/1096/labels.geojson) are separate. MapLibre positions HTML labels as you navigate. The bitmap tiles contain physical geography only.

To keep changes reproducible, edit the [selection files](scripts/data) and follow the [rebuild instructions](SOURCES.md#rebuild-the-snapshot). The importer writes the GeoJSON files. No terrain regeneration is needed.

Run `python3 scripts/test_1096.py` to check the published city coordinates, attribution fields, territory dates and label references.
