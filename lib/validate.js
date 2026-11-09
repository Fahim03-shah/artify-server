export const CATEGORIES = [
  'Painting',
  'Digital Art',
  'Sketch',
  'Photography',
  'Sculpture',
  'Illustration',
  'Abstract',
  'Calligraphy',
  'Mixed Media',
];

export const VISIBILITY = ['Public', 'Private'];

export const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');

export function cleanUrl(value) {
  const text = cleanText(value);
  if (!text || text.length > 2000) return '';
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

/**
 * Validates the body of an add/update artwork request.
 * Returns `{ data }` with sanitised fields, or `{ error }` with a friendly message.
 */
export function validateArtwork(body = {}) {
  const imageUrl = cleanUrl(body.imageUrl);
  if (!imageUrl) return { error: 'Please provide a valid image URL that starts with http:// or https://.' };

  const title = cleanText(body.title);
  if (title.length < 2 || title.length > 120) return { error: 'The title must be between 2 and 120 characters.' };

  const category = cleanText(body.category);
  if (!CATEGORIES.includes(category)) return { error: 'Please choose one of the available categories.' };

  const medium = cleanText(body.medium);
  if (medium.length < 2 || medium.length > 120) return { error: 'Tell us the medium or tools used (2 to 120 characters).' };

  const description = cleanText(body.description);
  if (description.length < 10 || description.length > 2000) {
    return { error: 'The description must be between 10 and 2000 characters.' };
  }

  const dimensions = cleanText(body.dimensions);
  if (dimensions.length > 60) return { error: 'Dimensions can be at most 60 characters.' };

  let price = null;
  if (body.price !== undefined && body.price !== null && body.price !== '') {
    price = Number(body.price);
    if (!Number.isFinite(price) || price < 0 || price > 1_000_000_000) {
      return { error: 'The price must be a positive number.' };
    }
  }

  const visibility = cleanText(body.visibility);
  if (!VISIBILITY.includes(visibility)) return { error: 'Visibility must be either Public or Private.' };

  return { data: { imageUrl, title, category, medium, description, dimensions, price, visibility } };
}
