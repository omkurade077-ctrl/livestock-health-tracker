/**
 * Authentication and authorization middleware.
 * Protects both page routes and REST API endpoints using express-session.
 */

function requireAuthPage(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.redirect('/login');
}

function requireAuthAPI(req, res, next) {
  if (req.session && req.session.userId) {
    return next();
  }
  return res.status(401).json({
    success: false,
    message: 'Authentication required. Please log in to continue.'
  });
}

function redirectIfAuth(req, res, next) {
  if (req.session && req.session.userId) {
    return res.redirect('/dashboard');
  }
  return next();
}

module.exports = {
  requireAuthPage,
  requireAuthAPI,
  redirectIfAuth
};
