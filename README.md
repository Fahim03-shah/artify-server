# Artify Server

REST API behind **Artify**, an online art-sharing platform where artists upload their work, explore other galleries, curate favorites and show appreciation.

Built with Node.js, Express 5, MongoDB (native driver) and Firebase ID token verification. Deployed on Vercel.

## Features

- Public artworks feed with search (title or artist), category filter and sort by newest or most liked
- Featured artworks endpoint built with MongoDB `sort()` and `limit()`
- Like system powered by `$push`, `$pull` and `$inc`, so one person can like an artwork once and can take the like back
- Owner-only update and delete, enforced on the server with the verified Firebase user id
- Favorites collection with idempotent add and remove
- Artist statistics (top artists, profile, bio, followers) built with aggregation pipelines
- Input validation, safe regex search and friendly JSON error messages

## Authentication

The client signs in with Firebase Authentication and sends the ID token in the `Authorization: Bearer <token>` header. The server verifies the signature against Google's public keys and checks the issuer and audience against `FIREBASE_PROJECT_ID`. The owner of every write is taken from the verified token, never from the request body.

## API

| Method | Route | Auth | Description |
| --- | --- | --- | --- |
| GET | `/artworks/featured` | public | 6 most recent public artworks |
| GET | `/artworks/trending` | public | 4 most liked public artworks |
| GET | `/artworks/categories` | public | Public artwork count per category |
| GET | `/artworks?search=&category=&sort=` | public | Explore: public artworks, `sort` is `newest` or `popular` |
| GET | `/artworks/mine` | required | Artworks of the signed in user |
| GET | `/artworks/:id` | required | Artwork details with artist info |
| POST | `/artworks` | required | Add an artwork |
| PUT | `/artworks/:id` | owner | Update an artwork |
| DELETE | `/artworks/:id` | owner | Delete an artwork and its favorites |
| POST | `/artworks/:id/like` | required | Toggle like, returns `{ liked, likes }` |
| GET | `/favorites` | required | Favorite artworks of the signed in user |
| GET | `/favorites/status/:artworkId` | required | Is this artwork a favorite? |
| POST | `/favorites` | required | Add `{ artworkId }` to favorites |
| DELETE | `/favorites/:artworkId` | required | Remove from favorites |
| GET | `/artists/top?limit=` | public | Top artists by likes |
| GET | `/artists/:userId` | public | Artist profile and stats |
| GET | `/artists/:userId/artworks` | public | Public artworks of an artist |
| POST | `/artists/:userId/follow` | required | Toggle follow |
| PUT | `/artists/me/bio` | required | Save your bio |

## Getting started

```bash
npm install
cp .env.example .env   # then fill in the values
npm run seed           # optional demo gallery
npm run dev
```

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `DB_NAME` | Database name (defaults to `artify`) |
| `FIREBASE_PROJECT_ID` | Firebase project whose tokens are accepted |
| `CLIENT_ORIGINS` | Comma separated list of allowed client origins (CORS) |

Run the unit tests with `npm test`.

## Deploying to Vercel

1. Push this repository to GitHub and import it in Vercel.
2. Add the four environment variables above in the project settings (put your live client URL in `CLIENT_ORIGINS`).
3. Deploy. `vercel.json` routes every request to `index.js`.
4. In MongoDB Atlas, allow network access from anywhere (`0.0.0.0/0`) so Vercel functions can connect.

## Data model

- `artworks`: `imageUrl, title, category, medium, description, dimensions, price, visibility, userId, userEmail, userName, userPhoto, likes, likedBy[], createdAt`
- `favorites`: `userId, artworkId, createdAt` (unique per user and artwork)
- `follows`: `followerId, artistId, createdAt` (unique pair)
- `artists`: `userId, bio`
