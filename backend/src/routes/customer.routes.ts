import { Router } from 'express';
import { body } from 'express-validator';
import {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  addFollowUp,
} from '../controllers/customer.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(requireAuth); // every customer route requires login

router.get('/', asyncHandler(listCustomers));
router.get('/:id', asyncHandler(getCustomer));

router.post(
  '/',
  requireRole('ADMIN', 'SALES'),
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('mobile').notEmpty().withMessage('Mobile number is required'),
    body('customerType').isIn(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR']).withMessage('Invalid customer type'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Invalid email'),
  ],
  validate,
  asyncHandler(createCustomer)
);

router.put('/:id', requireRole('ADMIN', 'SALES'), asyncHandler(updateCustomer));

router.post(
  '/:id/followups',
  requireRole('ADMIN', 'SALES'),
  [body('note').notEmpty().withMessage('Note is required')],
  validate,
  asyncHandler(addFollowUp)
);

export default router;
