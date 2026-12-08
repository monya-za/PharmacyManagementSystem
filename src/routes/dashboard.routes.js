const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middlewares/auth.middleware');
const authorize = require('../middlewares/authorize.middleware');

const router = express.Router();

router.get(
  '/summary',
  authenticate,
  authorize('ADMIN'),
  dashboardController.getSummary
);

module.exports = router;
