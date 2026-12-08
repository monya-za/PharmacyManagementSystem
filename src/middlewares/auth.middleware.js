const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { sanitizeUser } = require('../utils/serializers');

function extractBearerToken(authHeader) {
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const [scheme, token] = authHeader.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return null;
  }
  return token.trim();
}

async function resolveUserFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw new AppError(401, 'Invalid or expired authentication token');
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError(401, 'Invalid authentication token payload');
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError(401, 'Authenticated user no longer exists');
  }

  return sanitizeUser(user);
}

/**
 * Requires a valid JWT Bearer token and attaches sanitized user to req.user.
 */
async function authenticate(req, _res, next) {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      throw new AppError(401, 'Authentication token is required');
    }
    req.user = await resolveUserFromToken(token);
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Attaches req.user if a Bearer token is supplied; leaves req.user = null for public callers.
 */
async function optionalAuthenticate(req, _res, next) {
  try {
    if (!req.headers.authorization) {
      req.user = null;
      return next();
    }
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      throw new AppError(401, 'Invalid Authorization header format');
    }
    req.user = await resolveUserFromToken(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  authenticate,
  optionalAuthenticate,
};
