// Urcă pagina minibarului (conținutul lui dist/) în folderul subdomeniului, prin FTP criptat (FTPS) sau SFTP.
//
//   npm run urca -- --test   doar se conectează și arată ce e în folder (nu schimbă nimic)
//   npm run urca             urcă dist/ (întâi `npm run build`)
//
// Datele contului stau în .env.ftp.local (exclus din git; model în .env.ftp.example). Parola nu apare pe ecran și
// nici în lista de procese: ajunge la curl pe intrarea lui standard.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ENV_FILE = '.env.ftp.local';
const DIST = 'dist';
const testOnly = process.argv.includes('--test');

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

// --- Datele contului
if (!existsSync(ENV_FILE)) fail(`Lipsește ${ENV_FILE}. Copiază .env.ftp.example și completează-l.`);
const env = Object.fromEntries(
  readFileSync(ENV_FILE, 'utf8')
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()]),
);
for (const key of ['FTP_HOST', 'FTP_PORT', 'FTP_USER', 'FTP_PASSWORD']) {
  if (!env[key]) fail(`În ${ENV_FILE} lipsește ${key}.`);
}
const host = env.FTP_HOST.replace(/^s?ftps?:\/\//, '').replace(/\/+$/, '');
const port = Number(env.FTP_PORT);
const sftp = port === 22;
const base = `${sftp ? 'sftp' : 'ftp'}://${host}:${port}/`;

// Opțiunile comune, într-un fișier de configurare dat lui curl pe stdin. Ghilimelele și „\” se scapă.
const quote = (value) => `"${String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const common = [
  `user = ${quote(`${env.FTP_USER}:${env.FTP_PASSWORD}`)}`,
  // FTP: doar criptat (TLS). Dacă serverul nu știe TLS, curl se oprește în loc să trimită parola în clar.
  ...(sftp ? ['insecure'] : ['ssl-reqd']),
  'silent',
  'show-error',
  'connect-timeout = 20',
];
// SFTP: „insecure” = nu verifică amprenta serverului în known_hosts (curl pe Windows nu are fișierul).

function curl(lines) {
  const result = spawnSync('curl', ['--config', '-'], { input: [...common, ...lines].join('\n'), encoding: 'utf8' });
  if (result.error) fail(`curl nu a pornit: ${result.error.message}`);
  return result;
}

// --- Test: lista folderului
if (testOnly) {
  const result = curl([`url = ${quote(base)}`, 'list-only']);
  if (result.status !== 0) fail(`Conectarea nu a reușit (curl ${result.status}): ${result.stderr.trim()}`);
  const names = result.stdout.split(/\r?\n/).filter(Boolean);
  console.log(`✔ Conectat la ${host}:${port} (${sftp ? 'SFTP' : 'FTPS'}). În folder: ${names.length} intrări`);
  for (const name of names) console.log(`  ${name}`);
  process.exit(0);
}

// --- Urcarea
if (!existsSync(join(DIST, 'index.html'))) fail('Nu există dist/index.html. Rulează întâi `npm run build`.');

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path) : [path];
  });
}
// index.html la final: până atunci oaspeții văd versiunea veche, care are încă fișierele ei în assets/.
const files = listFiles(DIST).sort((a, b) => (a.endsWith('index.html') ? 1 : b.endsWith('index.html') ? -1 : 0));

const uploads = files.flatMap((file) => {
  const remote = relative(DIST, file).split('\\').join('/');
  return [`upload-file = ${quote(file)}`, `url = ${quote(base + remote)}`];
});
console.log(`Urc ${files.length} fișiere pe ${host}…`);
const result = curl(['ftp-create-dirs', ...uploads]);
if (result.status !== 0) fail(`Urcarea nu a reușit (curl ${result.status}): ${result.stderr.trim()}`);
console.log(`✔ Gata. Verifică ${env.SITE_URL || 'adresa subdomeniului'}`);
