// Work around https://github.com/auth0/node-jwks-rsa/issues/507.
// Some serverless runtimes disable require(ESM). Keep the current jose version
// and load it asynchronously inside the already-async signing-key resolver.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(path.dirname(require.resolve('jwks-rsa')), 'utils.js');
const source = fs.readFileSync(file, 'utf8');
const marker = "const jose = await import('jose');";
if (!source.includes(marker)) {
  if (!source.includes("const jose = require('jose');") || !source.includes('async function retrieveSigningKeys(jwks) {')) {
    throw new Error('jwks-rsa changed: review whether the ESM compatibility patch is still needed.');
  }
  fs.writeFileSync(file, source.replace("const jose = require('jose');", '').replace('async function retrieveSigningKeys(jwks) {', `async function retrieveSigningKeys(jwks) {\n  ${marker}`));
}
console.log('Verified jwks-rsa asynchronous ESM loading.');
// The package eagerly exports its Passport adapter even when Firebase doesn't
// use it. Its callback still receives errors/results through the existing path.
const passportFile = path.join(path.dirname(file), 'integrations', 'passport.js');
const passportSource = fs.readFileSync(passportFile, 'utf8');
if (!passportSource.includes(marker)) {
  if (!passportSource.includes("const jose = require('jose');") || !passportSource.includes('return function secretProvider(') || !passportSource.includes('    try {')) {
    throw new Error('jwks-rsa Passport adapter changed: review the ESM compatibility patch.');
  }
  fs.writeFileSync(passportFile, passportSource.replace("const jose = require('jose');", '').replace('return function secretProvider(', 'return async function secretProvider(').replace('    try {', `    try {\n      ${marker}`));
}
