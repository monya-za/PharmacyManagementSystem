const dashboardService = require('../services/dashboard.service');
const asyncHandler = require('../utils/asyncHandler');

const getSummary = asyncHandler(async (_req, res) => {
  const summary = await dashboardService.getDashboardSummary();
  res.status(200).json({
    success: true,
    data: summary,
  });
});

module.exports = {
  getSummary,
};
