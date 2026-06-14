import User from '../models/User.js';
import Match from '../models/Match.js';
import Tournament from '../models/Tournament.js';
import Group from '../models/Group.js';
import Court from '../models/Court.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPlatformStats = asyncHandler(async (_req, res) => {
  const [players, matches, tournaments, communities, courts, upcomingMatches] =
    await Promise.all([
      User.countDocuments({ isBanned: false }),
      Match.countDocuments({ status: { $ne: 'Cancelled' } }),
      Tournament.countDocuments(),
      Group.countDocuments(),
      Court.countDocuments({ isActive: true }),
      Match.countDocuments({ status: 'Upcoming', dateTime: { $gte: new Date() } }),
    ]);

  sendSuccess(res, {
    stats: {
      players,
      matches,
      tournaments,
      communities,
      courts,
      upcomingMatches,
    },
  });
});
