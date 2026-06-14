import User from '../models/User.js';
import Match from '../models/Match.js';
import Tournament from '../models/Tournament.js';
import Group from '../models/Group.js';
import Court from '../models/Court.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  formatMatch,
  formatUser,
  formatTournament,
  formatCommunity,
  formatCourt,
} from '../utils/formatters.js';

export const globalSearch = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) {
    return sendSuccess(res, { players: [], matches: [], tournaments: [], communities: [], courts: [] });
  }

  const regex = { $regex: q, $options: 'i' };

  const [users, matches, tournaments, groups, courts] = await Promise.all([
    User.find({ $or: [{ name: regex }, { email: regex }], isBanned: false })
      .select('name avatar skillLevel stats preferredLocations')
      .limit(10),
    Match.find({ title: regex, status: { $ne: 'Cancelled' } })
      .populate('host', 'name avatar')
      .limit(10),
    Tournament.find({ name: regex }).limit(10),
    Group.find({ $or: [{ name: regex }, { area: regex }] }).limit(10),
    Court.find({ name: regex, isActive: true }).limit(10),
  ]);

  const players = users.map(formatUser);
  const formattedMatches = matches.map(formatMatch);
  const formattedCommunities = groups.map(formatCommunity);
  const formattedCourts = courts.map(formatCourt);

  sendSuccess(res, {
    players,
    matches: formattedMatches,
    tournaments: tournaments.map(formatTournament),
    communities: formattedCommunities,
    courts: formattedCourts,
  });
});
