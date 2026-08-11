import { Router } from 'express';
import { body } from 'express-validator';
import { login, me } from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.post(
  '/login',
  [body('email').isEmail().withMessage('Valid email required'), body('password').notEmpty().withMessage('Password required')],
  validate,
  asyncHandler(login)
);

router.get('/me', requireAuth, asyncHandler(me));

export default router;
