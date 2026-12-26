# History Map

An interactive map of Europe and the eastern Mediterranean in 1096 built with React, TypeScript, Vite and MapLibre GL JS. See the [design brief](history-map-browser-design.md) and [data sources and credits](SOURCES.md).

Use Node.js 24 and npm to run the local server.

```sh
npm ci
npm run dev
```

Open the address Vite prints in a WebGL 2 browser. The map opens in the First Crusade period. Toggle borders and cities independently, then click a territory or city for details. Names are selectable HTML text. Zoom in to reveal more cities. Drag to pan the map or rotate the globe and scroll or pinch to zoom. The flat view uses Web Mercator. Reset returns to the starting extent of the active view.

The map data and fonts are served locally. No API key, database or separate tile service is needed. Run `npm run build` to type-check and build the static site in `dist/`, then `npm run preview` to serve that build locally.


## Editing the 1096 snapshot

[City points](public/data/1096/cities.geojson) pair each name with `[longitude, latitude]`. [Territory shapes](public/data/1096/territories.geojson) and [realm label points](public/data/1096/labels.geojson) are separate. MapLibre positions HTML labels as you navigate. The bitmap tiles contain physical geography only.

To keep changes reproducible, edit the [selection files](scripts/data) and follow the [rebuild instructions](SOURCES.md#rebuild-the-snapshot). The importer writes the GeoJSON files. No terrain regeneration is needed.

Run `python3 scripts/test_1096.py` to check the published city coordinates, attribution fields, territory dates and label references.
