const { Prisma } = require('@prisma/client');
const env = require('../config/env');

function formatPrismaUniqueTarget(target) {
  if (Array.isArray(target) && target.length > 0) {
    return target.join(', ');
  }
  if (typeof target === 'string' && target.length > 0) {
    return target;
  }
  return 'field';
}

function errorHandler(err, _req, res, _next) {
  // Malformed JSON payload from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON request body',
    });
  }

  // Known operational AppError
  if (err.name === 'AppError' && err.statusCode) {
    const payload = {
      success: false,
      message: err.message,
    };
    if (err.details) {
      payload.errors = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  // Prisma known request errors
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const target = formatPrismaUniqueTarget(err.meta?.target);
      return res.status(409).json({
        success: false,
        message: `Conflict: duplicate value for unique ${target}`,
      });
    }

    if (err.code === 'P2025') {
      return res.status(404).json({
        success: false,
        message: 'Requested record was not found',
      });
    }

    if (err.code === 'P2003') {
      return res.status(400).json({
        success: false,
        message: 'Invalid reference to a related record',
      });
    }
  }

  if (env.nodeEnv !== 'test') {
    console.error('Unhandled error:', err);
  }

  return res.status(500).json({
    success: false,
    message: 'Internal server error',
    ...(env.nodeEnv === 'development' ? { error: err.message } : {}),
  });
}

module.exports = errorHandler;
