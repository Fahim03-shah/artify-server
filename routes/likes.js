import { Router } from 'express';
import { getDb } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { HttpError, toObjectId } from '../lib/http.js';

const router = Router();

/**
 * Toggle a like. Each person can like an artwork once:
 *  - like:   $push the user id and $inc the counter by 1
 *  - unlike: $pull the user id and $inc the counter by -1
 * The `likedBy` condition in each filter keeps the counter exact even when
 * two requests arrive at the same moment.
 */
router.post('/:id/like', requireAuth, async (req, res) => {
  const _id = toObjectId(req.params.id);
  if (!_id) throw new HttpError(404, 'This artwork could not be found.');

  const uid = req.user.uid;
  const col = (await getDb()).collection('artworks');

  const like = await col.updateOne(
    { _id, $or: [{ visibility: 'Public' }, { userId: uid }], likedBy: { $ne: uid } },
    { $push: { likedBy: uid }, $inc: { likes: 1 } },
  );

  let liked = like.modifiedCount === 1;
  if (!liked) {
    const unlike = await col.updateOne({ _id, likedBy: uid }, { $pull: { likedBy: uid }, $inc: { likes: -1 } });
    if (unlike.modifiedCount !== 1) throw new HttpError(404, 'This artwork could not be found.');
  }

  const { likes } = await col.findOne({ _id }, { projection: { likes: 1 } });
  res.json({ liked, likes });
});

export default router;
