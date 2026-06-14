import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  getMatchHistory,
  searchPlayers,
  getRecommendedPlayers,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/search', protect, searchPlayers);
router.get('/recommended', protect, getRecommendedPlayers);
router.get('/:id', getProfile);
router.get('/:id/matches', getMatchHistory);
router.put('/profile', protect, updateProfile);

export default router;
