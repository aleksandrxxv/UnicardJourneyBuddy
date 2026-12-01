// End-to-end check of accounts, pairing and access rules against the Firebase emulators.
// Needs `npm run emulators` and `npm run api` running. Run with: npm run check:flow
// Creates throwaway test accounts in the emulator only — never real accounts or data.
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake';
const API = process.env.API_URL ?? 'http://127.0.0.1:4000';
const signUp = async (body) => (await (await fetch(AUTH, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, returnSecureToken: true }) })).json()).idToken;
const call = async (token, method, path, body) => {
  const r = await fetch(API + path, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  const text = await r.text();
  return [r.status, text ? JSON.parse(text) : null];
};
let passed = 0;
let failed = 0;
const check = (label, cond) => {
  cond ? passed++ : failed++;
  console.log((cond ? 'PASS ' : 'FAIL ') + label);
};

const parent = await signUp({ email: `parent${Date.now()}@example.test`, password: 'test-pass-123' });
const other = await signUp({ email: `other${Date.now()}@example.test`, password: 'test-pass-123' });
const phone = await signUp({});
const stranger = await signUp({});

check('no token → 401', (await call(null, 'GET', '/me'))[0] === 401);
check('parent /me', (await call(parent, 'GET', '/me'))[1].role === 'parent');
check('phone unpaired', (await call(phone, 'GET', '/me'))[1].role === 'unpaired');
const [cs, child] = await call(parent, 'POST', '/children', { name: 'Sam' });
check('create child', cs === 201);
check('phone cannot create child', (await call(phone, 'POST', '/children', { name: 'X' }))[0] === 403);
check('other parent cannot see child', (await call(other, 'GET', `/children/${child.id}/destinations`))[0] === 404);
check('unpaired phone cannot see child', (await call(phone, 'GET', `/children/${child.id}/destinations`))[0] === 404);
const [ps, pc] = await call(parent, 'POST', `/children/${child.id}/pairing-code`);
check('pairing code', ps === 201 && /^\d{6}$/.test(pc.code));
check('wrong code', (await call(phone, 'POST', '/pairing/claim', { code: '000000' === pc.code ? '111111' : '000000' }))[0] === 400);
const [cls, me] = await call(phone, 'POST', '/pairing/claim', { code: pc.code });
check('claim', cls === 200 && me.role === 'child' && me.child.name === 'Sam');
check('code is single use', (await call(stranger, 'POST', '/pairing/claim', { code: pc.code }))[0] === 400);
// Places (US-17): real postcode lookup through postcodes.io.
const place = { label: 'School', icon: 'school', postcode: 'B19 2EP' };
const [as, school] = await call(parent, 'POST', `/children/${child.id}/destinations`, place);
check('parent adds a place by postcode', as === 201 && school.address.includes('B19 2EP') && Math.abs(school.location.lat - 52.5) < 0.01);
check('unknown postcode → 400', (await call(parent, 'POST', `/children/${child.id}/destinations`, { ...place, postcode: 'ZZ1 1ZZ' }))[0] === 400);
check('unknown icon → 400', (await call(parent, 'POST', `/children/${child.id}/destinations`, { ...place, icon: 'casino' }))[0] === 400);
check('other parent cannot add a place', (await call(other, 'POST', `/children/${child.id}/destinations`, place))[0] === 404);
check('phone cannot add a place', (await call(phone, 'POST', `/children/${child.id}/destinations`, place))[0] === 403);
const [ds, dests] = await call(phone, 'GET', `/children/${child.id}/destinations`);
check('paired phone sees the place', ds === 200 && dests.length === 1 && dests[0].label === 'School');
check('paired phone plans trip', (await call(phone, 'POST', '/journeys/plan', { childId: child.id, destinationId: school.id, from: { lat: 52.4778, lng: -1.8989 } }))[0] === 200);
check('unapproved destination → 403', (await call(phone, 'POST', '/journeys/plan', { childId: child.id, destinationId: 'casino', from: { lat: 52.4778, lng: -1.8989 } }))[0] === 403);
const [us, renamed] = await call(parent, 'PUT', `/children/${child.id}/destinations/${school.id}`, { ...place, label: 'Big school' });
check('parent edits a place', us === 200 && renamed.label === 'Big school');

// Emergency contacts (US-18): exactly one primary.
const [, mum] = await call(parent, 'POST', `/children/${child.id}/contacts`, { name: 'Mum', relationship: 'Mother', phone: '07700 900456' });
check('first contact becomes primary', mum.isPrimary === true);
const [, dad] = await call(parent, 'POST', `/children/${child.id}/contacts`, { name: 'Dad', relationship: 'Father', phone: '07700 900789', isPrimary: true });
const [cs2, list] = await call(phone, 'GET', `/children/${child.id}/contacts`);
check('new primary replaces the old one', cs2 === 200 && list[0].id === dad.id && list.filter((c) => c.isPrimary).length === 1);
check('short phone number → 400', (await call(parent, 'POST', `/children/${child.id}/contacts`, { name: 'X', relationship: 'Y', phone: '123' }))[0] === 400);
check('other parent cannot see contacts', (await call(other, 'GET', `/children/${child.id}/contacts`))[0] === 404);
await call(parent, 'DELETE', `/children/${child.id}/contacts/${dad.id}`);
check('removing the primary promotes another', (await call(parent, 'GET', `/children/${child.id}/contacts`))[1][0].isPrimary === true);
check('parent removes a place', (await call(parent, 'DELETE', `/children/${child.id}/destinations/${school.id}`))[0] === 204);

check('parent cannot use phone sign-out', (await call(parent, 'DELETE', '/me/device'))[0] === 403);
check('parent list shows 1 device', (await call(parent, 'GET', '/children'))[1][0].pairedDevices === 1);
check('unpair', (await call(parent, 'DELETE', `/children/${child.id}/devices`))[0] === 204);
check('phone unpaired again', (await call(phone, 'GET', '/me'))[1].role === 'unpaired');
const [, pc2] = await call(parent, 'POST', `/children/${child.id}/pairing-code`);
await call(phone, 'POST', '/pairing/claim', { code: pc2.code });
check('phone signs itself out', (await call(phone, 'DELETE', '/me/device'))[0] === 204 && (await call(phone, 'GET', '/me'))[1].role === 'unpaired');
console.log(`\n${passed} of ${passed + failed} checks passed`);
process.exitCode = failed ? 1 : 0;
