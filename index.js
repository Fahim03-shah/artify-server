import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import artworksRouter from './routes/artworks.js';
import artworkManageRouter from './routes/artworkManage.js';
import likesRouter from './routes/likes.js';
import favoritesRouter from './routes/favorites.js';
import artistsRouter from './routes/artists.js';

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    // Requests without an Origin header (curl, server-to-server) are allowed.
    origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  }),
);
app.use(express.json({ limit: '100kb' }));

app.get('/', (req, res) => {
  res.json({ name: 'Artify API', status: 'running' });
});

app.get('/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

app.use('/artworks', artworksRouter);
app.use('/artworks', artworkManageRouter);
app.use('/artworks', likesRouter);
app.use('/favorites', favoritesRouter);
app.use('/artists', artistsRouter);

app.use((req, res) => {
  res.status(404).json({ message: `No route found for ${req.method} ${req.path}` });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 ? 'Something went wrong on our side. Please try again in a moment.' : err.message,
  });
});

// Vercel runs this file as a serverless function, so only listen locally.
if (!process.env.VERCEL) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`Artify API listening on http://localhost:${port}`));
}

export default app;
