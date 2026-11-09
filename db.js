import { MongoClient, ServerApiVersion } from 'mongodb';

let dbPromise = null;

async function ensureIndexes(db) {
  await Promise.all([
    db.collection('artworks').createIndex({ visibility: 1, createdAt: -1 }),
    db.collection('artworks').createIndex({ visibility: 1, category: 1 }),
    db.collection('artworks').createIndex({ userId: 1, createdAt: -1 }),
    db.collection('favorites').createIndex({ userId: 1, artworkId: 1 }, { unique: true }),
    db.collection('favorites').createIndex({ artworkId: 1 }),
    db.collection('follows').createIndex({ followerId: 1, artistId: 1 }, { unique: true }),
    db.collection('follows').createIndex({ artistId: 1 }),
    db.collection('artists').createIndex({ userId: 1 }, { unique: true }),
  ]);
}

/**
 * Returns a cached database handle. The connection is opened lazily so the
 * same module works both on a long-running server and in a serverless
 * function (Vercel) where every cold start needs its own connection.
 */
export function getDb() {
  if (!dbPromise) {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
      return Promise.reject(new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.'));
    }

    const client = new MongoClient(uri, {
      serverApi: { version: ServerApiVersion.v1, strict: false, deprecationErrors: true },
    });

    dbPromise = client
      .connect()
      .then(async (connected) => {
        const db = connected.db(process.env.DB_NAME || 'artify');
        await ensureIndexes(db);
        return db;
      })
      .catch((error) => {
        dbPromise = null; // allow a retry on the next request
        throw error;
      });
  }
  return dbPromise;
}
