const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { serializeMedicine } = require('../utils/serializers');

const medicineInclude = {
  category: { select: { id: true, name: true } },
  supplier: { select: { id: true, name: true } },
};

async function ensureCategoryExists(categoryId) {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) {
    throw new AppError(404, `Category with ID ${categoryId} not found`);
  }
}

async function ensureSupplierExists(supplierId) {
  if (supplierId === undefined || supplierId === null) return;
  const supplier = await prisma.supplier.findUnique({ where: { id: supplierId } });
  if (!supplier) {
    throw new AppError(404, `Supplier with ID ${supplierId} not found`);
  }
}

async function listMedicines(query = {}, currentUser = null) {
  const { search, categoryId, includeInactive, page, limit } = query;
  const isAdmin = currentUser?.role === 'ADMIN';

  const where = {};

  // Only ADMIN may opt into viewing inactive medicines
  if (!(isAdmin && includeInactive === 'true')) {
    where.isActive = true;
  }

  if (categoryId) {
    where.categoryId = categoryId;
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { barcode: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ];
  }

  const findOptions = {
    where,
    include: medicineInclude,
    orderBy: { id: 'asc' },
  };

  if (page || limit) {
    const take = limit || 20;
    const currentPage = page || 1;
    findOptions.take = take;
    findOptions.skip = (currentPage - 1) * take;
  }

  const [medicines, total] = await Promise.all([
    prisma.medicine.findMany(findOptions),
    prisma.medicine.count({ where }),
  ]);

  return {
    items: medicines.map(serializeMedicine),
    total,
  };
}

async function getMedicineById(id, currentUser = null) {
  const medicine = await prisma.medicine.findUnique({
    where: { id },
    include: medicineInclude,
  });

  if (!medicine || (!medicine.isActive && currentUser?.role !== 'ADMIN')) {
    throw new AppError(404, `Medicine with ID ${id} not found`);
  }

  return serializeMedicine(medicine);
}

async function createMedicine(data) {
  await ensureCategoryExists(data.categoryId);
  await ensureSupplierExists(data.supplierId);

  const medicine = await prisma.medicine.create({
    data,
    include: medicineInclude,
  });

  return serializeMedicine(medicine);
}

async function updateMedicine(id, data) {
  const existing = await prisma.medicine.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, `Medicine with ID ${id} not found`);
  }

  if (data.categoryId !== undefined) {
    await ensureCategoryExists(data.categoryId);
  }
  if (data.supplierId !== undefined) {
    await ensureSupplierExists(data.supplierId);
  }

  const updated = await prisma.medicine.update({
    where: { id },
    data,
    include: medicineInclude,
  });

  return serializeMedicine(updated);
}

async function disableMedicine(id) {
  const existing = await prisma.medicine.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError(404, `Medicine with ID ${id} not found`);
  }

  const disabled = await prisma.medicine.update({
    where: { id },
    data: { isActive: false },
    include: medicineInclude,
  });

  return serializeMedicine(disabled);
}

module.exports = {
  listMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  disableMedicine,
};
