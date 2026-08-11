import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AppError, NotFoundError } from '../utils/errors';

// Generates a human-readable, sequential-looking challan number, e.g. CH-2026-0001
async function generateChallanNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await prisma.challan.count({
    where: { challanNumber: { startsWith: `CH-${year}-` } },
  });
  const next = (count + 1).toString().padStart(4, '0');
  return `CH-${year}-${next}`;
}

export async function listChallans(req: Request, res: Response) {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const status = req.query.status as string | undefined;
  const customerId = req.query.customerId as string | undefined;

  const where: any = {
    ...(status && { status }),
    ...(customerId && { customerId }),
  };

  const [items, total] = await Promise.all([
    prisma.challan.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: { customer: { select: { name: true, mobile: true } }, items: true },
    }),
    prisma.challan.count({ where }),
  ]);

  res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
}

export async function getChallan(req: Request, res: Response) {
  const challan = await prisma.challan.findUnique({
    where: { id: req.params.id },
    include: { customer: true, items: true, createdBy: { select: { name: true } } },
  });
  if (!challan) throw new NotFoundError('Challan not found');
  res.json({ success: true, data: challan });
}

// POST /challans - always created as DRAFT. Body: { customerId, items: [{ productId, quantity }] }
export async function createChallan(req: Request, res: Response) {
  const { customerId, items } = req.body as { customerId: string; items: { productId: string; quantity: number }[] };

  const customer = await prisma.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new NotFoundError('Customer not found');

  const products = await prisma.product.findMany({ where: { id: { in: items.map((i) => i.productId) } } });
  if (products.length !== items.length) {
    throw new AppError('One or more products in the challan could not be found', 400);
  }

  const challanNumber = await generateChallanNumber();
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);

  const challan = await prisma.challan.create({
    data: {
      challanNumber,
      customerId,
      totalQuantity,
      status: 'DRAFT',
      createdById: req.user!.id,
      items: {
        create: items.map((i) => {
          const product = products.find((p) => p.id === i.productId)!;
          return {
            productId: product.id,
            productNameSnapshot: product.name, // snapshot so future product edits don't rewrite history
            skuSnapshot: product.sku,
            unitPriceSnapshot: product.unitPrice,
            quantity: i.quantity,
          };
        }),
      },
    },
    include: { items: true },
  });

  res.status(201).json({ success: true, data: challan });
}

// PUT /challans/:id - edit a DRAFT challan's items (cannot edit once CONFIRMED/CANCELLED)
export async function updateChallan(req: Request, res: Response) {
  const { items } = req.body as { items: { productId: string; quantity: number }[] };
  const challan = await prisma.challan.findUnique({ where: { id: req.params.id } });
  if (!challan) throw new NotFoundError('Challan not found');
  if (challan.status !== 'DRAFT') {
    throw new AppError(`Cannot edit a challan with status ${challan.status}. Only DRAFT challans can be edited.`, 400);
  }

  const products = await prisma.product.findMany({ where: { id: { in: items.map((i) => i.productId) } } });
  if (products.length !== items.length) {
    throw new AppError('One or more products in the challan could not be found', 400);
  }

  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);

  const updated = await prisma.$transaction(async (tx) => {
    await tx.challanItem.deleteMany({ where: { challanId: challan.id } });
    return tx.challan.update({
      where: { id: challan.id },
      data: {
        totalQuantity,
        items: {
          create: items.map((i) => {
            const product = products.find((p) => p.id === i.productId)!;
            return {
              productId: product.id,
              productNameSnapshot: product.name,
              skuSnapshot: product.sku,
              unitPriceSnapshot: product.unitPrice,
              quantity: i.quantity,
            };
          }),
        },
      },
      include: { items: true },
    });
  });

  res.json({ success: true, data: updated });
}

// POST /challans/:id/confirm - the core business rule:
// stock is only ever reduced here, atomically, and never allowed to go negative.
export async function confirmChallan(req: Request, res: Response) {
  const challanId = req.params.id;

  const result = await prisma.$transaction(async (tx) => {
    const challan = await tx.challan.findUnique({ where: { id: challanId }, include: { items: true } });
    if (!challan) throw new NotFoundError('Challan not found');
    if (challan.status !== 'DRAFT') {
      throw new AppError(`Only DRAFT challans can be confirmed. This challan is ${challan.status}.`, 400);
    }

    // Check stock availability for every line item BEFORE reducing anything
    for (const item of challan.items) {
      const product = await tx.product.findUnique({ where: { id: item.productId } });
      if (!product) throw new NotFoundError(`Product ${item.skuSnapshot} no longer exists`);
      if (product.stock < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${product.name} (SKU: ${product.sku}). Available: ${product.stock}, requested: ${item.quantity}.`,
          400
        );
      }
    }

    // All checks passed - now actually reduce stock and log each movement
    for (const item of challan.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
      await tx.stockMovement.create({
        data: {
          productId: item.productId,
          quantity: item.quantity,
          movementType: 'OUT',
          reason: `Challan ${challan.challanNumber} confirmed`,
          createdById: req.user!.id,
        },
      });
    }

    return tx.challan.update({
      where: { id: challanId },
      data: { status: 'CONFIRMED' },
      include: { items: true, customer: { select: { name: true } } },
    });
  });

  res.json({ success: true, data: result });
}

// POST /challans/:id/cancel - only a DRAFT can be cancelled (a CONFIRMED one already reduced stock)
export async function cancelChallan(req: Request, res: Response) {
  const challan = await prisma.challan.findUnique({ where: { id: req.params.id } });
  if (!challan) throw new NotFoundError('Challan not found');
  if (challan.status === 'CONFIRMED') {
    throw new AppError('A CONFIRMED challan cannot be cancelled directly. Please create a stock-return movement instead.', 400);
  }
  const updated = await prisma.challan.update({ where: { id: req.params.id }, data: { status: 'CANCELLED' } });
  res.json({ success: true, data: updated });
}
