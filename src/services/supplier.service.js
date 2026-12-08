const prisma = require('../config/prisma');

async function listSuppliers() {
  return prisma.supplier.findMany({
    orderBy: { id: 'asc' },
    include: {
      _count: {
        select: { medicines: true },
      },
    },
  });
}

async function createSupplier({ name, phone, email }) {
  return prisma.supplier.create({
    data: {
      name,
      phone: phone ?? null,
      email: email ?? null,
    },
  });
}

module.exports = {
  listSuppliers,
  createSupplier,
};
