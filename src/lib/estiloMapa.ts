// Estilo do mapa do Journal B: vetorial, com ruas legíveis e prédios em 3D. Dia (papel, o padrão) e noite (tinta).
// Dados: OpenStreetMap servido pelo OpenFreeMap (gratuito, sem chave).
// Para trocar de fornecedor (ex.: Mapbox), defina VITE_MAP_STYLE_URL com a URL do estilo.
import type { Map as MapaGL, StyleSpecification } from 'maplibre-gl';
import type { Tema } from './tema';

const NOITE = {
  fundo: '#0E0E0D',
  quadra: '#131312',
  parque: '#14201A',
  agua: '#0F1A1C',
  aguaLinha: '#1A2B2E',
  predio: '#1A1A18',
  predio3d: '#22211E',
  ruaMenor: '#262522',
  ruaMedia: '#36342F',
  ruaGrande: '#4A4740',
  ruaRapida: '#6B675F',
  contorno: '#070707',
  trilho: '#2A2926',
  texto: '#9A958A',
  textoForte: '#E9E5DB',
  halo: '#0E0E0D',
  aguaTexto: '#5E8C8C',
  bairroTexto: '#7A756B',
};
const DIA: typeof NOITE = {
  fundo: '#F4F1EA',
  quadra: '#EEEAE1',
  parque: '#DDE6D3',
  agua: '#D3E0E0',
  aguaLinha: '#B9CFCF',
  predio: '#E4DFD3',
  predio3d: '#D8D2C4',
  ruaMenor: '#FFFDF8',
  ruaMedia: '#FFFDF8',
  ruaGrande: '#E2DBCB',
  ruaRapida: '#CFC6B2',
  contorno: '#DCD6C8',
  trilho: '#BDB7AA',
  texto: '#55524B',
  textoForte: '#0B0B0B',
  halo: '#F7F4EE',
  aguaTexto: '#3E7474',
  bairroTexto: '#6B675F',
};

const larg = (min: number, max: number) => ['interpolate', ['exponential', 1.4], ['zoom'], 10, min, 18, max];

const rua = (id: string, classes: string[], cor: string, min: number, max: number, minzoom = 0) => ({
  id, type: 'line' as const, source: 'omt', 'source-layer': 'transportation', minzoom,
  filter: ['all', ['match', ['get', 'class'], classes, true, false], ['!=', ['get', 'brunnel'], 'tunnel']],
  layout: { 'line-cap': 'round' as const, 'line-join': 'round' as const },
  paint: { 'line-color': cor, 'line-width': larg(min, max) },
});

export const estiloCelus = (tema: Tema): StyleSpecification => { const C = tema === 'claro' ? DIA : NOITE; return {
  version: 8,
  name: tema === 'claro' ? 'Journal B Dia' : 'Journal B Noite',
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenStreetMap · OpenFreeMap' } },
  layers: [
    { id: 'fundo', type: 'background', paint: { 'background-color': C.fundo } },
    { id: 'uso', type: 'fill', source: 'omt', 'source-layer': 'landuse', paint: { 'fill-color': C.quadra } },
    { id: 'parque', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': C.parque } },
    { id: 'verde', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false], paint: { 'fill-color': C.parque, 'fill-opacity': 0.8 } },
    { id: 'agua', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': C.agua } },
    { id: 'rio', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': C.aguaLinha, 'line-width': 1.2 } },
    { id: 'predio', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 14, maxzoom: 15.5, paint: { 'fill-color': C.predio } },
    rua('rua-servico', ['service', 'track'], C.ruaMenor, 0.4, 6, 14),
    rua('rua-menor', ['minor'], C.ruaMenor, 0.6, 12, 12),
    rua('rua-media', ['secondary', 'tertiary'], C.ruaMedia, 0.8, 16, 9),
    rua('rua-grande', ['primary', 'trunk'], C.ruaGrande, 1, 20, 7),
    rua('rua-rapida', ['motorway'], C.ruaRapida, 1.2, 22, 5),
    { id: 'trilho', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 12, filter: ['match', ['get', 'class'], ['rail', 'transit'], true, false], paint: { 'line-color': C.trilho, 'line-width': 1.2, 'line-dasharray': [3, 3] } },
    {
      id: 'predio-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 15,
      paint: { 'fill-extrusion-color': C.predio3d, 'fill-extrusion-height': ['get', 'render_height'], 'fill-extrusion-base': ['get', 'render_min_height'], 'fill-extrusion-opacity': 0.85 },
    },
    {
      id: 'nome-rua', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14,
      layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 11 },
      paint: { 'text-color': C.texto, 'text-halo-color': C.halo, 'text-halo-width': 1.4 },
    },
    {
      id: 'nome-agua', type: 'symbol', source: 'omt', 'source-layer': 'water_name',
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Italic'], 'text-size': 12 },
      paint: { 'text-color': C.aguaTexto, 'text-halo-color': C.halo, 'text-halo-width': 1 },
    },
    {
      id: 'bairro', type: 'symbol', source: 'omt', 'source-layer': 'place', minzoom: 11,
      filter: ['match', ['get', 'class'], ['suburb', 'neighbourhood', 'quarter'], true, false],
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 11, 'text-transform': 'uppercase', 'text-letter-spacing': 0.12 },
      paint: { 'text-color': C.bairroTexto, 'text-halo-color': C.halo, 'text-halo-width': 1.2 },
    },
    {
      id: 'cidade', type: 'symbol', source: 'omt', 'source-layer': 'place', maxzoom: 12,
      filter: ['match', ['get', 'class'], ['city', 'town'], true, false],
      layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 14 },
      paint: { 'text-color': C.textoForte, 'text-halo-color': C.halo, 'text-halo-width': 1.4 },
    },
  ],
} as unknown as StyleSpecification; };

/** Troca as cores de um mapa já aberto, sem recarregar (mantém pins, raio e posição). */
export function aplicarTemaMapa(m: MapaGL, tema: Tema) {
  for (const camada of estiloCelus(tema).layers) {
    if (!m.getLayer(camada.id) || !('paint' in camada) || !camada.paint) continue;
    for (const [prop, valor] of Object.entries(camada.paint)) (m.setPaintProperty as (id: string, p: string, v: unknown) => void).call(m, camada.id, prop, valor);
  }
}
