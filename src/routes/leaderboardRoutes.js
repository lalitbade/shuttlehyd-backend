import { Router } from 'express';
import { getLeaderboards, getWeeklyLeaderboard } from '../controllers/leaderboardController.js';

const router = Router();
router.get('/', getLeaderboards);
router.get('/weekly', getWeeklyLeaderboard);

export default router;
