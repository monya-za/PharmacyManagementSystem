const { z } = require('zod');

const createSupplierSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Supplier name must be at least 2 characters')
      .max(120),
    phone: z.string().trim().min(5).max(30).optional().nullable(),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Valid email is required')
      .optional()
      .nullable(),
  }),
};

module.exports = {
  createSupplierSchema,
};
