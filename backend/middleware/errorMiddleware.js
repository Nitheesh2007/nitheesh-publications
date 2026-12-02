export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    console.error('[Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message:
      statusCode === 500 && isProd
        ? 'An unexpected server error occurred.'
        : err.message || 'Request failed',
  });
}
