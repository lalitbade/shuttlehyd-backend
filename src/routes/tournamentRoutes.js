import { Router } from 'express';
import {
  getTournaments,
  getTournament,
  createTournament,
  registerTeam,
  updateTournament,
} from '../controllers/tournamentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = Router();

router.get('/', getTournaments);
router.get('/:id', getTournament);
router.post('/', protect, createTournament);
router.post('/:id/register', protect, registerTeam);
router.put('/:id', protect, authorize('admin', 'moderator'), updateTournament);

export default router;
