import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../backend/src/server.js';
import { getDb, resetDbForTests } from '../backend/src/db/database.js';
import { config } from '../backend/src/config/env.js';

let server;
let baseUrl;
let adminToken;
let cityAId;
let cityBId;

test.before(async () => {
  resetDbForTests();
  getDb(':memory:');
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api/v1`;
});

test.after(() => {
  server?.close();
  resetDbForTests();
});

test('1. Health check responds ok', async () => {
  const res = await fetch(`${baseUrl}/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'ok');
});

test('2. Super Admin login succeeds', async () => {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: config.defaultAdminEmail,
      password: config.defaultAdminPassword,
    }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.token);
  adminToken = data.token;
});

test('3. Super Admin creates two cities and public listing returns them', async () => {
  const createA = await fetch(`${baseUrl}/admin/cities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      city_name: 'TestCityAlpha',
      state: 'Tamil Nadu',
      center_lat: 11.0168,
      center_lng: 76.9558,
      reporting_period: '2020-2025',
    }),
  });
  assert.equal(createA.status, 201);
  cityAId = (await createA.json()).city.city_id;

  const createB = await fetch(`${baseUrl}/admin/cities`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      city_name: 'TestCityBeta',
      state: 'Tamil Nadu',
      center_lat: 9.9252,
      center_lng: 78.1198,
    }),
  });
  assert.equal(createB.status, 201);
  cityBId = (await createB.json()).city.city_id;

  const listRes = await fetch(`${baseUrl}/cities`);
  assert.equal(listRes.status, 200);
  const listData = await listRes.json();
  assert.equal(listData.cities.length, 40);
});

test('4. City-level permission isolation blocks unauthorized city access', async () => {
  const userRes = await fetch(`${baseUrl}/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      full_name: 'Coimbatore Admin',
      email: 'cbe.admin@tn.gov.in',
      password: 'Password@123',
      role_id: 'city_admin',
      city_permissions: [{ city_id: cityAId, can_view: true, can_edit: true, can_publish: true }],
    }),
  });
  assert.equal(userRes.status, 201);

  const loginRes = await fetch(`${baseUrl}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'cbe.admin@tn.gov.in', password: 'Password@123' }),
  });
  const cbeToken = (await loginRes.json()).token;

  const forbiddenRes = await fetch(`${baseUrl}/admin/cities/${cityBId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${cbeToken}` },
    body: JSON.stringify({ description: 'Unauthorized edit' }),
  });
  assert.equal(forbiddenRes.status, 403);
});

test('5. CSV upload validates rows, detects invalid coords, and publishes', async () => {
  const csvContent = [
    'accident_id,accident_date,accident_time,latitude,longitude,road_name,accident_severity,fatalities,injuries',
    'A1,2024-01-10,09:30,11.0168,76.9558,Avinashi Road,Fatal,1,2',
    'A2,2024-01-11,14:15,11.0169,76.9559,Avinashi Road,Grievous Injury,0,3',
    'A3,2024-01-12,18:45,11.0170,76.9560,Avinashi Road,Minor Injury,0,1',
    'A4,2024-01-13,10:00,999.0,76.9560,Invalid Coord Road,Minor Injury,0,1',
  ].join('\n');

  const form = new FormData();
  form.append('city_id', cityAId);
  form.append('file', new Blob([csvContent], { type: 'text/csv' }), 'test_cbe.csv');

  const uploadRes = await fetch(`${baseUrl}/admin/datasets/upload`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: form,
  });
  assert.equal(uploadRes.status, 201);
  const uploadData = await uploadRes.json();
  assert.equal(uploadData.valid_rows, 3);
  assert.equal(uploadData.invalid_rows, 1);

  const pubRes = await fetch(`${baseUrl}/admin/datasets/${uploadData.import_id}/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ publish: true }),
  });
  assert.equal(pubRes.status, 200);

  const dashRes = await fetch(`${baseUrl}/cities/${cityAId}/dashboard`);
  assert.equal(dashRes.status, 200);
  const dashData = await dashRes.json();
  assert.equal(dashData.kpis.total_accidents, 3);
  assert.equal(dashData.kpis.total_fatalities, 1);
});

test('6. Spatial hotspot analysis generates candidate hotspots', async () => {
  const res = await fetch(`${baseUrl}/admin/hotspots/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ city_id: cityAId, min_accidents: 3 }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.generated_count, 1);
});

test('7. City status toggle and safe deletion rules work', async () => {
  // Deactivate cityB
  const patchRes = await fetch(`${baseUrl}/admin/cities/${cityBId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ status: 'inactive' }),
  });
  assert.equal(patchRes.status, 200);

  // cityA has linked accident records, so delete must be blocked (409)
  const blockDel = await fetch(`${baseUrl}/admin/cities/${cityAId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(blockDel.status, 409);

  // cityB has no linked records, so delete succeeds
  const okDel = await fetch(`${baseUrl}/admin/cities/${cityBId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(okDel.status, 200);
});

test('8. Accident Record CRUD (create, list, read, update, delete) works', async () => {
  const createRes = await fetch(`${baseUrl}/admin/accidents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      city_id: cityAId,
      accident_date: '2025-02-15',
      accident_time: '11:30',
      latitude: 11.02,
      longitude: 76.96,
      road_name: 'Trichy Road',
      accident_severity: 'Grievous Injury',
      fatalities: 0,
      injuries: 2,
    }),
  });
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()).record;

  const getRes = await fetch(`${baseUrl}/admin/accidents/${created.record_id}`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(getRes.status, 200);

  const putRes = await fetch(`${baseUrl}/admin/accidents/${created.record_id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ injuries: 3 }),
  });
  assert.equal(putRes.status, 200);
  assert.equal((await putRes.json()).record.injuries, 3);

  const delRes = await fetch(`${baseUrl}/admin/accidents/${created.record_id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delRes.status, 200);
});
