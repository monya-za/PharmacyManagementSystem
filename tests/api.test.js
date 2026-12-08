process.env.NODE_ENV = 'test';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/config/prisma');

describe('Pharmacy Management REST API', () => {
  let adminToken;
  let cashierToken;
  let createdCategoryId;
  let createdSupplierId;
  let createdMedicineId;
  let createdUserId;
  let createdSaleIds = [];

  const uniqueTag = Date.now();
  const testBarcode = `TEST-MED-${uniqueTag}`;
  const testEmail = `cashier.test.${uniqueTag}@pharmacy.local`;
  const testCategoryName = `TestCategory-${uniqueTag}`;
  const testSupplierEmail = `supplier.${uniqueTag}@pharmacy.local`;

  before(async () => {
    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@pharmacy.local',
      password: 'Admin@123456',
    });
    assert.equal(adminLogin.status, 200);
    adminToken = adminLogin.body.data.token;

    const cashierLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'cashier@pharmacy.local',
      password: 'Cashier@123456',
    });
    assert.equal(cashierLogin.status, 200);
    cashierToken = cashierLogin.body.data.token;
  });

  after(async () => {
    if (createdSaleIds.length > 0) {
      await prisma.sale.deleteMany({ where: { id: { in: createdSaleIds } } });
    }
    if (createdMedicineId) {
      await prisma.medicine.deleteMany({ where: { id: createdMedicineId } });
    }
    if (createdCategoryId) {
      await prisma.category.deleteMany({ where: { id: createdCategoryId } });
    }
    if (createdSupplierId) {
      await prisma.supplier.deleteMany({ where: { id: createdSupplierId } });
    }
    if (createdUserId) {
      await prisma.user.deleteMany({ where: { id: createdUserId } });
    }
    await prisma.$disconnect();
  });

  it('GET /api/v1/health returns 200 and connected database status', async () => {
    const res = await request(app).get('/api/v1/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });

  it('GET /api/v1/medicines returns 200 and only active medicines for public users', async () => {
    const res = await request(app).get('/api/v1/medicines');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.data.length >= 1);
    for (const med of res.body.data) {
      assert.equal(med.isActive, true);
    }
  });

  it('GET /api/v1/medicines?search=Ibuprofen filters active medicines by search query', async () => {
    const res = await request(app).get('/api/v1/medicines?search=Ibuprofen');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.some((m) => m.name.includes('Ibuprofen')));
  });

  it('POST /api/v1/auth/login with valid credentials returns 200, JWT, and safe user data', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@pharmacy.local',
      password: 'Admin@123456',
    });
    assert.equal(res.status, 200);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, 'admin@pharmacy.local');
    assert.equal(res.body.data.user.role, 'ADMIN');
    assert.equal(res.body.data.user.passwordHash, undefined);
  });

  it('POST /api/v1/auth/login with wrong password returns 401 without revealing account details', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@pharmacy.local',
      password: 'WrongPassword!',
    });
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, 'Invalid email or password');
    assert.equal(res.body.data, undefined);
  });

  it('GET /api/v1/auth/me without token returns 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('GET /api/v1/auth/me with valid token returns current user without passwordHash', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.email, 'cashier@pharmacy.local');
    assert.equal(res.body.data.passwordHash, undefined);
  });

  it('POST /api/v1/auth/register allows ADMIN to create employee and rejects CASHIER with 403', async () => {
    const forbidden = await request(app)
      .post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        name: 'Unauthorized Cashier',
        email: testEmail,
        password: 'Password@123',
        role: 'CASHIER',
      });
    assert.equal(forbidden.status, 403);

    const created = await request(app)
      .post('/api/v1/auth/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Employee',
        email: testEmail,
        password: 'Password@123',
        role: 'CASHIER',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.email, testEmail);
    assert.equal(created.body.data.passwordHash, undefined);
    createdUserId = created.body.data.id;
  });

  it('POST /api/v1/categories & /api/v1/suppliers allow ADMIN creation and listing', async () => {
    const catRes = await request(app)
      .post('/api/v1/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: testCategoryName });
    assert.equal(catRes.status, 201);
    createdCategoryId = catRes.body.data.id;

    const listCat = await request(app).get('/api/v1/categories');
    assert.equal(listCat.status, 200);
    assert.ok(listCat.body.data.some((c) => c.id === createdCategoryId));

    const supRes = await request(app)
      .post('/api/v1/suppliers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Supplier Co',
        phone: '+966501234567',
        email: testSupplierEmail,
      });
    assert.equal(supRes.status, 201);
    createdSupplierId = supRes.body.data.id;

    const listSup = await request(app)
      .get('/api/v1/suppliers')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listSup.status, 200);
    assert.ok(listSup.body.data.some((s) => s.id === createdSupplierId));
  });

  it('CASHIER trying to add a medicine returns 403', async () => {
    const res = await request(app)
      .post('/api/v1/medicines')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        name: 'Unauthorized Medicine',
        barcode: `UNAUTH-${uniqueTag}`,
        sellingPrice: 5,
        purchasePrice: 3,
        stockQuantity: 10,
        categoryId: 1,
      });
    assert.equal(res.status, 403);
  });

  it('Negative price or stock quantity returns 400 and does not save data', async () => {
    const negPrice = await request(app)
      .post('/api/v1/medicines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Invalid Price Med',
        barcode: `NEG-PRICE-${uniqueTag}`,
        sellingPrice: -2.5,
        purchasePrice: 1.5,
        stockQuantity: 10,
        categoryId: 1,
      });
    assert.equal(negPrice.status, 400);

    const negQty = await request(app)
      .post('/api/v1/medicines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Invalid Qty Med',
        barcode: `NEG-QTY-${uniqueTag}`,
        sellingPrice: 2.5,
        purchasePrice: 1.5,
        stockQuantity: -5,
        categoryId: 1,
      });
    assert.equal(negQty.status, 400);

    const notSaved = await prisma.medicine.findUnique({
      where: { barcode: `NEG-PRICE-${uniqueTag}` },
    });
    assert.equal(notSaved, null);
  });

  it('ADMIN creates medicine, duplicate barcode returns 409, and PATCH updates medicine', async () => {
    const createRes = await request(app)
      .post('/api/v1/medicines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Test Paracetamol 500mg',
        barcode: testBarcode,
        sellingPrice: 2.5,
        purchasePrice: 1.5,
        stockQuantity: 10,
        categoryId: createdCategoryId || 1,
        supplierId: createdSupplierId || null,
      });
    assert.equal(createRes.status, 201);
    createdMedicineId = createRes.body.data.id;
    assert.equal(createRes.body.data.sellingPrice, 2.5);

    const duplicateRes = await request(app)
      .post('/api/v1/medicines')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Duplicate Barcode Med',
        barcode: testBarcode,
        sellingPrice: 3.0,
        purchasePrice: 1.5,
        stockQuantity: 20,
        categoryId: createdCategoryId || 1,
      });
    assert.equal(duplicateRes.status, 409);

    const patchRes = await request(app)
      .patch(`/api/v1/medicines/${createdMedicineId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ stockQuantity: 12 });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.stockQuantity, 12);
  });

  it('Selling quantity greater than stock is rejected (400) and stock remains unchanged', async () => {
    const beforeMed = await prisma.medicine.findUnique({
      where: { id: createdMedicineId },
    });

    const saleRes = await request(app)
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [{ medicineId: createdMedicineId, quantity: 999 }],
      });
    assert.equal(saleRes.status, 400);

    const afterMed = await prisma.medicine.findUnique({
      where: { id: createdMedicineId },
    });
    assert.equal(afterMed.stockQuantity, beforeMed.stockQuantity);
  });

  it('Failure inside multi-item sale rolls back the whole transaction with no partial invoice', async () => {
    const med1 = await prisma.medicine.findUnique({ where: { barcode: 'MED-0001' } });
    const medBeforeStock = med1.stockQuantity;
    const salesCountBefore = await prisma.sale.count();

    // Item 1 is valid and has enough stock; Item 2 fails due to excessive quantity
    const res = await request(app)
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [
          { medicineId: med1.id, quantity: 2 },
          { medicineId: createdMedicineId, quantity: 500 },
        ],
      });

    assert.equal(res.status, 400);

    const med1After = await prisma.medicine.findUnique({ where: { id: med1.id } });
    const salesCountAfter = await prisma.sale.count();

    // Item 1 stock must NOT be decremented and no Sale row may be saved
    assert.equal(med1After.stockQuantity, medBeforeStock);
    assert.equal(salesCountAfter, salesCountBefore);
  });

  it('Successful sale decrements stock, computes totals, and enforces CASHIER vs ADMIN visibility', async () => {
    const medBefore = await prisma.medicine.findUnique({
      where: { id: createdMedicineId },
    });

    const saleRes = await request(app)
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${cashierToken}`)
      .send({
        items: [{ medicineId: createdMedicineId, quantity: 3 }],
      });
    assert.equal(saleRes.status, 201);
    assert.equal(saleRes.body.data.totalAmount, 7.5);
    assert.equal(saleRes.body.data.items.length, 1);
    assert.equal(saleRes.body.data.items[0].unitPrice, 2.5);
    assert.equal(saleRes.body.data.items[0].subtotal, 7.5);
    createdSaleIds.push(saleRes.body.data.id);

    const medAfter = await prisma.medicine.findUnique({
      where: { id: createdMedicineId },
    });
    assert.equal(medAfter.stockQuantity, medBefore.stockQuantity - 3);

    // Admin creates a sale too
    const adminSaleRes = await request(app)
      .post('/api/v1/sales')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [{ medicineId: createdMedicineId, quantity: 1 }],
      });
    assert.equal(adminSaleRes.status, 201);
    createdSaleIds.push(adminSaleRes.body.data.id);

    // CASHIER sees only their own sales
    const cashierList = await request(app)
      .get('/api/v1/sales')
      .set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(cashierList.status, 200);
    assert.ok(
      cashierList.body.data.every(
        (s) => s.user.email === 'cashier@pharmacy.local'
      )
    );

    // ADMIN sees all sales including cashier's and admin's
    const adminList = await request(app)
      .get('/api/v1/sales')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminList.status, 200);
    assert.ok(adminList.body.data.some((s) => s.id === saleRes.body.data.id));
    assert.ok(
      adminList.body.data.some((s) => s.id === adminSaleRes.body.data.id)
    );
  });

  it('DELETE /api/v1/medicines/:id disables medicine and hides it from public endpoints', async () => {
    const delRes = await request(app)
      .delete(`/api/v1/medicines/${createdMedicineId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.data.isActive, false);

    const publicGet = await request(app).get(
      `/api/v1/medicines/${createdMedicineId}`
    );
    assert.equal(publicGet.status, 404);
  });

  it('GET /api/v1/dashboard/summary requires ADMIN and returns JSON summary', async () => {
    const cashierForbidden = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${cashierToken}`);
    assert.equal(cashierForbidden.status, 403);

    const adminSummary = await request(app)
      .get('/api/v1/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminSummary.status, 200);
    assert.ok(adminSummary.body.data.inventory);
    assert.ok(adminSummary.body.data.catalog);
    assert.ok(adminSummary.body.data.sales);
  });

  it('Requesting non-existent ID returns 404', async () => {
    const medRes = await request(app).get('/api/v1/medicines/999999');
    assert.equal(medRes.status, 404);

    const saleRes = await request(app)
      .get('/api/v1/sales/999999')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(saleRes.status, 404);
  });
});
