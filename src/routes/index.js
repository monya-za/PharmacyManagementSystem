const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const categoryRoutes = require('./category.routes');
const supplierRoutes = require('./supplier.routes');
const medicineRoutes = require('./medicine.routes');
const saleRoutes = require('./sale.routes');
const dashboardRoutes = require('./dashboard.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/suppliers', supplierRoutes);
router.use('/medicines', medicineRoutes);
router.use('/sales', saleRoutes);
router.use('/dashboard', dashboardRoutes);

module.exports = router;
