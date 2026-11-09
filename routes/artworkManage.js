import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, toObjectId } from '../lib/http.js';
import { cleanText, cleanUrl, validateArtwork } from '../lib/validate.js';

const router = Router();

const artworks = async () => (await getDb()).collection('artworks');

const parseId = (req) => {
  const _id = toObjectId(req.params.id);
  if (!_id) throw new HttpError(404, 'This artwork could not be found.');
  return _id;
};

/** Add a new artwork. The owner is taken from the verified token, never from the body. */
router.post('/', requireAuth, async (req, res) => {
  const { data, error } = validateArtwork(req.body);
  if (error) throw new HttpError(400, error);

  const col = await artworks();
  const result = await col.insertOne({
    ...data,
    userId: req.user.uid,
    userEmail: req.user.email,
    userName: cleanText(req.body.userName).slice(0, 80) || req.user.name || 'Anonymous artist',
    userPhoto: cleanUrl(req.body.userPhoto) || req.user.picture || '',
    likes: 0,
    likedBy: [],
    createdAt: new Date(),
  });

  res.status(201).json({ _id: result.insertedId });
});

/** Update an artwork. Only its owner can do this. */
router.put('/:id', requireAuth, async (req, res) => {
  const _id = parseId(req);
  const { data, error } = validateArtwork(req.body);
  if (error) throw new HttpError(400, error);

  const col = await artworks();
  const updated = await col.findOneAndUpdate(
    { _id, userId: req.user.uid },
    { $set: { ...data, updatedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!updated) throw new HttpError(404, 'We could not find that artwork in your gallery.');

  const { likedBy, ...artwork } = updated; // the list of likers stays private
  res.json(artwork);
});

/** Delete an artwork and any favorites that point to it. Only its owner can do this. */
router.delete('/:id', requireAuth, async (req, res) => {
  const _id = parseId(req);
  const db = await getDb();

  const result = await db.collection('artworks').deleteOne({ _id, userId: req.user.uid });
  if (result.deletedCount === 0) throw new HttpError(404, 'We could not find that artwork in your gallery.');

  await db.collection('favorites').deleteMany({ artworkId: _id });
  res.json({ deleted: true });
});

export default router;
