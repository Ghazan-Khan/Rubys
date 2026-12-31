#!/usr/bin/env node
/**
 * Securely set the password for an existing Rubys.pk administrator.
 *
 * Recommended (interactive, password input hidden):
 *   npm run admin:set-password
 *
 * Non-interactive server usage:
 *   ADMIN_EMAIL=shop@rubys.pk ADMIN_PASSWORD='a-strong-password' npm run admin:set-password
 *
 * The script updates the existing account only. It never creates a new user,
 * never prints the password, and stores only a scrypt hash. All existing
 * sessions for that account are signed out after the change.
 */
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scryptSync } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { loadEnvFiles } from './load-env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnvFiles(root);
const dbPath = path.resolve(root, process.env.DATABASE_PATH || path.join('data', 'rubys.db'));

function flag(name) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  const value = process.argv[index + 1];
  return value && !value.startsWith('--') ? value : undefined;
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function validatePassword(password) {
  if (password.length < 12) return 'Password must be at least 12 characters long.';
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter.';
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter.';
  if (!/\d/.test(password)) return 'Password must contain a number.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain a symbol.';
  return null;
}

function promptHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      reject(new Error('Cannot prompt without an interactive terminal. Use ADMIN_PASSWORD or --password.'));
      return;
    }
    const stdin = process.stdin;
    const stdout = process.stdout;
    let answer = '';
    stdout.write(question);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener('data', onData);
    };
    const onData = (chunk) => {
      for (const char of chunk) {
        if (char === '\r' || char === '\n' || char === '\u0004') {
          cleanup();
          stdout.write('\n');
          resolve(answer);
          return;
        }
        if (char === '\u0003') {
          cleanup();
          stdout.write('\n');
          process.exit(1);
        }
        if (char === '\u007f' || char === '\b') {
          if (answer.length > 0) {
            answer = answer.slice(0, -1);
            stdout.write('\b \b');
          }
          continue;
        }
        answer += char;
        stdout.write('*');
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  if (!fs.existsSync(dbPath)) {
    console.error(`Database not found: ${dbPath}`);
    process.exit(1);
  }

  const email = (flag('email') || process.env.ADMIN_EMAIL || 'shop@rubys.pk').trim().toLowerCase();
  let password = (flag('password') || process.env.ADMIN_PASSWORD || '').trim();

  if (!password) {
    if (!process.stdin.isTTY) {
      console.error('Set ADMIN_PASSWORD or --password. The password is never stored in plain text.');
      process.exit(1);
    }
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    password = await promptHidden(`New password for ${email} (input hidden): `);
    rl.close();
  }

  const passwordError = validatePassword(password);
  if (passwordError) {
    console.error(passwordError);
    process.exit(1);
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  const existing = db
    .prepare("SELECT id, email, role FROM users WHERE email = ? COLLATE NOCASE AND role IN ('admin', 'manager')")
    .get(email);

  if (!existing) {
    console.error(`No administrator account exists for ${email}.`);
    console.error('Create one with `npm run admin:create` instead.');
    db.close();
    process.exit(1);
  }

  const passwordHash = hashPassword(password);
  db.prepare('UPDATE users SET password_hash = ?, is_active = 1 WHERE id = ?').run(passwordHash, existing.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(existing.id);
  db.close();

  console.log(`Password updated for ${existing.email} (${existing.role}).`);
  console.log('All existing sessions for this account were signed out.');
  console.log('Sign in at /admin/login. Keep the password in a password manager.');
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
