const { PrismaClient, Role } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

  // 1. Seed Users (ADMIN and CASHIER)
  const adminPasswordHash = await bcrypt.hash('Admin@123456', saltRounds);
  const cashierPasswordHash = await bcrypt.hash('Cashier@123456', saltRounds);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@pharmacy.local' },
    update: {},
    create: {
      name: 'Pharmacy Admin',
      email: 'admin@pharmacy.local',
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    select: { id: true, name: true, email: true, role: true },
  });

  const cashier = await prisma.user.upsert({
    where: { email: 'cashier@pharmacy.local' },
    update: {},
    create: {
      name: 'Main Cashier',
      email: 'cashier@pharmacy.local',
      passwordHash: cashierPasswordHash,
      role: Role.CASHIER,
    },
    select: { id: true, name: true, email: true, role: true },
  });

  // 2. Seed Categories
  const categoryNames = ['Painkillers', 'Antibiotics', 'Vitamins & Supplements', 'Allergy & Cold'];
  const categories = [];
  for (const name of categoryNames) {
    const category = await prisma.category.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    categories.push(category);
  }

  // 3. Seed Suppliers
  const suppliersData = [
    { name: 'Al-Shifa Pharma Supply', phone: '+966500000001', email: 'orders@alshifa.local' },
    { name: 'MedCare Distributors', phone: '+966500000002', email: 'sales@medcare.local' },
  ];
  const suppliers = [];
  for (const s of suppliersData) {
    const supplier = await prisma.supplier.upsert({
      where: { email: s.email },
      update: {},
      create: s,
    });
    suppliers.push(supplier);
  }

  // 4. Seed Medicines (barcodes MED-0001..MED-0005 so MED-1001 remains free for Postman tests)
  const medicinesData = [
    {
      name: 'Ibuprofen 400mg',
      barcode: 'MED-0001',
      description: 'Anti-inflammatory and pain relief tablets',
      sellingPrice: 3.5,
      purchasePrice: 2.0,
      stockQuantity: 120,
      expiryDate: new Date('2028-06-30'),
      isActive: true,
      categoryId: categories[0].id,
      supplierId: suppliers[0].id,
    },
    {
      name: 'Amoxicillin 500mg',
      barcode: 'MED-0002',
      description: 'Broad-spectrum antibiotic capsules',
      sellingPrice: 8.75,
      purchasePrice: 5.5,
      stockQuantity: 60,
      expiryDate: new Date('2027-12-31'),
      isActive: true,
      categoryId: categories[1].id,
      supplierId: suppliers[0].id,
    },
    {
      name: 'Vitamin C 1000mg',
      barcode: 'MED-0003',
      description: 'Effervescent immune support tablets',
      sellingPrice: 5.0,
      purchasePrice: 3.0,
      stockQuantity: 85,
      expiryDate: new Date('2028-03-15'),
      isActive: true,
      categoryId: categories[2].id,
      supplierId: suppliers[1].id,
    },
    {
      name: 'Cetirizine 10mg',
      barcode: 'MED-0004',
      description: 'Non-drowsy allergy relief',
      sellingPrice: 4.25,
      purchasePrice: 2.4,
      stockQuantity: 8,
      expiryDate: new Date('2027-09-01'),
      isActive: true,
      categoryId: categories[3].id,
      supplierId: suppliers[1].id,
    },
    {
      name: 'Discontinued Cough Syrup',
      barcode: 'MED-0005',
      description: 'Inactive sample medicine for visibility checks',
      sellingPrice: 6.0,
      purchasePrice: 3.5,
      stockQuantity: 15,
      expiryDate: new Date('2027-05-01'),
      isActive: false,
      categoryId: categories[3].id,
      supplierId: suppliers[1].id,
    },
  ];

  const medicines = [];
  for (const med of medicinesData) {
    const medicine = await prisma.medicine.upsert({
      where: { barcode: med.barcode },
      update: {},
      create: med,
    });
    medicines.push(medicine);
  }

  console.log('Seed completed successfully:', {
    users: [admin.email, cashier.email],
    categoriesCount: categories.length,
    suppliersCount: suppliers.length,
    medicinesCount: medicines.length,
  });
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
