import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/db';

async function main() {
  const password = 'Password123!';
  const passwordHash = await bcrypt.hash(password, 10);

  const users = [
    { name: 'Admin User', email: 'admin@erp.test', role: 'ADMIN' as const },
    { name: 'Sales User', email: 'sales@erp.test', role: 'SALES' as const },
    { name: 'Warehouse User', email: 'warehouse@erp.test', role: 'WAREHOUSE' as const },
    { name: 'Accounts User', email: 'accounts@erp.test', role: 'ACCOUNTS' as const },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, passwordHash },
    });
  }

  // A couple of sample products so the challan flow has something to work with
  await prisma.product.upsert({
    where: { sku: 'SKU-001' },
    update: {},
    create: { name: 'Steel Rod 10mm', sku: 'SKU-001', category: 'Raw Material', unitPrice: 450, stock: 200, minStock: 20, location: 'Warehouse A' },
  });
  await prisma.product.upsert({
    where: { sku: 'SKU-002' },
    update: {},
    create: { name: 'Cement Bag 50kg', sku: 'SKU-002', category: 'Building Material', unitPrice: 380, stock: 500, minStock: 50, location: 'Warehouse B' },
  });

  console.log('Seed complete. Test login credentials (all use the same password):');
  users.forEach((u) => console.log(`  ${u.role}: ${u.email} / ${password}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
