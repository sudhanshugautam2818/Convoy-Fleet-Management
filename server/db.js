'use strict';

const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function createDatabase(dbPath = process.env.DB_PATH || path.join(__dirname, 'convoy.sqlite')) {
  if (dbPath !== ':memory:') {
    dbPath = path.resolve(dbPath);
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY, username TEXT NOT NULL UNIQUE, passwordHash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('officer','mechanic','driver'))
    );
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY, regNo TEXT NOT NULL UNIQUE, type TEXT NOT NULL, make TEXT NOT NULL,
      odometer REAL NOT NULL CHECK(odometer >= 0), status TEXT NOT NULL DEFAULT 'available'
        CHECK(status IN ('available','in_service','on_trip')),
      lastServiceOdo REAL NOT NULL DEFAULT 0, lastServiceDate TEXT NOT NULL DEFAULT '2000-01-01'
    );
    CREATE TABLE IF NOT EXISTS trips (
      id INTEGER PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id), vehicleId INTEGER NOT NULL REFERENCES vehicles(id),
      fromPlace TEXT NOT NULL, toPlace TEXT NOT NULL, startOdo REAL NOT NULL, endOdo REAL,
      date TEXT NOT NULL, closedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS service_jobs (
      id INTEGER PRIMARY KEY, vehicleId INTEGER NOT NULL REFERENCES vehicles(id), kind TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','complete')),
      cost REAL, createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, completedAt TEXT
    );
    CREATE TABLE IF NOT EXISTS fuel (
      id INTEGER PRIMARY KEY, vehicleId INTEGER NOT NULL REFERENCES vehicles(id), litres REAL NOT NULL CHECK(litres > 0),
      cost REAL NOT NULL CHECK(cost >= 0), odometer REAL NOT NULL CHECK(odometer >= 0), date TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit (
      id INTEGER PRIMARY KEY, userId INTEGER REFERENCES users(id), username TEXT NOT NULL, action TEXT NOT NULL,
      entity TEXT NOT NULL, entityId INTEGER, details TEXT NOT NULL, createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit
      BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
    CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit
      BEGIN SELECT RAISE(ABORT, 'audit log is append-only'); END;
  `);
  return db;
}

module.exports = { createDatabase };
