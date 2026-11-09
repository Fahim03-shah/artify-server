import test from 'node:test';
import assert from 'node:assert/strict';
import { validateArtwork, cleanUrl } from '../lib/validate.js';
import { escapeRegex, toObjectId } from '../lib/http.js';

const valid = {
  imageUrl: 'https://example.com/art.jpg',
  title: 'Monsoon Over the Harbor',
  category: 'Painting',
  medium: 'Oil on canvas',
  description: 'Layered glazes of teal and gray over a quiet harbor.',
  dimensions: '90 x 60 cm',
  price: '420',
  visibility: 'Public',
};

test('accepts a complete artwork and converts the price to a number', () => {
  const { data, error } = validateArtwork(valid);
  assert.equal(error, undefined);
  assert.equal(data.price, 420);
  assert.equal(data.visibility, 'Public');
});

test('treats dimensions and price as optional', () => {
  const { data, error } = validateArtwork({ ...valid, dimensions: '', price: '' });
  assert.equal(error, undefined);
  assert.equal(data.price, null);
  assert.equal(data.dimensions, '');
});

test('rejects non http(s) image urls', () => {
  assert.ok(validateArtwork({ ...valid, imageUrl: 'javascript:alert(1)' }).error);
  assert.ok(validateArtwork({ ...valid, imageUrl: 'not a url' }).error);
  assert.equal(cleanUrl('ftp://example.com/a.png'), '');
});

test('rejects unknown categories, bad visibility and negative prices', () => {
  assert.ok(validateArtwork({ ...valid, category: 'Pottery' }).error);
  assert.ok(validateArtwork({ ...valid, visibility: 'Friends' }).error);
  assert.ok(validateArtwork({ ...valid, price: '-5' }).error);
});

test('escapeRegex neutralises regular expression characters', () => {
  const rx = new RegExp(escapeRegex('a.b*(c)'), 'i');
  assert.ok(rx.test('A.B*(C)'));
  assert.ok(!rx.test('axb'));
});

test('toObjectId only accepts 24 character hex strings', () => {
  assert.ok(toObjectId('64b7f0c2a1b2c3d4e5f60718'));
  assert.equal(toObjectId('short'), null);
  assert.equal(toObjectId('zzzzzzzzzzzzzzzzzzzzzzzz'), null);
});
