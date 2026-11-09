import { createRemoteJWKSet, jwtVerify } from 'jose';

const GOOGLE_JWKS_URL =
  'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';

let jwks = null;
const getJwks = () => {
  jwks ??= createRemoteJWKSet(new URL(process.env.FIREBASE_JWKS_URL || GOOGLE_JWKS_URL));
  return jwks;
};

/** Verifies a Firebase ID token and returns the trusted user details. */
export async function verifyToken(token) {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId) {
    const error = new Error('The server is missing FIREBASE_PROJECT_ID.');
    error.status = 500;
    throw error;
  }

  const { payload } = await jwtVerify(token, getJwks(), {
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });
  if (!payload.sub || !payload.email) throw new Error('Token is missing user details.');

  return {
    uid: payload.sub,
    email: String(payload.email).toLowerCase(),
    name: payload.name || null,
    picture: payload.picture || null,
  };
}

const readBearer = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7).trim() : null;
};

/** Rejects the request unless it carries a valid Firebase ID token. */
export async function requireAuth(req, res, next) {
  const token = readBearer(req);
  if (!token) return res.status(401).json({ message: 'Please sign in to continue.' });

  try {
    req.user = await verifyToken(token);
    return next();
  } catch (error) {
    if (error.status === 500) return next(error);
    return res.status(401).json({ message: 'Your session has expired. Please sign in again.' });
  }
}

/** Attaches `req.user` when a valid token is present, but never blocks the request. */
export async function optionalAuth(req, res, next) {
  const token = readBearer(req);
  if (token) {
    try {
      req.user = await verifyToken(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
}
