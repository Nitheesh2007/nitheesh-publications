import { Book } from '../models/index.js';
import { mapBookRow } from '../utils/mappers.js';

export async function attachEditionsToBooks(bookDocs, includePrivateFields = true) {
  if (!bookDocs || bookDocs.length === 0) return [];
  return bookDocs.map((doc) => mapBookRow(doc, null, includePrivateFields));
}

export async function getBookWithEditionsById(bookId, includePrivateFields = true) {
  const doc = await Book.findById(bookId).lean();
  if (!doc) return null;
  return mapBookRow(doc, null, includePrivateFields);
}
