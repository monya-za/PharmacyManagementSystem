const { z } = require('zod');

const createCategorySchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Category name must be at least 2 characters')
      .max(100),
  }),
};

module.exports = {
  createCategorySchema,
};
