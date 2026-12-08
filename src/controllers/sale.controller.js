const saleService = require('../services/sale.service');
const asyncHandler = require('../utils/asyncHandler');

const createSale = asyncHandler(async (req, res) => {
  const sale = await saleService.createSale(
    req.user.id,
    req.validated.body.items
  );
  res.status(201).json({
    success: true,
    message: 'Sale completed successfully',
    data: sale,
  });
});

const listSales = asyncHandler(async (req, res) => {
  const sales = await saleService.listSales(req.user);
  res.status(200).json({
    success: true,
    count: sales.length,
    data: sales,
  });
});

const getSaleById = asyncHandler(async (req, res) => {
  const sale = await saleService.getSaleById(req.validated.params.id, req.user);
  res.status(200).json({
    success: true,
    data: sale,
  });
});

module.exports = {
  createSale,
  listSales,
  getSaleById,
};
