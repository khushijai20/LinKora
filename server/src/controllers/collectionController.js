import { collectionSchema } from '../validators/schemas.js';
import {
  listCollections,
  createCollection,
  renameCollection,
  deleteCollection,
} from '../services/collectionService.js';

export async function list(req, res, next) {
  try {
    const collections = await listCollections(req.user.id);
    res.json({ collections });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const { name } = collectionSchema.parse(req.body);
    const collection = await createCollection(req.user.id, name);
    res.status(201).json({ collection });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const { name } = collectionSchema.parse(req.body);
    const collection = await renameCollection(req.user.id, req.params.id, name);
    res.json({ collection });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await deleteCollection(req.user.id, req.params.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
