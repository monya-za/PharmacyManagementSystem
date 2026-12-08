const express = require('express');
const supplierController = require('../controllers/supplier.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const validate = require('../middlewares/validate.middleware');
const { createSupplierSchema } = require('../validators/supplier.validator');

const router = express.Router();

router.get('/', authenticate, supplierController.listSuppliers);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createSupplierSchema),
  supplierController.createSupplier
);

module.exports = router;
