function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function serializeMedicine(medicine) {
  if (!medicine) return null;
  return {
    ...medicine,
    sellingPrice: Number(medicine.sellingPrice),
    purchasePrice: Number(medicine.purchasePrice),
  };
}

function serializeSaleItem(item) {
  if (!item) return null;
  return {
    ...item,
    unitPrice: Number(item.unitPrice),
    subtotal: Number(item.subtotal),
  };
}

function serializeSale(sale) {
  if (!sale) return null;
  return {
    ...sale,
    totalAmount: Number(sale.totalAmount),
    ...(Array.isArray(sale.items)
      ? { items: sale.items.map(serializeSaleItem) }
      : {}),
  };
}

module.exports = {
  sanitizeUser,
  serializeMedicine,
  serializeSaleItem,
  serializeSale,
};
