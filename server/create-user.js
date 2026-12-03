'use strict';

const bcrypt = require('bcryptjs');
const { createDatabase } = require('./db');

const { USERNAME, USER_PASSWORD, USER_ROLE } = process.env;
if (!USERNAME || !USER_PASSWORD || !['officer', 'mechanic', 'driver'].includes(USER_ROLE)) {
  console.error('Set USERNAME, USER_PASSWORD, and USER_ROLE (officer, mechanic, or driver).');
  process.exit(1);
}
if (USERNAME.trim().length < 3 || USERNAME.length > 64 || USER_PASSWORD.length < 12 || USER_PASSWORD.length > 128) {
  console.error('Username must be 3–64 characters and password 12–128 characters.');
  process.exit(1);
}

const db = createDatabase();
try {
  const hash = bcrypt.hashSync(USER_PASSWORD, 12);
  db.prepare('INSERT INTO users(username,passwordHash,role) VALUES(?,?,?)').run(USERNAME.trim(), hash, USER_ROLE);
  console.log(`Created ${USER_ROLE} account ${USERNAME.trim()}.`);
} catch (error) {
  console.error(String(error.message).includes('UNIQUE') ? 'That username already exists.' : 'Could not create account.');
  process.exitCode = 1;
} finally {
  db.close();
}
