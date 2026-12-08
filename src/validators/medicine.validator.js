const { z } = require('zod');

const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID must be a positive integer'),
  }),
};

const listMedicinesSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    includeInactive: z.enum(['true', 'false']).optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
  }),
};

const createMedicineSchema = {
  body: z.object({
    name: z
      .string()
      .trim()
      .min(2, 'Medicine name must be at least 2 characters')
      .max(150),
    barcode: z
      .string()
      .trim()
      .min(2, 'Barcode must be at least 2 characters')
      .max(80),
    description: z.string().trim().max(500).optional().nullable(),
    sellingPrice: z
      .number({ invalid_type_error: 'sellingPrice must be a number' })
      .finite()
      .positive('sellingPrice must be greater than 0'),
    purchasePrice: z
      .number({ invalid_type_error: 'purchasePrice must be a number' })
      .finite()
      .positive('purchasePrice must be greater than 0'),
    stockQuantity: z
      .number({ invalid_type_error: 'stockQuantity must be an integer' })
      .int('stockQuantity must be an integer')
      .min(0, 'stockQuantity cannot be negative')
      .optional()
      .default(0),
    expiryDate: z.coerce.date().optional().nullable(),
    isActive: z.boolean().optional().default(true),
    categoryId: z
      .number({ invalid_type_error: 'categoryId must be an integer' })
      .int()
      .positive('categoryId must be a positive integer'),
    supplierId: z
      .number({ invalid_type_error: 'supplierId must be an integer' })
      .int()
      .positive('supplierId must be a positive integer')
      .optional()
      .nullable(),
  }),
};

const updateMedicineSchema = {
  params: idParamSchema.params,
  body: z
    .object({
      name: z.string().trim().min(2).max(150).optional(),
      barcode: z.string().trim().min(2).max(80).optional(),
      description: z.string().trim().max(500).optional().nullable(),
      sellingPrice: z.number().finite().positive('sellingPrice must be greater than 0').optional(),
      purchasePrice: z.number().finite().positive('purchasePrice must be greater than 0').optional(),
      stockQuantity: z
        .number()
        .int('stockQuantity must be an integer')
        .min(0, 'stockQuantity cannot be negative')
        .optional(),
      expiryDate: z.coerce.date().optional().nullable(),
      isActive: z.boolean().optional(),
      categoryId: z.number().int().positive().optional(),
      supplierId: z.number().int().positive().optional().nullable(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};

module.exports = {
  idParamSchema,
  listMedicinesSchema,
  createMedicineSchema,
  updateMedicineSchema,
};
