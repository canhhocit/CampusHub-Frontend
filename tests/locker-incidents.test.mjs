import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axiosInstance } from '../src/api/axios.ts';
import { createLockerIncident, getLockerIncidents, resolveLockerIncident } from '../src/api/lockerIncidents.ts';

test('locker incident API uses the admin endpoints and request bodies from the backend contract', async () => {
  const original = axiosInstance.defaults.adapter;
  const calls = [];
  axiosInstance.defaults.adapter = async (config) => {
    calls.push({ method: config.method, url: config.url, params: config.params, data: config.data ? JSON.parse(config.data) : undefined });
    return { status: 200, statusText: 'OK', headers: {}, config, data: config.method === 'get' ? { content: [], number: 0, size: 10, totalElements: 0, totalPages: 0, first: true, last: true } : { id: 7 } };
  };
  try {
    await getLockerIncidents({ lockerId: 4, status: 'OPEN', page: 2, size: 10 });
    await createLockerIncident({ lockerId: 4, compartmentId: 9, type: 'DOOR_JAM', severity: 'HIGH', note: 'Cửa không mở được.' });
    await resolveLockerIncident(7, { resolutionNote: 'Đã bàn giao ca trực tiếp theo dõi.' });
    assert.deepEqual(calls, [
      { method: 'get', url: '/api/v1/admin/locker-incidents', params: { lockerId: 4, status: 'OPEN', page: 2, size: 10 }, data: undefined },
      { method: 'post', url: '/api/v1/admin/locker-incidents', params: undefined, data: { lockerId: 4, compartmentId: 9, type: 'DOOR_JAM', severity: 'HIGH', note: 'Cửa không mở được.' } },
      { method: 'patch', url: '/api/v1/admin/locker-incidents/7/resolve', params: undefined, data: { resolutionNote: 'Đã bàn giao ca trực tiếp theo dõi.' } },
    ]);
  } finally { axiosInstance.defaults.adapter = original; }
});

test('locker detail integrates a locker-scoped incident section with real compartments', () => {
  const detail = readFileSync(new URL('../src/pages/admin/lockers/LockerDetail.tsx', import.meta.url), 'utf8');
  const section = readFileSync(new URL('../src/components/admin/lockers/LockerIncidentSection.tsx', import.meta.url), 'utf8');
  assert.match(detail, /<LockerIncidentSection lockerId=\{locker\.id\} compartments=\{locker\.compartments\}/);
  assert.match(section, /getLockerIncidents\(\{ lockerId, status, page, size: 10 \}\)/);
  assert.match(section, /resolutionNote/);
  assert.match(section, /Không tự động thay đổi trạng thái tủ hoặc ngăn/);
  assert.match(section, /min-h-11/);
});
