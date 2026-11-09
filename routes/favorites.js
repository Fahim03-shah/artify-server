import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, toObjectId } from '../lib/http.js';

const router = Router();

const parseArtworkId = (value) => {
  const id = toObjectId(value);
  if (!id) throw new HttpError(404, 'This artwork could not be found.');
  return id;
};

/** The signed in user's favorite artworks, newest favorite first. */
router.get('/', requireAuth, async (req, res) => {
  const db = await getDb();
  const favorites = await db
    .collection('favorites')
    .find({ userId: req.user.uid })
    .sort({ createdAt: -1 })
    .toArray();
  const ids = favorites.map((favorite) => favorite.artworkId);

  // An artist may have made a favorited artwork private since, so filter again.
  const artworks = await db
    .collection('artworks')
    .find(
      { _id: { $in: ids }, $or: [{ visibility: 'Public' }, { userId: req.user.uid }] },
      { projection: { likedBy: 0, userEmail: 0 } },
    )
    .toArray();

  // Keep the order in which the user favorited them.
  const byId = new Map(artworks.map((artwork) => [String(artwork._id), artwork]));
  res.json(ids.map((id) => byId.get(String(id))).filter(Boolean));
});

/** Is this artwork already in the user's favorites? */
router.get('/status/:artworkId', requireAuth, async (req, res) => {
  const artworkId = parseArtworkId(req.params.artworkId);
  const db = await getDb();
  const found = await db.collection('favorites').findOne({ userId: req.user.uid, artworkId });
  res.json({ favorited: Boolean(found) });
});

/** Add an artwork to favorites (safe to call twice). */
router.post('/', requireAuth, async (req, res) => {
  const artworkId = parseArtworkId(req.body?.artworkId);
  const db = await getDb();

  const artwork = await db
    .collection('artworks')
    .findOne({ _id: artworkId, $or: [{ visibility: 'Public' }, { userId: req.user.uid }] }, { projection: { _id: 1 } });
  if (!artwork) throw new HttpError(404, 'This artwork could not be found.');

  await db
    .collection('favorites')
    .updateOne(
      { userId: req.user.uid, artworkId },
      { $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
  res.status(201).json({ favorited: true });
});

/** Remove an artwork from favorites. */
router.delete('/:artworkId', requireAuth, async (req, res) => {
  const artworkId = parseArtworkId(req.params.artworkId);
  const db = await getDb();
  await db.collection('favorites').deleteOne({ userId: req.user.uid, artworkId });
  res.json({ favorited: false });
});

export default router;
