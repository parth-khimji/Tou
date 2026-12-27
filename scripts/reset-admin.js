'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createApp, hashPassword, generatePassword } = require('../server');

const dataDir = path.resolve(process.env.DATA_DIR || path.join(__dirname, '..', 'data'));
const { db } = createApp({ dataDir });
const password = generatePassword();
const admin = db.prepare('SELECT * FROM admins ORDER BY id LIMIT 1').get();
db.exec('BEGIN');
db.prepare('UPDATE admins SET password_hash = ? WHERE id = ?').run(hashPassword(password), admin.id);
db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(admin.id);
db.exec('COMMIT');
const file = path.join(dataDir, 'initial-admin-credentials.txt');
fs.writeFileSync(file, `Username: ${admin.username}\nPassword: ${password}\n`, { mode: 0o600 });
fs.chmodSync(file, 0o600);
db.close();
console.log(`Administrator password reset. New credentials saved to ${file}. Save them securely and delete this file.`);
