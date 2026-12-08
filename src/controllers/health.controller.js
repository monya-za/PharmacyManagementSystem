const prisma = require('../config/prisma');
const asyncHandler = require('../utils/asyncHandler');

const checkHealth = asyncHandler(async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'pharmacy-management-api',
    database: 'connected',
    timestamp: new Date().toISOString(),
  });
});

module.exports = {
  checkHealth,
};
