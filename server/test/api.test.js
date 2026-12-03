'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createApp } = require('../app');
const { createDatabase } = require('../db');

let app, db, tokens, vehicleId;
const secret = 'test-secret-that-is-at-least-thirty-two-characters-long';

before(() => {
  db = createDatabase(':memory:');
  const insert = db.prepare('INSERT INTO users(username,passwordHash,role) VALUES(?,?,?)');
  const hash = bcrypt.hashSync('pass1234', 4);
  const ids = {};
  for (const [name, role] of [['officer1','officer'],['mech1','mechanic'],['driver1','driver'],['driver2','driver']]) ids[name] = Number(insert.run(name,hash,role).lastInsertRowid);
  vehicleId = Number(db.prepare("INSERT INTO vehicles(regNo,type,make,odometer,status,lastServiceOdo,lastServiceDate) VALUES('TST-1','Van','Test',1000,'available',1000,date('now'))").run().lastInsertRowid);
  app = createApp({ db, jwtSecret: secret });
  tokens = {};
});

after(() => db.close());

async function login(username = 'driver1', password = 'pass1234') {
  const res = await request(app).post('/api/auth/login').send({ username, password });
  return res;
}
const auth = (name) => ({ Authorization: `Bearer ${tokens[name]}` });

test('login, /me, and authentication failures', async () => {
  const health = await request(app).get('/api/health');
  assert.equal(health.status,200);
  assert.deepEqual(health.body,{status:'ok'});
  const denied = await login('driver1','wrong');
  assert.equal(denied.status,401);
  assert.equal(denied.body.error,'Invalid username or password');
  const signed = await Promise.all(['officer1','mech1','driver1','driver2'].map(async name => {
    const res = await login(name);
    assert.equal(res.status,200);
    assert.ok(res.body.token);
    tokens[name] = res.body.token;
  }));
  assert.equal(signed.length,4);
  const noAuth = await request(app).get('/api/me');
  assert.equal(noAuth.status,401);
  assert.equal(noAuth.body.error,'Authentication required');
  const me = await request(app).get('/api/me').set(auth('driver1'));
  assert.equal(me.status,200);
  assert.equal(me.body.user.role,'driver');
});

test('role access boundaries and officer vehicle creation', async () => {
  let res = await request(app).post('/api/vehicles').set(auth('driver1')).send({regNo:'NEW-1',type:'Van',make:'Test',odometer:0});
  assert.equal(res.status,403);
  res = await request(app).get('/api/audit').set(auth('mech1'));
  assert.equal(res.status,403);
  res = await request(app).post('/api/service-jobs').set(auth('driver1')).send({vehicleId,kind:'Oil'});
  assert.equal(res.status,403);
  res = await request(app).post('/api/vehicles').set(auth('officer1')).send({regNo:'NEW-1',type:'Van',make:'Test',odometer:0});
  assert.equal(res.status,201);
  assert.equal(res.body.regNo,'NEW-1');
  res = await request(app).post('/api/vehicles').set(auth('officer1')).send({regNo:'NEW-1',type:'Van',make:'Test',odometer:0});
  assert.equal(res.status,409);
});

test('trip constraints return 400 for backwards odometer and 409 for an unavailable vehicle', async () => {
  let res = await request(app).post('/api/trips').set(auth('driver1')).send({vehicleId,from:'A',to:'B',startOdo:900,endOdo:1100,date:'2026-11-30'});
  assert.equal(res.status,400);
  assert.match(res.body.error,/backwards/);
  res = await request(app).post('/api/trips').set(auth('driver1')).send({vehicleId,from:'A',to:'B',startOdo:1000,endOdo:1200,date:'2026-11-30'});
  assert.equal(res.status,201);
  const trips = await request(app).get('/api/trips').set(auth('driver1'));
  assert.equal(trips.body[0].from,'A');
  assert.equal(trips.body[0].to,'B');
  assert.equal(trips.body[0].driver,'driver1');
  assert.equal(trips.body[0].status,'Completed');
  const otherVehicle = Number(db.prepare("INSERT INTO vehicles(regNo,type,make,odometer,status) VALUES('TST-2','Truck','Test',500,'in_service')").run().lastInsertRowid);
  res = await request(app).post('/api/trips').set(auth('driver2')).send({vehicleId:otherVehicle,from:'A',to:'B',startOdo:500,endOdo:600,date:'2026-11-30'});
  assert.equal(res.status,409);
});

test('health and unknown API responses do not require a session but protected resources do', async () => {
  const unknown = await request(app).get('/api/not-a-route');
  assert.equal(unknown.status,404);
  assert.deepEqual(unknown.body,{error:'API endpoint not found'});
  const protectedRead = await request(app).get('/api/vehicles');
  assert.equal(protectedRead.status,401);
});

test('service completion keeps a vehicle in service while another job remains open', async () => {
  const another = Number(db.prepare("INSERT INTO vehicles(regNo,type,make,odometer,status) VALUES('TST-4','Van','Test',300,'available')").run().lastInsertRowid);
  const first = await request(app).post('/api/service-jobs').set(auth('mech1')).send({vehicleId:another,kind:'Inspection'});
  const second = await request(app).post('/api/service-jobs').set(auth('mech1')).send({vehicleId:another,kind:'Repair'});
  assert.equal(first.status,201); assert.equal(second.status,201);
  await request(app).post(`/api/service-jobs/${first.body.id}/complete`).set(auth('mech1')).send({cost:25});
  assert.equal(db.prepare('SELECT status FROM vehicles WHERE id=?').get(another).status,'in_service');
  await request(app).post(`/api/service-jobs/${second.body.id}/complete`).set(auth('mech1')).send({cost:50});
  assert.equal(db.prepare('SELECT status FROM vehicles WHERE id=?').get(another).status,'available');
});

test('seed refuses to overwrite a populated database', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'convoy-seed-'));
  const file = path.join(directory, 'records.sqlite');
  const existingDb = createDatabase(file);
  existingDb.prepare("INSERT INTO users(username,passwordHash,role) VALUES('kept-user','hash','officer')").run();
  existingDb.close();
  const result = spawnSync(process.execPath, [path.join(__dirname, '..', 'seed.js')], { env: { ...process.env, DB_PATH: file }, encoding: 'utf8' });
  const verifyDb = createDatabase(file);
  try {
    assert.equal(result.status, 1);
    assert.match(result.stderr, /database already contains records/);
    assert.equal(verifyDb.prepare('SELECT username FROM users').get().username, 'kept-user');
  } finally {
    verifyDb.close(); fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('mechanic completes job, checks invalid cost, and mutations appear in audit', async () => {
  const another = Number(db.prepare("INSERT INTO vehicles(regNo,type,make,odometer,status) VALUES('TST-3','Van','Test',200,'available')").run().lastInsertRowid);
  let res = await request(app).post('/api/service-jobs').set(auth('mech1')).send({vehicleId:another,kind:'Oil change',notes:'Check engine'});
  assert.equal(res.status,201);
  const jobId = res.body.id;
  res = await request(app).post(`/api/service-jobs/${jobId}/complete`).set(auth('mech1')).send({cost:-1});
  assert.equal(res.status,400);
  res = await request(app).post(`/api/service-jobs/${jobId}/complete`).set(auth('mech1')).send({cost:250,notes:'Done'});
  assert.equal(res.status,200);
  assert.equal(res.body.status,'complete');
  res = await request(app).get('/api/audit').set(auth('officer1'));
  assert.equal(res.status,200);
  assert.ok(res.body.some(entry => entry.entity === 'service_job' && entry.action === 'complete'));
  assert.ok(res.body.some(entry => entry.entity === 'vehicle' && entry.action === 'create'));
});

test('fuel, summary, alerts and dashboard endpoints return contract fields', async () => {
  const listed = await request(app).get('/api/vehicles').set(auth('officer1'));
  assert.equal(listed.status,200);
  const vehicle = listed.body.find(v => v.id === vehicleId);
  const fuel = await request(app).post('/api/fuel').set(auth('driver1')).send({vehicleId,litres:40,cost:4000,odometer:1200});
  assert.equal(fuel.status,201);
  const summary = await request(app).get(`/api/vehicles/${vehicleId}/summary`).set(auth('driver1'));
  assert.equal(summary.status,200);
  assert.equal(summary.body.fuelEfficiencyKmPerL,5);
  assert.equal(summary.body.totalCost,4000);
  const alerts = await request(app).get('/api/alerts').set(auth('driver1'));
  assert.equal(alerts.status,200);
  assert.ok(Array.isArray(alerts.body.dueForService));
  assert.ok(Array.isArray(alerts.body.openJobs));
  const dashboard = await request(app).get('/api/dashboard').set(auth('officer1'));
  assert.deepEqual(Object.keys(dashboard.body).sort(),['available','dueForService','inService','onTrip','openJobs'].sort());
  assert.ok(vehicle);
});
