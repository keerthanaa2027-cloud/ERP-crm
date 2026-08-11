import { Request, Response } from 'express';
import { prisma } from '../config/db';
import { NotFoundError } from '../utils/errors';

// GET /customers?search=&status=&type=&page=&limit=
export async function listCustomers(req: Request, res: Response) {
  const page = Math.max(parseInt(req.query.page as string) || 1, 1);
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const search = (req.query.search as string) || '';
  const status = req.query.status as string | undefined;
  const customerType = req.query.type as string | undefined;

  const where: any = {
    AND: [
      search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { mobile: { contains: search } },
              { businessName: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {},
      status ? { status } : {},
      customerType ? { customerType } : {},
    ],
  };

  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

export async function getCustomer(req: Request, res: Response) {
  const customer = await prisma.customer.findUnique({
    where: { id: req.params.id },
    include: {
      followUps: { orderBy: { createdAt: 'desc' }, include: { createdBy: { select: { name: true } } } },
      challans: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  });
  if (!customer) throw new NotFoundError('Customer not found');
  res.json({ success: true, data: customer });
}

export async function createCustomer(req: Request, res: Response) {
  const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } = req.body;
  const customer = await prisma.customer.create({
    data: {
      name,
      mobile,
      email,
      businessName,
      gstNumber,
      customerType,
      address,
      status: status || 'LEAD',
      followUpDate: followUpDate ? new Date(followUpDate) : null,
      notes,
    },
  });
  res.status(201).json({ success: true, data: customer });
}

export async function updateCustomer(req: Request, res: Response) {
  const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } = req.body;
  const customer = await prisma.customer.update({
    where: { id: req.params.id },
    data: {
      ...(name !== undefined && { name }),
      ...(mobile !== undefined && { mobile }),
      ...(email !== undefined && { email }),
      ...(businessName !== undefined && { businessName }),
      ...(gstNumber !== undefined && { gstNumber }),
      ...(customerType !== undefined && { customerType }),
      ...(address !== undefined && { address }),
      ...(status !== undefined && { status }),
      ...(followUpDate !== undefined && { followUpDate: followUpDate ? new Date(followUpDate) : null }),
      ...(notes !== undefined && { notes }),
    },
  });
  res.json({ success: true, data: customer });
}

export async function addFollowUp(req: Request, res: Response) {
  const { note } = req.body;
  const customer = await prisma.customer.findUnique({ where: { id: req.params.id } });
  if (!customer) throw new NotFoundError('Customer not found');

  const followUp = await prisma.followUp.create({
    data: {
      customerId: customer.id,
      note,
      createdById: req.user!.id,
    },
  });
  res.status(201).json({ success: true, data: followUp });
}
