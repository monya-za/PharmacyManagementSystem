const prisma = require('../config/prisma');
const { serializeMedicine, serializeSale } = require('../utils/serializers');

const LOW_STOCK_THRESHOLD = 10;
const EXPIRY_WARNING_DAYS = 30;

async function getDashboardSummary() {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const expiryCutoff = new Date(now.getTime() + EXPIRY_WARNING_DAYS * 24 * 60 * 60 * 1000);

  const [
    totalMedicines,
    activeMedicines,
    inactiveMedicines,
    lowStockMedicines,
    expiringSoonMedicines,
    totalCategories,
    totalSuppliers,
    totalUsers,
    salesAggregate,
    todaySalesAggregate,
    recentSales,
    topSellingGroups,
  ] = await Promise.all([
    prisma.medicine.count(),
    prisma.medicine.count({ where: { isActive: true } }),
    prisma.medicine.count({ where: { isActive: false } }),
    prisma.medicine.findMany({
      where: { isActive: true, stockQuantity: { lte: LOW_STOCK_THRESHOLD } },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { stockQuantity: 'asc' },
    }),
    prisma.medicine.findMany({
      where: {
        isActive: true,
        expiryDate: { not: null, lte: expiryCutoff },
      },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { expiryDate: 'asc' },
    }),
    prisma.category.count(),
    prisma.supplier.count(),
    prisma.user.count(),
    prisma.sale.aggregate({
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.sale.aggregate({
      where: { createdAt: { gte: startOfToday } },
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.sale.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        _count: { select: { items: true } },
      },
    }),
    prisma.saleItem.groupBy({
      by: ['medicineId'],
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: 'desc' } },
      take: 5,
    }),
  ]);

  // Hydrate medicine details for top selling items
  const topMedicineIds = topSellingGroups.map((g) => g.medicineId);
  const topMedicinesList = topMedicineIds.length
    ? await prisma.medicine.findMany({
        where: { id: { in: topMedicineIds } },
        select: { id: true, name: true, barcode: true },
      })
    : [];
  const medicineMap = new Map(topMedicinesList.map((m) => [m.id, m]));

  const topSellingMedicines = topSellingGroups.map((group) => ({
    medicineId: group.medicineId,
    name: medicineMap.get(group.medicineId)?.name || 'Unknown',
    barcode: medicineMap.get(group.medicineId)?.barcode || null,
    totalQuantitySold: group._sum.quantity || 0,
    totalRevenue: Number(group._sum.subtotal || 0),
  }));

  return {
    inventory: {
      totalMedicines,
      activeMedicines,
      inactiveMedicines,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
      lowStockCount: lowStockMedicines.length,
      lowStockMedicines: lowStockMedicines.map(serializeMedicine),
      expiringSoonDays: EXPIRY_WARNING_DAYS,
      expiringSoonCount: expiringSoonMedicines.length,
      expiringSoonMedicines: expiringSoonMedicines.map(serializeMedicine),
    },
    catalog: {
      totalCategories,
      totalSuppliers,
      totalUsers,
    },
    sales: {
      totalSalesCount: salesAggregate._count.id,
      totalRevenue: Number(salesAggregate._sum.totalAmount || 0),
      todaySalesCount: todaySalesAggregate._count.id,
      todayRevenue: Number(todaySalesAggregate._sum.totalAmount || 0),
      topSellingMedicines,
      recentSales: recentSales.map(serializeSale),
    },
  };
}

module.exports = {
  getDashboardSummary,
};
