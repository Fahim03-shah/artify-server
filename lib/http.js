import { ObjectId } from 'mongodb';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** Escapes user input so it can be placed safely inside a RegExp. */
export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Returns an ObjectId for a 24 character hex string, otherwise null. */
export function toObjectId(value) {
  const text = String(value ?? '');
  return /^[a-f\d]{24}$/i.test(text) ? new ObjectId(text) : null;
}
