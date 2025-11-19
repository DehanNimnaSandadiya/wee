import { Router } from 'express';
import {
  updateProfile,
  getUserById,
  searchUsers,
  addDeviceToken,
  getAllUsers,
} from '../controllers/userController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate); // All routes require authentication

router.put('/profile', updateProfile);
router.get('/all', getAllUsers);
router.get('/search', searchUsers);
router.get('/:userId', getUserById);
router.post('/device-token', addDeviceToken);

export default router;

