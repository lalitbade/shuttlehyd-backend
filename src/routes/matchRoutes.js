import { Router } from 'express';
import {
  getMatches,
  getMatch,
  createMatch,
  joinMatch,
  leaveMatch,
  cancelMatch,
  updateMatchStatus,
  reviewJoinRequest,
} from '../controllers/matchController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', getMatches);
router.get('/:id', getMatch);
router.post('/', protect, createMatch);
router.post('/:id/join', protect, joinMatch);
router.post('/:id/requests/:requestId/review', protect, reviewJoinRequest);
router.post('/:id/leave', protect, leaveMatch);
router.put('/:id/cancel', protect, cancelMatch);
router.put('/:id/status', protect, updateMatchStatus);

export default router;
