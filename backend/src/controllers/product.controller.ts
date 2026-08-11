import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { AppError, NotFoundError } from '../utils/errors';

export async function listProducts(req: Request, res: Response) {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const search = (req.query.search as string) || '';
  const lowStock = req.query.lowStock === 'true';

  const where: any = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { sku: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {},
    ],
  };

  let items = await prisma.product.findMany({
    where,
    skip: (page - 1) * limit,
    take: limit,
    orderBy: { name: 'asc' },
  });
  const total = await prisma.product.count({ where });

  if (lowStock) {
    items = items.filter((p) => p.stock <= p.minStock);
  }

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getProduct(req: Request, res: Response) {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { stockMovements: { orderBy: { createdAt: 'desc' }, take: 20, include: { createdBy: { select: { name: true } } } } },
  });
  if (!product) throw new NotFoundError('Product not found');
  res.json({ success: true, data: product });
}

export async function createProduct(req: Request, res: Response) {
  const { name, sku, category, unitPrice, stock, minStock, location } = req.body;
  const product = await prisma.product.create({
    data: {
      name,
      sku,
      category,
      unitPrice,
      stock: stock ?? 0,
      minStock: minStock ?? 0,
      location,
    },
  });
  res.status(201).json({ success: true, data: product });
}

export async function updateProduct(req: Request, res: Response) {
  const { name, sku, category, unitPrice, minStock, location } = req.body;
  // NOTE: stock itself is not edited directly here on purpose -
  // it should only change via recordStockMovement so the movement log stays accurate.
  const product = await prisma.product.update({
    where: { id: req.params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(sku !== undefined && { sku }),
      ...(category !== undefined && { category }),
      ...(unitPrice !== undefined && { unitPrice }),
      ...(minStock !== undefined && { minStock }),
      ...(location !== undefined && { location }),
    },
  });
  res.json({ success: true, data: product });
}

// POST /products/:id/stock-movements - the only sanctioned way to change stock manually
export async function recordStockMovement(req: Request, res: Response) {
  const { quantity, movementType, reason } = req.body;
  const productId = req.params.id;

  const result = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({ where: { id: productId } });
    if (!product) throw new NotFoundError('Product not found');

    const newStock = movementType === 'IN' ? product.stock + quantity : product.stock - quantity;
    if (newStock < 0) {
      throw new AppError(`Insufficient stock. Current stock is ${product.stock}, cannot remove ${quantity}.`, 400);
    }

    const updated = await tx.product.update({ where: { id: productId }, data: { stock: newStock } });
    const movement = await tx.stockMovement.create({
      data: {
        productId,
        quantity,
        movementType,
        reason,
        createdById: req.user!.id,
      },
    });
    return { product: updated, movement };
  });

  res.status(201).json({ success: true, data: result });
}
