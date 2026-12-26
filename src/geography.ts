import type { StyleSpecification } from 'maplibre-gl'

// Lines of longitude and latitude at 15-degree intervals.
const grid: number[][][] = []
for (let lng = -180; lng < 180; lng += 15) grid.push([[lng, -85], [lng, 85]])
for (let lat = -75; lat <= 75; lat += 15) grid.push([[-180, lat], [180, lat]])

export const geography: StyleSpecification = {
  version: 8,
  projection: { type: 'mercator' },
  sky: {
    'sky-color': 'transparent',
    'horizon-color': 'transparent',
    'fog-color': 'transparent',
    'atmosphere-blend': 0.4,
  },
  sources: {
    journeys: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    territories: { type: 'geojson', data: '/data/1096/territories.geojson' },
    relief: {
      type: 'raster',
      tiles: [location.origin + '/data/relief/{z}/{x}/{y}.webp'],
      tileSize: 512, // 1024px tiles at 2× resolution
      maxzoom: 3,
    },
    lakes: { type: 'geojson', data: '/data/lakes.geojson' },
    grid: { type: 'geojson', data: { type: 'MultiLineString', coordinates: grid } },
  },
  layers: [
    { id: 'ocean', type: 'background', paint: { 'background-color': '#285679' } },
    {
      id: 'relief', type: 'raster', source: 'relief',
      paint: { 'raster-contrast': 0.08, 'raster-brightness-max': 0.89, 'raster-saturation': 0.08 },
    },
    { id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': '#5489ac' } },
    {
      id: 'grid', type: 'line', source: 'grid',
      paint: { 'line-width': 0.8, 'line-color': '#fff8de', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 2, 0.22, 4, 0] },
    },
    {
      id: 'territories', type: 'fill', source: 'territories',
      paint: { 'fill-color': ['get', 'colour'], 'fill-opacity': 0.67 },
    },
    {
      id: 'frontiers', type: 'line', source: 'territories',
      layout: { 'line-join': 'round' },
      paint: {
        'line-color': '#4e3929', 'line-opacity': 0.75,
        'line-width': ['interpolate', ['linear'], ['zoom'], 2, 0.6, 4, 1.35, 7, 2.25],
      },
    },
    {
      id: 'paths', type: 'line', source: 'journeys',
      filter: ['==', ['get', 'selected'], false],
      layout: { 'line-cap': 'round' },
      paint: {
        'line-color': '#11284e', 'line-width': 3, 'line-dasharray': [0.1, 2.1],
        'line-opacity': ['case', ['get', 'dim'], 0.3, 0.9],
      },
    },
    {
      id: 'highlighted-path', type: 'line', source: 'journeys',
      filter: ['==', ['get', 'selected'], true],
      layout: { 'line-cap': 'round' },
      paint: { 'line-color': '#a31439', 'line-width': 5, 'line-dasharray': [0.1, 1.8] },
    },
    {
      id: 'stops', type: 'circle', source: 'journeys',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: { 'circle-color': '#a31439', 'circle-radius': 5, 'circle-stroke-color': '#fff3d8', 'circle-stroke-width': 2 },
    },
  ],
}
