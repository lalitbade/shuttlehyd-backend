import Court from '../models/Court.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatCourt } from '../utils/formatters.js';

export const getCourts = asyncHandler(async (req, res) => {
  const { area, q, minRating } = req.query;
  const filter = { isActive: true };
  if (area) filter['location.area'] = area;
  if (minRating) filter.rating = { $gte: parseFloat(minRating) };
  if (q) filter.name = { $regex: q, $options: 'i' };

  const courts = await Court.find(filter).sort('-rating');
  sendSuccess(res, { courts: courts.map(formatCourt) });
});

export const getCourt = asyncHandler(async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) return sendError(res, 'Court not found', 404);
  sendSuccess(res, { court: formatCourt(court) });
});

export const bookCourt = asyncHandler(async (req, res) => {
  const court = await Court.findById(req.params.id);
  if (!court) return sendError(res, 'Court not found', 404);

  sendSuccess(
    res,
    {
      booking: {
        courtId: court._id,
        courtName: court.name,
        date: req.body.date,
        slot: req.body.slot,
        status: 'pending',
        message: 'Booking request received. Court will confirm shortly.',
      },
    },
    201,
    'Booking request submitted'
  );
});

export const createCourt = asyncHandler(async (req, res) => {
  const court = await Court.create(req.body);
  sendSuccess(res, { court: formatCourt(court) }, 201, 'Court created');
});

export const updateCourt = asyncHandler(async (req, res) => {
  const court = await Court.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!court) return sendError(res, 'Court not found', 404);
  sendSuccess(res, { court: formatCourt(court) }, 200, 'Court updated');
});

export const deleteCourt = asyncHandler(async (req, res) => {
  const court = await Court.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!court) return sendError(res, 'Court not found', 404);
  sendSuccess(res, { court: formatCourt(court) }, 200, 'Court removed');
});
