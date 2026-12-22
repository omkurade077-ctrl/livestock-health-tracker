/**
 * Centralized 404 and error handling middleware.
 */

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  }
  return res.status(404).redirect(req.session && req.session.userId ? '/dashboard' : '/login');
}

function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err.stack || err.message);

  // Handle common MySQL errors gracefully without leaking internals
  if (err && err.code) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A record with this unique value already exists.'
      });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reference to a related record.'
      });
    }
    if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ER_ACCESS_DENIED_ERROR') {
      return res.status(503).json({
        success: false,
        message: 'Database connection unavailable. Please verify MySQL is running and configured.'
      });
    }
  }

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'An unexpected server error occurred. Please try again.'
      : err.message || 'Internal server error';

  return res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
