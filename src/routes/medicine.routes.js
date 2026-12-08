const express = require('express');
const medicineController = require('../controllers/medicine.controller');
const {
  authenticate,
  optionalAuthenticate,
} = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/authorize.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  idParamSchema,
  listMedicinesSchema,
  createMedicineSchema,
  updateMedicineSchema,
} = require('../validators/medicine.validator');

const router = express.Router();

router.get(
  '/',
  optionalAuthenticate,
  validate(listMedicinesSchema),
  medicineController.listMedicines
);

router.get(
  '/:id',
  optionalAuthenticate,
  validate(idParamSchema),
  medicineController.getMedicineById
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createMedicineSchema),
  medicineController.createMedicine
);

router.patch(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(updateMedicineSchema),
  medicineController.updateMedicine
);

router.delete(
  '/:id',
  authenticate,
  authorize('ADMIN'),
  validate(idParamSchema),
  medicineController.disableMedicine
);

module.exports = router;
