// CI helper: create the VAPID key pair once and store it as Worker secrets. Never printed.
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
const raw = execFileSync('npx', ['wrangler', 'secret', 'list', '--format', 'json'], { encoding: 'utf8' });
const existing = JSON.parse(raw.slice(raw.indexOf('[')));
if (existing.some((s) => s.name === 'VAPID_PRIVATE_KEY')) { console.log('VAPID keys already set'); process.exit(0); }
const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await webcrypto.subtle.exportKey('jwk', kp.privateKey);
const pub = Buffer.from(await webcrypto.subtle.exportKey('raw', kp.publicKey)).toString('base64url');
const put = (name, value) => execFileSync('npx', ['wrangler', 'secret', 'put', name], { input: value, stdio: ['pipe', 'ignore', 'inherit'] });
put('VAPID_PUBLIC_KEY', pub);
put('VAPID_PRIVATE_KEY', jwk.d);
console.log('VAPID keys created');
