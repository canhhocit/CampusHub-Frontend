import * as maplibregl from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';

// The worker must be emitted by Vite instead of resolving relative to its dependency cache.
maplibregl.setWorkerUrl(workerUrl);
export { maplibregl };
