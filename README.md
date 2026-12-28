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

Turn on **People** in the footer. Choose a recorded date from the menu or use the calendar for any day from 1 January 1095 to 31 December 1099. The skip buttons move between recorded episodes for the selected person or everyone. For calendar steps, select **Day**, **Week**, **Month** or **Year** and use the arrows on either side. Shorter months stop at their last day.

Play forwards or backwards at 1, 3, 7, 14, 30, 90, 180 or 365 days per second. Change speed during playback or pause to inspect a position. Choosing a date or stepping pauses playback. The clock also stops at either limit or when the tab is hidden. Date changes keep the camera fixed, even if someone goes off screen. Borders stay at 1096.

Try following **Tancred** from **22 September 1097** with **Paths** on. At 7 days per second his shield travels from Tarsus to Antioch in four seconds. Select **All people** to see the other journeys. A timestamp opens the relevant passage on YouTube.

Hover over a shield or name to identify the person, place and date. Click a shield to find its panel entry, then choose the name to follow that person. Other people remain visible with slightly dimmer shields. Click a dimmed shield to follow that person instead.

Shields spread out around nearby sites. Follow the thin line to the location dot. A dashed line indicates uncertainty. The key at the foot of the panel explains rim colours.

- **Estimates** is on by default. Gold diamonds mark assumed travel and stays between reports. The panel shows estimated routes and travel dates. Turn this off to restrict positions to reports.
- **Paths** draws dotted great-circle arcs up to the current position. Choose a person to highlight their path in red. These connections can cross water or mountains.
- **Last known** shows an earlier report with a blue clock when a person has no current position. On 10 August 1099, for example, Robert of Flanders is estimated to be travelling to Ascalon. Turn off **Estimates** and enable **Last known** to see his 9 August report from Jerusalem instead.

The [sample observations](src/first-crusade.json) are provisional. See [how they were extracted](SOURCES.md#people-and-dates) before extending them. Run `node --test scripts/test-*.mjs` to check the data, date filtering and shield layout. With the local transcript present, the tests also verify the timestamp references.

## Editing the 1096 snapshot

[City points](public/data/1096/cities.geojson) pair each name with `[longitude, latitude]`. [Territory shapes](public/data/1096/territories.geojson) and [realm label points](public/data/1096/labels.geojson) are separate. MapLibre positions HTML labels as you navigate. The bitmap tiles contain physical geography only.

To keep changes reproducible, edit the [selection files](scripts/data) and follow the [rebuild instructions](SOURCES.md#rebuild-the-snapshot). The importer writes the GeoJSON files. No terrain regeneration is needed.

Run `python3 scripts/test_1096.py` to check the published city coordinates, attribution fields, territory dates and label references.
