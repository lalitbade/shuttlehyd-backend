import { Router } from 'express';
import {
  getAnalytics,
  getAllUsers,
  updateUserRole,
  banUser,
  unbanUser,
  deleteMatch,
  deleteTournament,
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();
router.use(protect, authorize('admin', 'moderator'));

router.get('/analytics', getAnalytics);
router.get('/stats', getAnalytics);
router.get('/users', getAllUsers);
router.put('/users/:id/role', authorize('admin'), updateUserRole);
router.put('/users/:id/ban', banUser);
router.put('/users/:id/unban', unbanUser);
router.delete('/matches/:id', deleteMatch);
router.delete('/tournaments/:id', deleteTournament);

export default router;
