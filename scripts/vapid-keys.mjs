// Generates a VAPID key pair (P-256) as base64url strings.
import { webcrypto } from 'node:crypto';
const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const jwk = await webcrypto.subtle.exportKey('jwk', kp.privateKey);
const raw = Buffer.from(await webcrypto.subtle.exportKey('raw', kp.publicKey));
console.log(`VAPID_PUBLIC_KEY=${raw.toString('base64url')}`);
console.log(`VAPID_PRIVATE_KEY=${jwk.d}`);
