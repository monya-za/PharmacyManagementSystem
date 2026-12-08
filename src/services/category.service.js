const prisma = require('../config/prisma');

async function listCategories() {
  return prisma.category.findMany({
    orderBy: { id: 'asc' },
    include: {
      _count: {
        select: { medicines: true },
      },
    },
  });
}

async function createCategory({ name }) {
  return prisma.category.create({
    data: { name },
  });
}

module.exports = {
  listCategories,
  createCategory,
};
