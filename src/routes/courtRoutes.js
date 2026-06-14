import { Router } from 'express';
import {
  bookCourt,
  createCourt,
  deleteCourt,
  getCourt,
  getCourts,
  updateCourt,
} from '../controllers/courtController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();
router.get('/', getCourts);
router.get('/:id', getCourt);
router.post('/:id/book', protect, bookCourt);
router.post('/', protect, authorize('admin', 'moderator'), createCourt);
router.put('/:id', protect, authorize('admin', 'moderator'), updateCourt);
router.delete('/:id', protect, authorize('admin', 'moderator'), deleteCourt);

export default router;
