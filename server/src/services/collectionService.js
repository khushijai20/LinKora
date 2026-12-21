import { prisma } from '../utils/prisma.js';

export async function listCollections(userId) {
  const collections = await prisma.collection.findMany({
    where: { userId },
    include: {
      _count: {
        select: { links: true },
      },
    },
    orderBy: { name: 'asc' },
  });

  return collections.map((c) => ({
    id: c.id,
    name: c.name,
    linkCount: c._count.links,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));
}

export async function createCollection(userId, name) {
  const existing = await prisma.collection.findFirst({
    where: { userId, name },
  });
  if (existing) {
    const err = new Error('A collection with this name already exists');
    err.statusCode = 409;
    throw err;
  }

  const created = await prisma.collection.create({
    data: { userId, name },
    include: { _count: { select: { links: true } } },
  });

  return {
    id: created.id,
    name: created.name,
    linkCount: created._count.links,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
  };
}

export async function renameCollection(userId, collectionId, name) {
  const existing = await prisma.collection.findUnique({ where: { id: collectionId } });
  if (!existing) {
    const err = new Error('Collection not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('You do not have permission to update this collection');
    err.statusCode = 403;
    throw err;
  }

  const duplicate = await prisma.collection.findFirst({
    where: { userId, name, id: { not: collectionId } },
  });
  if (duplicate) {
    const err = new Error('Another collection already uses this name');
    err.statusCode = 409;
    throw err;
  }

  const updated = await prisma.collection.update({
    where: { id: collectionId },
    data: { name },
    include: { _count: { select: { links: true } } },
  });

  return {
    id: updated.id,
    name: updated.name,
    linkCount: updated._count.links,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

export async function deleteCollection(userId, collectionId) {
  const existing = await prisma.collection.findUnique({ where: { id: collectionId } });
  if (!existing) {
    const err = new Error('Collection not found');
    err.statusCode = 404;
    throw err;
  }
  if (existing.userId !== userId) {
    const err = new Error('You do not have permission to delete this collection');
    err.statusCode = 403;
    throw err;
  }

  await prisma.collection.delete({ where: { id: collectionId } });
  return { deleted: true, id: collectionId };
}
