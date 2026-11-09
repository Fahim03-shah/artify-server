import 'dotenv/config';
import { getDb } from './db.js';

/**
 * Fills the database with a small demo gallery so a fresh install does not
 * look empty. Image URLs are deterministic placeholder photos; replace them
 * with real artwork through the Add Artwork page.
 * Run with: npm run seed   (re-running replaces the previous demo data)
 */

const artists = {
  mira: { userId: 'seed-mira', name: 'Mira Solano' },
  daniel: { userId: 'seed-daniel', name: 'Daniel Okoye' },
  hana: { userId: 'seed-hana', name: 'Hana Takeda' },
  lucas: { userId: 'seed-lucas', name: 'Lucas Berg' },
  priya: { userId: 'seed-priya', name: 'Priya Raman' },
};

const works = [
  ['mira', 'Monsoon Over the Harbor', 'Painting', 'Oil on canvas', 'Layered teal and gray glazes capture the hour when a storm settles over a fishing harbor and the boats begin to glow.', '90 x 60 cm', 420, 41, 0.3],
  ['daniel', 'Neon Tram Line', 'Digital Art', 'Procreate, Photoshop', 'A night tram slides through wet streets while shop signs smear into ribbons of pink and cyan on the pavement.', '3000 x 2000 px', null, 58, 0.8],
  ['hana', 'Quiet Study in Charcoal', 'Sketch', 'Charcoal on cotton paper', 'A single sitting figure by a window, drawn in under an hour to catch how soft afternoon light folds around the shoulders.', '42 x 30 cm', 95, 23, 1.2],
  ['lucas', 'Salt Flats at Dawn', 'Photography', '35mm lens, natural light', 'The first light turns a dry salt lake into a mirror, and the horizon disappears for a few minutes.', '60 x 40 cm print', 180, 67, 1.9],
  ['priya', 'The Weight of Clay', 'Sculpture', 'Stoneware with ash glaze', 'Two hands pressing into a heavy block of clay, fired twice so the glaze pools in the fingerprints.', '28 x 18 x 20 cm', 650, 19, 2.5],
  ['mira', 'Paper Birds Migration', 'Illustration', 'Gouache and ink', 'A flock of folded paper cranes crosses a mustard sky, each one carrying a tiny handwritten wish.', '50 x 35 cm', 140, 36, 3.1],
  ['daniel', 'Fragments of June', 'Abstract', 'Acrylic and sand on board', 'Warm ochres and cracked blues recall the summer a whole neighborhood repainted its shutters at once.', '80 x 80 cm', 360, 28, 3.8],
  ['hana', 'Letters to the Wind', 'Calligraphy', 'Sumi ink on rice paper', 'Five strokes written quickly, then left to dry outdoors so the breeze could finish the edges.', '70 x 35 cm', null, 31, 4.4],
  ['priya', 'Garden of Quiet Machines', 'Mixed Media', 'Collage, watercolor, found metal', 'Old clock parts and pressed ferns share one frame, as if the garden slowly adopted the workshop.', '45 x 60 cm', 520, 44, 5.0],
  ['lucas', 'Late Train Home', 'Illustration', 'Ink and digital color', 'Commuters asleep against the windows of the last carriage, each dreaming in a slightly different color.', 'A3', 120, 52, 5.7],
  ['mira', 'Burnt Sienna Study No. 4', 'Painting', 'Oil on linen panel', 'The fourth in a series exploring how one earthy pigment changes when it sits beside different blues.', '40 x 40 cm', 240, 17, 6.3],
  ['lucas', 'Glasshouse', 'Photography', 'Medium format film', 'Condensation on the glass of an old botanical house turns the plants inside into soft green watercolors.', '50 x 50 cm print', 210, 38, 6.9],
  ['daniel', 'Orbit Bloom', 'Digital Art', 'Blender, Substance Painter', 'A flower built from tiny orbiting petals, rendered to look like it is slowly breathing in zero gravity.', '4000 x 4000 px', null, 63, 7.5],
  ['hana', 'Hands at Rest', 'Sketch', 'Graphite pencil', 'A grandmother\'s hands folded in her lap, with every line drawn slowly and with a lot of gratitude.', '30 x 21 cm', null, 46, 8.2],
];

const bios = {
  'seed-mira': 'Painter based between a harbor town and a small studio full of linseed oil. I paint weather, water and the people who wait for both.',
  'seed-daniel': 'Digital artist chasing the glow of city nights. Most of my work starts as a photo walk and ends as a color study.',
  'seed-hana': 'I draw and write with ink every morning before breakfast. Quiet subjects, slow lines.',
  'seed-lucas': 'Photographer collecting reflections, empty rooms and the first ten minutes of daylight.',
  'seed-priya': 'Ceramicist and collage maker who loves mixing the handmade with the discarded.',
};

const DAY = 24 * 60 * 60 * 1000;

const db = await getDb();
const now = Date.now();

await db.collection('artworks').deleteMany({ seeded: true });

const docs = works.map(([key, title, category, medium, description, dimensions, price, likes, daysAgo], index) => {
  const artist = artists[key];
  return {
    imageUrl: `https://picsum.photos/seed/artify-${index + 1}/900/675`,
    title,
    category,
    medium,
    description,
    dimensions,
    price,
    visibility: 'Public',
    userId: artist.userId,
    userEmail: `${key}@artify.example`,
    userName: artist.name,
    userPhoto: `https://picsum.photos/seed/artify-${key}/200/200`,
    likes,
    likedBy: [],
    createdAt: new Date(now - daysAgo * DAY),
    seeded: true,
  };
});

await db.collection('artworks').insertMany(docs);

for (const [userId, bio] of Object.entries(bios)) {
  await db.collection('artists').updateOne({ userId }, { $set: { bio, updatedAt: new Date() } }, { upsert: true });
}

console.log(`Seeded ${docs.length} artworks by ${Object.keys(artists).length} artists.`);
process.exit(0);
