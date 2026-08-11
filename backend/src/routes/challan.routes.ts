import { Router } from 'express';
import { body } from 'express-validator';
import {
  listChallans,
  getChallan,
  createChallan,
  updateChallan,
  confirmChallan,
  cancelChallan,
} from '../controllers/challan.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth);

const itemsValidation = [
  body('customerId').notEmpty().withMessage('customerId is required'),
  body('items').isArray({ min: 1 }).withMessage('At least one product line item is required'),
  body('items.*.productId').notEmpty().withMessage('Each item needs a productId'),
  body('items.*.quantity').isInt({ gt: 0 }).withMessage('Each item quantity must be a positive integer'),
];

router.get('/', asyncHandler(listChallans));
router.get('/:id', asyncHandler(getChallan));

router.post('/', requireRole('ADMIN', 'SALES'), itemsValidation, validate, asyncHandler(createChallan));

router.put(
  '/:id',
  requireRole('ADMIN', 'SALES'),
  [
    body('items').isArray({ min: 1 }).withMessage('At least one product line item is required'),
    body('items.*.productId').notEmpty().withMessage('Each item needs a productId'),
    body('items.*.quantity').isInt({ gt: 0 }).withMessage('Each item quantity must be a positive integer'),
  ],
  validate,
  asyncHandler(updateChallan)
);

router.post('/:id/confirm', requireRole('ADMIN', 'SALES'), asyncHandler(confirmChallan));
router.post('/:id/cancel', requireRole('ADMIN', 'SALES'), asyncHandler(cancelChallan));

export default router;
