#!/usr/bin/env node
// Generates AUTH_APPLE_SECRET for "Sign in with Apple": a JWT (ES256) signed with
// the Sign in with Apple key from the Apple Developer account. Apple accepts at
// most 6 months of validity, so this has to be re-run and the Vercel env var
// replaced before it expires (the expiry date is printed). No dependencies.
//
// Usage:
//   node scripts/apple-client-secret.mjs --team TEAMID --key KEYID --client com.ownitil.web --p8 path/to/AuthKey_KEYID.p8
//
// --team    Team ID (Apple Developer > Membership)
// --key     Key ID of the Sign in with Apple key
// --client  The Services ID (same value as AUTH_APPLE_ID)
// --p8      The .p8 private key file downloaded when the key was created. Keep it
//           out of the repo and somewhere safe; Apple lets you download it once.

import { createPrivateKey, sign } from "node:crypto";
import { readFileSync } from "node:fs";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith("--") ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs), []),
);
for (const name of ["team", "key", "client", "p8"]) {
  if (!args[name]) {
    console.error(`Missing --${name}. Usage: node scripts/apple-client-secret.mjs --team TEAMID --key KEYID --client SERVICES_ID --p8 AuthKey.p8`);
    process.exit(1);
  }
}

const SIX_MONTHS_SECONDS = 180 * 24 * 60 * 60; // Apple's limit is 15777000 s (~182.6 days)
const now = Math.floor(Date.now() / 1000);
const exp = now + SIX_MONTHS_SECONDS;

const base64url = (value) => Buffer.from(typeof value === "string" ? value : JSON.stringify(value)).toString("base64url");
const header = base64url({ alg: "ES256", kid: args.key, typ: "JWT" });
const payload = base64url({ iss: args.team, iat: now, exp, aud: "https://appleid.apple.com", sub: args.client });
const signingInput = `${header}.${payload}`;

const key = createPrivateKey(readFileSync(args.p8, "utf8"));
// JWT ES256 needs the raw r||s signature, not DER
const signature = sign("sha256", Buffer.from(signingInput), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");

console.log(`${signingInput}.${signature}`);
console.error(`\nValid until ${new Date(exp * 1000).toISOString().slice(0, 10)}. Put it in Vercel as AUTH_APPLE_SECRET and renew before then.`);
