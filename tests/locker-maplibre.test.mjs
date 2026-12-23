import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readSource = (relativePath) => readFileSync(new URL(relativePath, import.meta.url), 'utf8');
const lockerMap = readSource('../src/components/admin/lockers/LockerMap.tsx');
const locationPicker = readSource('../src/components/admin/lockers/LockerLocationPicker.tsx');

test('LockerMap renders locker text in a DOM popup instead of HTML strings', () => {
  assert.match(lockerMap, /\.setDOMContent\(popupContent\)/);
  for (const [node, field] of [['code', 'code'], ['name', 'name'], ['location', 'location']]) {
    assert.match(lockerMap, new RegExp(`${node}\\.textContent\\s*=\\s*locker\\.${field}`));
  }
  assert.doesNotMatch(lockerMap, /\.setHTML\s*\(/);

  const markerHtml = lockerMap.match(/\.innerHTML\s*=\s*`([\s\S]*?)`/);
  assert.ok(markerHtml, 'marker should use its static SVG/template markup');
  assert.doesNotMatch(markerHtml[1], /\$\{\s*locker\.(?:code|name|location)\b/);
});

test('LockerMap toggles between 3D and 2D pitch using MapLibre easeTo', () => {
  assert.match(lockerMap, /onClick=\{handleToggleTilt\}/);
  assert.match(lockerMap, /is3DTilt\s*\?\s*'Góc 3D'\s*:\s*'Góc 2D'/);
  assert.match(lockerMap, /mapInstanceRef\.current\?\.easeTo\(\{[\s\S]*?pitch:\s*next\s*\?\s*45\s*:\s*0/);
});

test('LockerMap no longer imports Leaflet', () => {
  assert.doesNotMatch(lockerMap, /from\s+['"]leaflet(?:\/[^'"]*)?['"]/i);
});

test('LockerLocationPicker reports failed Photon HTTP and network requests to the UI', () => {
  assert.match(locationPicker, /if\s*\(!res\.ok\)\s*\{\s*throw new Error/);
  assert.match(
    locationPicker,
    /catch\s*\{\s*setSearchResults\(\[\]\);\s*setShowResults\(false\);\s*setSearchError\('Không thể tìm địa chỉ lúc này\. Vui lòng thử lại\.'\);/
  );
  assert.match(locationPicker, /role="status"[\s\S]*?aria-live="polite"/);
  assert.doesNotMatch(locationPicker, /console\.error/);
});

test('LockerLocationPicker shows a friendly message when Photon returns no matches', () => {
  assert.match(
    locationPicker,
    /if\s*\(formatted\.length === 0\)\s*\{\s*setSearchError\('Không tìm thấy địa chỉ phù hợp\.'\);/
  );
  assert.match(locationPicker, /searchError\s*&&\s*\([\s\S]*?\{searchError\}/);
});

test('LockerLocationPicker renders geocoding results as text and no longer imports Leaflet', () => {
  assert.match(locationPicker, /<span className="line-clamp-2">\{item\.display_name\}<\/span>/);
  assert.doesNotMatch(locationPicker, /\.setHTML\s*\(/);
  assert.doesNotMatch(locationPicker, /from\s+['"]leaflet(?:\/[^'"]*)?['"]/i);

  const markerHtml = locationPicker.match(/\.innerHTML\s*=\s*`([\s\S]*?)`/);
  assert.ok(markerHtml, 'map marker should use static SVG/template markup');
  assert.doesNotMatch(markerHtml[1], /\$\{\s*(?:searchQuery|item|props|data|f)\b/);
});
