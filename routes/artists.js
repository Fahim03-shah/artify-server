import { Router } from 'express';
import { getDb } from '../db.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { HttpError } from '../lib/http.js';
import { cleanText } from '../lib/validate.js';

const router = Router();

const PUBLIC_FIELDS = { likedBy: 0, userEmail: 0 };

/** Aggregates the public artworks of one artist (or of every artist). */
const artistStats = (db, match = {}) =>
  db
    .collection('artworks')
    .aggregate([
      { $match: { visibility: 'Public', ...match } },
      { $sort: { createdAt: -1 } }, // so $first below picks the latest name and photo
      {
        $group: {
          _id: '$userId',
          name: { $first: '$userName' },
          photo: { $first: '$userPhoto' },
          artworks: { $sum: 1 },
          likes: { $sum: '$likes' },
        },
      },
      { $sort: { likes: -1, artworks: -1 } },
      { $project: { _id: 0, userId: '$_id', name: 1, photo: 1, artworks: 1, likes: 1 } },
    ]);

/** Top artists ranked by the appreciation their public work received. */
router.get('/top', async (req, res) => {
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 4, 1), 12);
  const db = await getDb();
  const items = await artistStats(db).limit(limit).toArray();
  res.json(items);
});

/** Save the signed in artist's bio. */
router.put('/me/bio', requireAuth, async (req, res) => {
  const bio = cleanText(req.body?.bio);
  if (bio.length > 400) throw new HttpError(400, 'Your bio can be at most 400 characters.');

  const db = await getDb();
  await db
    .collection('artists')
    .updateOne({ userId: req.user.uid }, { $set: { bio, updatedAt: new Date() } }, { upsert: true });
  res.json({ bio });
});

/** Public artist profile with stats. */
router.get('/:userId', optionalAuth, async (req, res) => {
  const { userId } = req.params;
  const db = await getDb();

  const [stats] = await artistStats(db, { userId }).toArray();
  const profile = await db.collection('artists').findOne({ userId });
  const isSelf = req.user?.uid === userId;

  if (!stats && !profile && !isSelf) throw new HttpError(404, 'We could not find this artist.');

  const followers = await db.collection('follows').countDocuments({ artistId: userId });
  const isFollowing = req.user
    ? Boolean(await db.collection('follows').findOne({ followerId: req.user.uid, artistId: userId }))
    : false;

  res.json({
    userId,
    name: stats?.name || (isSelf ? req.user.name : null) || 'Artify artist',
    photo: stats?.photo || (isSelf ? req.user.picture : null) || '',
    bio: profile?.bio || '',
    artworks: stats?.artworks || 0,
    likes: stats?.likes || 0,
    followers,
    isFollowing,
    isSelf,
  });
});

/** Public artworks of one artist. */
router.get('/:userId/artworks', async (req, res) => {
  const db = await getDb();
  const items = await db
    .collection('artworks')
    .find({ userId: req.params.userId, visibility: 'Public' }, { projection: PUBLIC_FIELDS })
    .sort({ createdAt: -1 })
    .toArray();
  res.json(items);
});

/** Follow or unfollow an artist. */
router.post('/:userId/follow', requireAuth, async (req, res) => {
  const artistId = req.params.userId;
  if (artistId === req.user.uid) throw new HttpError(400, 'You cannot follow yourself.');

  const follows = (await getDb()).collection('follows');
  let following = true;
  try {
    await follows.insertOne({ followerId: req.user.uid, artistId, createdAt: new Date() });
  } catch (error) {
    if (error.code !== 11000) throw error;
    await follows.deleteOne({ followerId: req.user.uid, artistId }); // already following, so unfollow
    following = false;
  }

  const followers = await follows.countDocuments({ artistId });
  res.json({ following, followers });
});

export default router;
