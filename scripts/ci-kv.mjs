// CI helper: make sure the DEVICES KV namespace exists and write its id into wrangler.jsonc.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const title = 'fitness-app-devices';
const run = (args) => execFileSync('npx', ['wrangler', ...args], { encoding: 'utf8' });
const parse = (s) => JSON.parse(s.slice(s.indexOf('[')));
let list = parse(run(['kv', 'namespace', 'list']));
let ns = list.find((n) => n.title === title);
if (!ns) {
  run(['kv', 'namespace', 'create', title]);
  list = parse(run(['kv', 'namespace', 'list']));
  ns = list.find((n) => n.title === title);
}
if (!ns) throw new Error('Could not create KV namespace');
const cfg = readFileSync('wrangler.jsonc', 'utf8').replace('{ "binding": "DEVICES" }', `{ "binding": "DEVICES", "id": "${ns.id}" }`);
writeFileSync('wrangler.jsonc', cfg);
console.log('KV namespace ready');
