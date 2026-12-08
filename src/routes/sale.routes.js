const express = require('express');
const saleController = require('../controllers/sale.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  saleIdParamSchema,
  createSaleSchema,
} = require('../validators/sale.validator');

const router = express.Router();

router.use(authenticate, authorize('ADMIN', 'CASHIER'));

router.get('/', saleController.listSales);
router.get('/:id', validate(saleIdParamSchema), saleController.getSaleById);
router.post('/', validate(createSaleSchema), saleController.createSale);

module.exports = router;
