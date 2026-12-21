import { registerSchema, loginSchema, updateProfileSchema } from '../validators/schemas.js';
import { registerUser, loginUser, updateUserProfile } from '../services/authService.js';
import { setAuthCookie, clearAuthCookie } from '../middleware/auth.js';

export async function register(req, res, next) {
  try {
    const parsed = registerSchema.parse(req.body);
    const { user, token } = await registerUser(parsed);
    setAuthCookie(res, token);
    res.status(201).json({ user });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const parsed = loginSchema.parse(req.body);
    const { user, token } = await loginUser(parsed);
    setAuthCookie(res, token);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}

export function logout(_req, res) {
  clearAuthCookie(res);
  res.json({ message: 'Logged out successfully' });
}

export function me(req, res) {
  res.json({ user: req.user });
}

export async function updateProfile(req, res, next) {
  try {
    const parsed = updateProfileSchema.parse(req.body);
    const user = await updateUserProfile(req.user.id, parsed);
    res.json({ user });
  } catch (err) {
    next(err);
  }
}
