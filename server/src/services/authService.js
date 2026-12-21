import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { signAuthToken } from '../middleware/auth.js';

export async function registerUser({ name, email, password }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    const err = new Error('An account with this email already exists');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  const token = signAuthToken(user);
  return { user, token };
}

export async function loginUser({ email, password }) {
  const userRecord = await prisma.user.findUnique({ where: { email } });
  if (!userRecord) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const valid = await bcrypt.compare(password, userRecord.passwordHash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const user = {
    id: userRecord.id,
    name: userRecord.name,
    email: userRecord.email,
    createdAt: userRecord.createdAt,
  };
  const token = signAuthToken(user);
  return { user, token };
}

export async function updateUserProfile(userId, { name, currentPassword, newPassword }) {
  const userRecord = await prisma.user.findUnique({ where: { id: userId } });
  if (!userRecord) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const updateData = {};
  if (name) {
    updateData.name = name;
  }

  if (newPassword) {
    if (!currentPassword) {
      const err = new Error('Current password is required to set a new password');
      err.statusCode = 400;
      throw err;
    }
    const matches = await bcrypt.compare(currentPassword, userRecord.passwordHash);
    if (!matches) {
      const err = new Error('Current password is incorrect');
      err.statusCode = 401;
      throw err;
    }
    updateData.passwordHash = await bcrypt.hash(newPassword, 10);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: { id: true, name: true, email: true, createdAt: true },
  });

  return updated;
}
