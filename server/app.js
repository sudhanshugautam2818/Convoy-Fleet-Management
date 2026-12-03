'use strict';

const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { createDatabase } = require('./db');

const SECRET = process.env.JWT_SECRET;
const roles = { officer: ['officer'], mechanic: ['officer', 'mechanic'], driver: ['driver'] };
const today = () => new Date().toISOString().slice(0, 10);
const fail = (res, status, error) => res.status(status).json({ error });
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const validDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
  && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;

function createApp({ db = createDatabase(), jwtSecret = SECRET } = {}) {
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters');
  }
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.set('X-Frame-Options', 'DENY');
    res.set('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");
    res.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });
  app.use(express.json({ limit: '32kb' }));
  app.locals.db = db;
  const stmt = (sql, ...args) => db.prepare(sql).all(...args);
  const one = (sql, ...args) => db.prepare(sql).get(...args);
  const run = (sql, ...args) => db.prepare(sql).run(...args);
  const audit = (user, action, entity, entityId, details = {}) => run(
    'INSERT INTO audit(userId, username, action, entity, entityId, details) VALUES(?,?,?,?,?,?)',
    user.id, user.username, action, entity, entityId ?? null, JSON.stringify(details));

  function auth(req, res, next) {
    const token = (req.headers.authorization || '').match(/^Bearer\s+(.+)$/i)?.[1];
    if (!token) return fail(res, 401, 'Authentication required');
    try {
      const payload = jwt.verify(token, jwtSecret);
      const user = one('SELECT id, username, role FROM users WHERE id = ?', payload.sub);
      if (!user) return fail(res, 401, 'Invalid token');
      req.user = user;
      next();
    } catch { return fail(res, 401, 'Invalid or expired token'); }
  }
  const allow = (...allowed) => (req, res, next) => allowed.includes(req.user.role)
    ? next() : fail(res, 403, 'Forbidden');
  const requireFields = (body, fields) => fields.every((key) => body[key] !== undefined && body[key] !== null && body[key] !== '');
  const validOdo = (v) => isNumber(v) && v >= 0;

  app.get('/api/health', (req, res) => {
    try {
      one('SELECT 1 AS ok');
      res.json({ status: 'ok' });
    } catch {
      fail(res, 503, 'Database unavailable');
    }
  });

  const loginAttempts = new Map();
  app.post('/api/auth/login', (req, res) => {
    const now = Date.now();
    const key = req.ip;
    const recent = (loginAttempts.get(key) || []).filter(at => now - at < 60_000);
    if (recent.length >= 10) return fail(res, 429, 'Too many login attempts. Try again in one minute.');
    recent.push(now); loginAttempts.set(key, recent);
    if (loginAttempts.size > 5000) loginAttempts.delete(loginAttempts.keys().next().value);
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string') return fail(res, 401, 'Invalid username or password');
    const user = one('SELECT * FROM users WHERE username = ?', username || '');
    if (!user || !bcrypt.compareSync(password, user.passwordHash)) return fail(res, 401, 'Invalid username or password');
    loginAttempts.delete(key);
    const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: '12h' });
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  });
  app.get('/api/me', auth, (req, res) => res.json({ user: req.user }));

  app.get('/api/vehicles', auth, (req, res) => {
    res.json(stmt('SELECT id, regNo, type, make, odometer, status FROM vehicles ORDER BY id'));
  });
  app.post('/api/vehicles', auth, allow('officer'), (req, res) => {
    const b = req.body || {};
    if (!requireFields(b, ['regNo','type','make','odometer']) || !validOdo(b.odometer)) return fail(res, 400, 'Invalid vehicle fields');
    try {
      if (![b.regNo,b.type,b.make].every(v => typeof v === 'string' && v.trim()) || (b.status !== undefined && !['available','in_service'].includes(b.status))) return fail(res, 400, 'Invalid vehicle fields');
      const result = run('INSERT INTO vehicles(regNo,type,make,odometer,status) VALUES(?,?,?,?,?)', b.regNo.trim(), b.type.trim(), b.make.trim(), b.odometer, b.status || 'available');
      const vehicle = one('SELECT id,regNo,type,make,odometer,status FROM vehicles WHERE id=?', result.lastInsertRowid);
      audit(req.user, 'create', 'vehicle', vehicle.id, vehicle);
      res.status(201).json(vehicle);
    } catch (e) { if (String(e.message).includes('UNIQUE')) return fail(res, 409, 'Registration number already exists'); throw e; }
  });
  app.patch('/api/vehicles/:id', auth, allow('officer'), (req, res) => {
    const current = one('SELECT * FROM vehicles WHERE id=?', Number(req.params.id));
    if (!current) return fail(res, 404, 'Vehicle not found');
    const b = req.body || {};
    if (b.odometer !== undefined && (!validOdo(b.odometer) || b.odometer < current.odometer)) return fail(res, 400, 'Odometer cannot go backwards');
    if (b.status !== undefined && !['available','in_service','on_trip'].includes(b.status)) return fail(res, 400, 'Invalid status');
    if (b.status === 'available' && one("SELECT id FROM service_jobs WHERE vehicleId=? AND status='open' LIMIT 1", current.id)) return fail(res, 409, 'Vehicle has an open service job');
    if (b.status === 'available' && one('SELECT id FROM trips WHERE vehicleId=? AND closedAt IS NULL LIMIT 1', current.id)) return fail(res, 409, 'Vehicle has an active trip');
    for (const key of ['regNo','type','make']) if (b[key] !== undefined && (typeof b[key] !== 'string' || !b[key].trim())) return fail(res, 400, `Invalid ${key}`);
    const keys = ['regNo','type','make','odometer','status'].filter((k) => b[k] !== undefined);
    if (!keys.length) return fail(res, 400, 'No valid fields supplied');
    try {
      run(`UPDATE vehicles SET ${keys.map(k => `${k}=?`).join(',')} WHERE id=?`, ...keys.map(k => b[k]), current.id);
      const vehicle = one('SELECT id,regNo,type,make,odometer,status FROM vehicles WHERE id=?', current.id);
      audit(req.user, 'update', 'vehicle', current.id, b);
      res.json(vehicle);
    } catch (e) { if (String(e.message).includes('UNIQUE')) return fail(res, 409, 'Registration number already exists'); throw e; }
  });

  app.get('/api/trips', auth, (req, res) => {
    const where = req.user.role === 'driver' ? 'WHERE t.userId=?' : '';
    const args = req.user.role === 'driver' ? [req.user.id] : [];
    res.json(stmt(`SELECT t.*, t.fromPlace AS "from", t.toPlace AS "to", u.username AS driver,
      CASE WHEN t.closedAt IS NULL THEN 'In progress' ELSE 'Completed' END AS status
      FROM trips t JOIN users u ON u.id=t.userId ${where} ORDER BY t.id DESC`, ...args));
  });
  app.post('/api/trips', auth, allow('driver'), (req, res) => {
    const b = req.body || {};
    if (!requireFields(b, ['vehicleId','from','to','startOdo','endOdo','date']) || !validOdo(b.startOdo) || !validOdo(b.endOdo)) return fail(res, 400, 'Invalid trip fields');
    if (b.endOdo < b.startOdo) return fail(res, 400, 'Odometer must not go backwards');
    const vehicle = one('SELECT * FROM vehicles WHERE id=?', Number(b.vehicleId));
    if (!vehicle) return fail(res, 404, 'Vehicle not found');
    if (vehicle.status === 'in_service' || vehicle.status === 'on_trip' || one("SELECT id FROM trips WHERE vehicleId=? AND closedAt IS NULL", vehicle.id)) return fail(res, 409, 'Vehicle is unavailable for a trip');
    if (b.startOdo < vehicle.odometer) return fail(res, 400, 'Odometer must not go backwards');
    if (![b.from,b.to].every(v => typeof v === 'string' && v.trim().length <= 120) || !validDate(b.date)) return fail(res, 400, 'Invalid trip fields');
    const result = run('INSERT INTO trips(userId,vehicleId,fromPlace,toPlace,startOdo,endOdo,date,closedAt) VALUES(?,?,?,?,?,?,?,CURRENT_TIMESTAMP)', req.user.id, vehicle.id, b.from.trim(), b.to.trim(), b.startOdo, b.endOdo, b.date);
    run("UPDATE vehicles SET odometer=?, status='available' WHERE id=?", b.endOdo, vehicle.id);
    const trip = one('SELECT * FROM trips WHERE id=?', result.lastInsertRowid);
    audit(req.user, 'create', 'trip', trip.id, trip);
    res.status(201).json(trip);
  });

  app.get('/api/service-jobs', auth, allow('mechanic','officer'), (req, res) => res.json(stmt('SELECT * FROM service_jobs ORDER BY id DESC')));
  app.post('/api/service-jobs', auth, allow('mechanic','officer'), (req, res) => {
    const b = req.body || {};
    if (!requireFields(b, ['vehicleId','kind'])) return fail(res, 400, 'Invalid service job fields');
    const vehicle = one('SELECT * FROM vehicles WHERE id=?', Number(b.vehicleId));
    if (!vehicle) return fail(res, 404, 'Vehicle not found');
    if (vehicle.status === 'on_trip') return fail(res, 409, 'Vehicle is on a trip');
    if (typeof b.kind !== 'string' || !b.kind.trim()) return fail(res, 400, 'Invalid service job fields');
    if (b.notes !== undefined && typeof b.notes !== 'string') return fail(res, 400, 'Invalid service job notes');
    const result = run('INSERT INTO service_jobs(vehicleId,kind,notes) VALUES(?,?,?)', vehicle.id, b.kind.trim(), typeof b.notes === 'string' ? b.notes.trim() : '');
    run("UPDATE vehicles SET status='in_service' WHERE id=?", vehicle.id);
    const job = one('SELECT * FROM service_jobs WHERE id=?', result.lastInsertRowid);
    audit(req.user, 'create', 'service_job', job.id, job);
    res.status(201).json(job);
  });
  app.post('/api/service-jobs/:id/complete', auth, allow('mechanic','officer'), (req, res) => {
    const job = one('SELECT * FROM service_jobs WHERE id=?', Number(req.params.id));
    if (!job) return fail(res, 404, 'Service job not found');
    if (job.status !== 'open') return fail(res, 409, 'Service job is already complete');
    const { cost, notes } = req.body || {};
    if (!isNumber(cost) || cost < 0) return fail(res, 400, 'Cost must be a non-negative number');
    if (notes !== undefined && typeof notes !== 'string') return fail(res, 400, 'Invalid completion notes');
    run("UPDATE service_jobs SET status='complete',cost=?,notes=CASE WHEN ? IS NULL THEN notes ELSE ? END,completedAt=CURRENT_TIMESTAMP WHERE id=?", cost, notes ?? null, notes ?? null, job.id);
    run("UPDATE vehicles SET status=CASE WHEN EXISTS(SELECT 1 FROM service_jobs WHERE vehicleId=? AND status='open' AND id<>?) THEN 'in_service' ELSE 'available' END,lastServiceOdo=odometer,lastServiceDate=? WHERE id=?", job.vehicleId, job.id, today(), job.vehicleId);
    const completed = one('SELECT * FROM service_jobs WHERE id=?', job.id);
    audit(req.user, 'complete', 'service_job', job.id, { cost, notes: notes ?? job.notes });
    res.json(completed);
  });

  app.get('/api/alerts', auth, (req, res) => {
    const vehicles = stmt('SELECT * FROM vehicles');
    const dueForService = vehicles.filter(v => v.odometer - v.lastServiceOdo >= 5000 || (Date.now() - new Date(v.lastServiceDate).getTime()) > 180 * 86400000)
      .map(v => ({ id:v.id, vehicleId:v.id, regNo:v.regNo, odometer:v.odometer, kind:'Service due', reason: v.odometer-v.lastServiceOdo >= 5000 ? 'odometer' : 'time', detail:`${v.regNo} · ${Math.max(0, v.odometer-v.lastServiceOdo)} km since last service` }));
    res.json({ dueForService, openJobs: stmt("SELECT j.*, v.regNo, 'Open job' AS kind, v.regNo || ' · ' || j.kind AS detail FROM service_jobs j JOIN vehicles v ON v.id=j.vehicleId WHERE j.status='open' ORDER BY j.id") });
  });
  app.get('/api/fuel', auth, (req, res) => res.json(stmt(req.user.role === 'driver'
    ? 'SELECT f.* FROM fuel f JOIN trips t ON t.vehicleId=f.vehicleId WHERE t.userId=? GROUP BY f.id ORDER BY f.id DESC'
    : 'SELECT * FROM fuel ORDER BY id DESC', ...(req.user.role === 'driver' ? [req.user.id] : []))));
  app.post('/api/fuel', auth, allow('officer','driver'), (req, res) => {
    const b = req.body || {};
    if (!requireFields(b, ['vehicleId','litres','cost','odometer']) || !isNumber(b.litres) || b.litres <= 0 || !isNumber(b.cost) || b.cost < 0 || !validOdo(b.odometer)) return fail(res, 400, 'Invalid fuel fields');
    const vehicle = one('SELECT * FROM vehicles WHERE id=?', Number(b.vehicleId));
    if (!vehicle) return fail(res, 404, 'Vehicle not found');
    if (req.user.role === 'driver' && !one('SELECT id FROM trips WHERE userId=? AND vehicleId=?', req.user.id, vehicle.id)) return fail(res, 403, 'Fuel entry must relate to one of your trips');
    if (b.odometer < vehicle.odometer) return fail(res, 400, 'Odometer must not go backwards');
    const date = b.date ?? today();
    if (!validDate(date)) return fail(res, 400, 'Invalid fuel date');
    const result = run('INSERT INTO fuel(vehicleId,litres,cost,odometer,date) VALUES(?,?,?,?,?)', vehicle.id,b.litres,b.cost,b.odometer,date);
    run('UPDATE vehicles SET odometer=? WHERE id=?', b.odometer, vehicle.id);
    const entry = one('SELECT * FROM fuel WHERE id=?', result.lastInsertRowid);
    audit(req.user, 'create', 'fuel', entry.id, entry);
    res.status(201).json(entry);
  });
  app.get('/api/vehicles/:id/summary', auth, (req, res) => {
    const v = one('SELECT * FROM vehicles WHERE id=?', Number(req.params.id));
    if (!v) return fail(res, 404, 'Vehicle not found');
    const trip = one('SELECT COALESCE(SUM(endOdo-startOdo),0) AS km FROM trips WHERE vehicleId=?', v.id);
    const fuel = one('SELECT COALESCE(SUM(litres),0) AS litres, COALESCE(SUM(cost),0) AS fuelCost FROM fuel WHERE vehicleId=?', v.id);
    const jobs = one("SELECT COALESCE(SUM(cost),0) AS serviceCost FROM service_jobs WHERE vehicleId=? AND status='complete'", v.id);
    const km = trip.km;
    res.json({ vehicleId:v.id, regNo:v.regNo, km, fuelLitres:fuel.litres, fuelEfficiencyKmPerL:fuel.litres ? km/fuel.litres : null, fuelCost:fuel.fuelCost, serviceCost:jobs.serviceCost, totalCost:fuel.fuelCost+jobs.serviceCost });
  });

  app.get('/api/dashboard', auth, (req, res) => {
    const vehicles = stmt('SELECT * FROM vehicles');
    res.json({ available:vehicles.filter(v=>v.status==='available').length, onTrip:vehicles.filter(v=>v.status==='on_trip').length,
      inService:vehicles.filter(v=>v.status==='in_service').length,
      dueForService:vehicles.filter(v=>v.odometer-v.lastServiceOdo>=5000 || Date.now()-new Date(v.lastServiceDate).getTime()>180*86400000).length,
      openJobs:one("SELECT COUNT(*) AS count FROM service_jobs WHERE status='open'").count });
  });
  app.get('/api/audit', auth, allow('officer'), (req, res) => res.json(stmt('SELECT * FROM audit ORDER BY id DESC')));

  app.use('/api', (req, res) => fail(res, 404, 'API endpoint not found'));

  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = err.status === 413 ? 413 : err.type === 'entity.parse.failed' ? 400 : 500;
    res.status(status).json({ error: status === 500 ? 'Internal server error' : status === 413 ? 'Request body is too large' : 'Invalid JSON body' });
  });
  return app;
}

module.exports = { createApp };
