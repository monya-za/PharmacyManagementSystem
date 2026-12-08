const medicineService = require('../services/medicine.service');
const asyncHandler = require('../utils/asyncHandler');

const listMedicines = asyncHandler(async (req, res) => {
  const { items, total } = await medicineService.listMedicines(
    req.validated.query,
    req.user
  );
  res.status(200).json({
    success: true,
    count: items.length,
    total,
    data: items,
  });
});

const getMedicineById = asyncHandler(async (req, res) => {
  const medicine = await medicineService.getMedicineById(
    req.validated.params.id,
    req.user
  );
  res.status(200).json({
    success: true,
    data: medicine,
  });
});

const createMedicine = asyncHandler(async (req, res) => {
  const medicine = await medicineService.createMedicine(req.validated.body);
  res.status(201).json({
    success: true,
    message: 'Medicine created successfully',
    data: medicine,
  });
});

const updateMedicine = asyncHandler(async (req, res) => {
  const medicine = await medicineService.updateMedicine(
    req.validated.params.id,
    req.validated.body
  );
  res.status(200).json({
    success: true,
    message: 'Medicine updated successfully',
    data: medicine,
  });
});

const disableMedicine = asyncHandler(async (req, res) => {
  const medicine = await medicineService.disableMedicine(req.validated.params.id);
  res.status(200).json({
    success: true,
    message: 'Medicine disabled successfully',
    data: medicine,
  });
});

module.exports = {
  listMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  disableMedicine,
};
