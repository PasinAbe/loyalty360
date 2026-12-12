import { Router } from 'express';
import { auth, allow, tenant } from '../middleware/auth.js';
import {
  listCustomers,
  getCustomer,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from '../controllers/customerController.js';

const router = Router();

// Owners and cashiers work with customers inside their own business only.
router.use(auth, allow('owner', 'cashier'), tenant);

router.get('/', listCustomers);
router.post('/', createCustomer);
router.get('/:id', getCustomer);
router.patch('/:id', updateCustomer);
router.delete('/:id', allow('owner'), deleteCustomer);

export default router;
