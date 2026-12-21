import { ZodError } from 'zod';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return res.status(400).json({
      error: firstIssue?.message || 'Validation error',
      details: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON request body' });
  }

  if (err?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this unique value already exists' });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record was not found' });
  }

  const status = err.statusCode || err.status || 500;
  const message = status >= 500 && process.env.NODE_ENV === 'production'
    ? 'Internal server error'
    : err.message || 'Internal server error';

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Linkora Error]', err);
  }

  return res.status(status).json({ error: message });
}
