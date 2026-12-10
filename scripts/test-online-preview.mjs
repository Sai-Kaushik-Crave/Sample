// Opt-in live test. Creates and removes only its own room and anonymous accounts.
// Usage: node scripts/test-online-preview.mjs https://your-preview.vercel.app
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { loadEnv } from 'vite';
import { cert, initializeApp, deleteApp } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { getAuth } from 'firebase-admin/auth';

const deployment = process.argv[2];
assert.match(deployment ?? '', /^(https:\/\/[a-z0-9-]+\.vercel\.app|http:\/\/127\.0\.0\.1:\d+)$/);
const env = loadEnv('development', process.cwd(), '');
const app = initializeApp({ credential: cert({ projectId: env.FIREBASE_PROJECT_ID, clientEmail: env.FIREBASE_CLIENT_EMAIL, privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n') }), databaseURL: env.FIREBASE_DATABASE_URL });
const db = getDatabase(app);
const users = [];
let code;

async function snapshot() {
  return (await db.ref(`rooms/${code}/public`).get()).val();
}
async function command(user, action, extra = {}, expectError = false) {
  const phaseVersion = code ? (await snapshot()).phaseVersion ?? 0 : undefined;
  const body = JSON.stringify({ action, code, phaseVersion, ...extra });
  if (process.argv.includes('--direct') || deployment.startsWith('http://127.0.0.1:')) {
    const response = await fetch(`${deployment}/api/room`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.idToken}` }, body });
    const data = await response.json();
    if (expectError) assert.ok(data.error, 'Expected command rejection');
    else assert.ok(!data.error, `Room command ${action} failed: ${data.error}`);
    return data;
  }
  // These are short-lived tokens for accounts this test deletes in finally.
  // Never print the request command, token, or raw CLI diagnostic output.
  assert.match(user.idToken, /^[A-Za-z0-9_.-]+$/);
  const args = ['--offline', 'vercel', 'curl', '/api/room', '--deployment', deployment, '--', '--silent', '--max-time', '45', '--request', 'POST', '--header', 'Content-Type: application/json', '--header', `Authorization: Bearer ${user.idToken}`, '--data-binary', '@-'];
  const result = process.platform === 'win32'
    ? spawnSync(process.env.ComSpec, ['/d', '/s', '/c', `npx ${args.map((arg) => arg.includes(' ') ? `"${arg}"` : arg).join(' ')}`], { input: body, encoding: 'utf8', windowsHide: true })
    : spawnSync('npx', args, { input: body, encoding: 'utf8' });
  let data;
  try { data = JSON.parse(result.stdout); } catch { throw new Error('Preview API did not return JSON'); }
  if (expectError) assert.ok(data.error, 'Expected command rejection');
  else assert.ok(!data.error, `Room command ${action} failed: ${data.error}`);
  return data;
}
async function readAs(user, path) {
  return fetch(`${env.FIREBASE_DATABASE_URL}/rooms/${code}/${path}.json?auth=${user.idToken}`);
}

try {
  for (let i = 0; i < 3; i++) {
    const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${env.VITE_FIREBASE_API_KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
    assert.ok(response.ok, 'Anonymous sign-in failed');
    users.push(await response.json());
  }
  console.log('Three independent anonymous players signed in.');
  code = (await command(users[0], 'create', { name: 'Test Host' })).code;
  assert.match(code, /^[A-Z0-9]{6}$/);
  assert.equal((await readAs(users[1], 'public')).status, 401, 'Nonmember must not read room');
  for (let i = 1; i < 3; i++) await command(users[i], 'join', { name: `Test Player ${i}` });
  assert.equal((await snapshot()).players.length, 3);
  await command(users[1], 'start', {}, true);
  await command(users[0], 'settings', { roleCounts: { undercover: 0, mrWhite: 1 } });
  await command(users[0], 'start');
  assert.equal((await snapshot()).phase, 'reveal');
  const cards = [];
  for (const user of users) {
    const response = await readAs(user, `private/${user.localId}`);
    assert.ok(response.ok, 'Own private card readable');
    const card = await response.json();
    assert.ok(card, 'Private card must persist, including Mr. White');
    assert.equal('role' in card, false);
    cards.push(card);
  }
  assert.equal((await readAs(users[0], `private/${users[1].localId}`)).status, 401);
  assert.equal((await readAs(users[0], 'server')).status, 401);
  assert.equal(cards.filter((card) => card.isMrWhite).length, 1);
  console.log('Room creation, joining, host settings and private-card access verified.');
  for (const user of users) await command(user, 'ready');
  const oldVersion = (await snapshot()).phaseVersion;
  await command(users[0], 'advance');
  await command(users[0], 'advance', { phaseVersion: oldVersion }, true);
  while ((await snapshot()).phase === 'clue') await command(users[0], 'advance');
  await command(users[0], 'advance');
  assert.equal((await snapshot()).phase, 'vote');
  const whiteIndex = cards.findIndex((card) => card.isMrWhite);
  const civilianIndex = cards.findIndex((card) => !card.isMrWhite);
  for (let i = 0; i < users.length; i++) await command(users[i], 'vote', { targetUid: users[i === whiteIndex ? civilianIndex : whiteIndex].localId });
  assert.equal((await snapshot()).phase, 'guess');
  await command(users[whiteIndex], 'guess', { guess: cards[civilianIndex].word });
  const result = await snapshot();
  assert.equal(result.phase, 'results');
  assert.equal(result.result.winner, 'mrwhite');
  await command(users[0], 'start');
  assert.equal((await snapshot()).phase, 'reveal');
  await command(users[1], 'endGame');
  const ended = await snapshot();
  assert.equal(ended.phase, 'ended');
  assert.equal(ended.endedBy.uid, users[1].localId);
  assert.equal(ended.endedBy.name, 'Test Player 1');
  for (const user of users) {
    const visible = await (await readAs(user, 'public')).json();
    assert.equal(visible.endedBy.name, 'Test Player 1');
  }
  await command(users[0], 'start');
  assert.equal((await snapshot()).phase, 'reveal');
  console.log('Clue turns, voting, final guess, named end-game notice and restart verified.');
} finally {
  if (code) await db.ref(`rooms/${code}`).remove();
  for (const user of users) await getAuth(app).deleteUser(user.localId);
  await deleteApp(app);
  console.log('Temporary test room and accounts removed.');
}
