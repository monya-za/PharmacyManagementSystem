const categoryService = require('../services/category.service');
const asyncHandler = require('../utils/asyncHandler');

const listCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryService.listCategories();
  res.status(200).json({
    success: true,
    count: categories.length,
    data: categories,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.validated.body);
  res.status(201).json({
    success: true,
    message: 'Category created successfully',
    data: category,
  });
});

module.exports = {
  listCategories,
  createCategory,
};
