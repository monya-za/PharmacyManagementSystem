const crypto = require('crypto');
const prisma = require('../config/prisma');
const AppError = require('../utils/AppError');
const { serializeSale } = require('../utils/serializers');

function generateInvoiceNumber() {
  const randomSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${Date.now()}-${randomSuffix}`;
}

/**
 * Merges duplicate medicineId entries in the same sale request so stock checks
 * and SaleItem rows stay consolidated per medicine.
 */
function mergeSaleItems(items) {
  const quantityByMedicine = new Map();
  for (const item of items) {
    const prev = quantityByMedicine.get(item.medicineId) || 0;
    quantityByMedicine.set(item.medicineId, prev + item.quantity);
  }
  return Array.from(quantityByMedicine.entries()).map(([medicineId, quantity]) => ({
    medicineId,
    quantity,
  }));
}

const saleInclude = {
  user: { select: { id: true, name: true, email: true, role: true } },
  items: {
    include: {
      medicine: { select: { id: true, name: true, barcode: true } },
    },
  },
};

async function createSale(userId, rawItems) {
  const items = mergeSaleItems(rawItems);

  const createdSale = await prisma.$transaction(async (tx) => {
    let totalAmount = 0;
    const saleItemsData = [];

    for (const item of items) {
      const medicine = await tx.medicine.findUnique({
        where: { id: item.medicineId },
      });

      if (!medicine) {
        throw new AppError(404, `Medicine with ID ${item.medicineId} not found`);
      }

      if (!medicine.isActive) {
        throw new AppError(
          400,
          `Medicine "${medicine.name}" is inactive and cannot be sold`
        );
      }

      // Atomic conditional stock decrement inside the transaction
      const decremented = await tx.medicine.updateMany({
        where: {
          id: medicine.id,
          isActive: true,
          stockQuantity: { gte: item.quantity },
        },
        data: {
          stockQuantity: { decrement: item.quantity },
        },
      });

      if (decremented.count === 0) {
        throw new AppError(
          400,
          `Insufficient stock for "${medicine.name}". Available: ${medicine.stockQuantity}, requested: ${item.quantity}`
        );
      }

      const unitPrice = Number(medicine.sellingPrice);
      const subtotal = Number((unitPrice * item.quantity).toFixed(2));
      totalAmount = Number((totalAmount + subtotal).toFixed(2));

      saleItemsData.push({
        medicineId: medicine.id,
        quantity: item.quantity,
        unitPrice,
        subtotal,
      });
    }

    return tx.sale.create({
      data: {
        invoiceNumber: generateInvoiceNumber(),
        userId,
        totalAmount,
        items: {
          create: saleItemsData,
        },
      },
      include: saleInclude,
    });
  });

  return serializeSale(createdSale);
}

async function listSales(currentUser) {
  const where = currentUser.role === 'ADMIN' ? {} : { userId: currentUser.id };

  const sales = await prisma.sale.findMany({
    where,
    include: saleInclude,
    orderBy: { createdAt: 'desc' },
  });

  return sales.map(serializeSale);
}

async function getSaleById(id, currentUser) {
  const sale = await prisma.sale.findUnique({
    where: { id },
    include: saleInclude,
  });

  if (!sale) {
    throw new AppError(404, `Sale with ID ${id} not found`);
  }

  if (currentUser.role !== 'ADMIN' && sale.userId !== currentUser.id) {
    throw new AppError(403, 'You do not have permission to view this sale');
  }

  return serializeSale(sale);
}

module.exports = {
  createSale,
  listSales,
  getSaleById,
};
