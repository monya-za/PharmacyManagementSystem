const AppError = require('../utils/AppError');

/**
 * Validates request body, query, and/or params against Zod schemas.
 * Stores parsed objects on req.validated without mutating Express 5 read-only getters.
 */
function validate(schemas = {}) {
  return (req, _res, next) => {
    const validated = {};
    const validationErrors = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part] ?? {});
      if (!result.success) {
        const issues = result.error?.issues || [];
        for (const issue of issues) {
          validationErrors.push({
            location: part,
            field: issue.path.join('.') || part,
            message: issue.message,
          });
        }
      } else {
        validated[part] = result.data;
      }
    }

    if (validationErrors.length > 0) {
      return next(new AppError(400, 'Validation failed', validationErrors));
    }

    req.validated = validated;
    if (validated.body) {
      req.body = validated.body;
    }

    return next();
  };
}

module.exports = validate;
