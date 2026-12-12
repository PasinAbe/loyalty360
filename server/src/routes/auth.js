import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { login, me } from '../controllers/authController.js';

const router = Router();

router.post('/login', login);
router.get('/me', auth, me);

export default router;
