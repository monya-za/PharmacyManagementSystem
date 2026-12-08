const supplierService = require('../services/supplier.service');
const asyncHandler = require('../utils/asyncHandler');

const listSuppliers = asyncHandler(async (_req, res) => {
  const suppliers = await supplierService.listSuppliers();
  res.status(200).json({
    success: true,
    count: suppliers.length,
    data: suppliers,
  });
});

const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await supplierService.createSupplier(req.validated.body);
  res.status(201).json({
    success: true,
    message: 'Supplier created successfully',
    data: supplier,
  });
});

module.exports = {
  listSuppliers,
  createSupplier,
};
