import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { SignJWT, generateKeyPair, exportJWK } from 'jose';

const PROJECT = 'artify-test';
let server;
let privateKey;
let requireAuth;
let optionalAuth;

before(async () => {
  const pair = await generateKeyPair('RS256');
  privateKey = pair.privateKey;
  const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'test-key', alg: 'RS256', use: 'sig' };

  server = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ keys: [jwk] }));
  });
  await new Promise((resolve) => server.listen(0, resolve));

  process.env.FIREBASE_PROJECT_ID = PROJECT;
  process.env.FIREBASE_JWKS_URL = `http://127.0.0.1:${server.address().port}/jwks`;
  ({ requireAuth, optionalAuth } = await import('../middleware/auth.js'));
});

after(() => server.close());

const sign = (claims = {}, audience = PROJECT) =>
  new SignJWT({ email: 'Artist@Example.com', name: 'Test Artist', ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'test-key' })
    .setSubject('uid-123')
    .setIssuer(`https://securetoken.google.com/${PROJECT}`)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime('5m')
    .sign(privateKey);

function run(middleware, token) {
  const req = { headers: token ? { authorization: `Bearer ${token}` } : {} };
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ req, status: this.statusCode, body, nextCalled: false });
      },
    };
    middleware(req, res, (error) => resolve({ req, status: 200, error, nextCalled: true }));
  });
}

test('accepts a valid Firebase token and lowercases the email', async () => {
  const result = await run(requireAuth, await sign());
  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user.uid, 'uid-123');
  assert.equal(result.req.user.email, 'artist@example.com');
});

test('rejects a request without a token', async () => {
  const result = await run(requireAuth);
  assert.equal(result.status, 401);
});

test('rejects a token issued for another project', async () => {
  const result = await run(requireAuth, await sign({}, 'some-other-project'));
  assert.equal(result.status, 401);
});

test('optionalAuth lets anonymous requests through', async () => {
  const result = await run(optionalAuth);
  assert.equal(result.nextCalled, true);
  assert.equal(result.req.user, undefined);
});
