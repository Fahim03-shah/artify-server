import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, escapeRegex, toObjectId } from '../lib/http.js';

const router = Router();

// Never expose who liked an artwork or the owner's email in public responses.
const PUBLIC_FIELDS = { likedBy: 0, userEmail: 0 };

const artworks = async () => (await getDb()).collection('artworks');

/** Six most recent public artworks for the home page. */
router.get('/featured', async (req, res) => {
  const col = await artworks();
  const items = await col
    .find({ visibility: 'Public' }, { projection: PUBLIC_FIELDS })
    .sort({ createdAt: -1 })
    .limit(6)
    .toArray();
  res.json(items);
});

/** Most appreciated public artworks (community highlights). */
router.get('/trending', async (req, res) => {
  const col = await artworks();
  const items = await col
    .find({ visibility: 'Public' }, { projection: PUBLIC_FIELDS })
    .sort({ likes: -1, createdAt: -1 })
    .limit(4)
    .toArray();
  res.json(items);
});

/** Public artwork count per category. */
router.get('/categories', async (req, res) => {
  const col = await artworks();
  const items = await col
    .aggregate([
      { $match: { visibility: 'Public' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $project: { _id: 0, category: '$_id', count: 1 } },
    ])
    .toArray();
  res.json(items);
});

/** Artworks that belong to the signed in user (public and private). */
router.get('/mine', requireAuth, async (req, res) => {
  const col = await artworks();
  const items = await col
    .find({ userId: req.user.uid }, { projection: { likedBy: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
  res.json(items);
});

/** Explore page: every public artwork with optional search, category and sort. */
router.get('/', async (req, res) => {
  const { search = '', category = '', sort = 'newest' } = req.query;
  const filter = { visibility: 'Public' };

  const selectedCategory = String(category).trim();
  if (selectedCategory && selectedCategory !== 'All') filter.category = selectedCategory;

  const term = String(search).trim().slice(0, 80);
  if (term) {
    const pattern = new RegExp(escapeRegex(term), 'i');
    filter.$or = [{ title: pattern }, { userName: pattern }];
  }

  const order = sort === 'popular' ? { likes: -1, createdAt: -1 } : { createdAt: -1 };
  const col = await artworks();
  const items = await col.find(filter, { projection: PUBLIC_FIELDS }).sort(order).limit(200).toArray();
  res.json(items);
});

/** Full details for one artwork, including artist information. */
router.get('/:id', requireAuth, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) throw new HttpError(404, 'This artwork could not be found.');

  const col = await artworks();
  const artwork = await col.findOne(
    { _id, $or: [{ visibility: 'Public' }, { userId: req.user.uid }] },
    { projection: { userEmail: 0 } },
  );
  if (!artwork) {
    throw new HttpError(404, 'This artwork could not be found. It may have been removed or made private.');
  }

  const totalArtworks = await col.countDocuments({ userId: artwork.userId, visibility: 'Public' });
  const { likedBy = [], ...details } = artwork;

  res.json({
    ...details,
    likedByMe: likedBy.includes(req.user.uid),
    artist: {
      userId: artwork.userId,
      name: artwork.userName,
      photo: artwork.userPhoto,
      totalArtworks,
    },
  });
});

export default router;
