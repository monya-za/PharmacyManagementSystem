const { z } = require('zod');

const saleIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('Sale ID must be a positive integer'),
  }),
};

const createSaleSchema = {
  body: z.object({
    items: z
      .array(
        z.object({
          medicineId: z
            .number({ invalid_type_error: 'medicineId must be an integer' })
            .int('medicineId must be an integer')
            .positive('medicineId must be a positive integer'),
          quantity: z
            .number({ invalid_type_error: 'quantity must be an integer' })
            .int('quantity must be an integer')
            .positive('quantity must be greater than 0'),
        })
      )
      .min(1, 'items array must contain at least one item'),
  }),
};

module.exports = {
  saleIdParamSchema,
  createSaleSchema,
};
