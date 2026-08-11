import { Router } from 'express';
import { body } from 'express-validator';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  recordStockMovement,
} from '../controllers/product.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

router.get('/', asyncHandler(listProducts));
router.get('/:id', asyncHandler(getProduct));

router.post(
  '/',
  requireRole('ADMIN', 'WAREHOUSE'),
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('sku').notEmpty().withMessage('SKU is required'),
    body('unitPrice').isFloat({ min: 0 }).withMessage('Unit price must be a positive number'),
  ],
  validate,
  asyncHandler(createProduct)
);

router.put('/:id', requireRole('ADMIN', 'WAREHOUSE'), asyncHandler(updateProduct));

router.post(
  '/:id/stock-movements',
  requireRole('ADMIN', 'WAREHOUSE'),
  [
    body('quantity').isInt({ gt: 0 }).withMessage('Quantity must be a positive integer'),
    body('movementType').isIn(['IN', 'OUT']).withMessage('movementType must be IN or OUT'),
  ],
  validate,
  asyncHandler(recordStockMovement)
);

export default router;
