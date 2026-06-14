import User from '../models/User.js';
import Match from '../models/Match.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatUser, formatMatch } from '../utils/formatters.js';

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select('-password')
    .populate('groups', 'name slug area memberCount');
  if (!user) return sendError(res, 'User not found', 404);
  sendSuccess(res, { user: formatUser(user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'bio', 'skillLevel', 'preferredLocations', 'availability', 'avatar'];
  const updates = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  });
  if (req.body.location) updates.preferredLocations = [req.body.location];

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
  sendSuccess(res, { user: formatUser(user) });
});

export const getMatchHistory = asyncHandler(async (req, res) => {
  const matches = await Match.find({
    $or: [{ players: req.params.id }, { host: req.params.id }],
    status: 'Completed',
  })
    .populate('host', 'name avatar')
    .sort('-dateTime')
    .limit(20);

  sendSuccess(res, { matches: matches.map(formatMatch) });
});

export const searchPlayers = asyncHandler(async (req, res) => {
  const { q, skillLevel, area } = req.query;
  const filter = { isBanned: false };
  if (q) filter.name = { $regex: q, $options: 'i' };
  if (skillLevel) {
    const cap = skillLevel.charAt(0).toUpperCase() + skillLevel.slice(1).toLowerCase();
    filter.skillLevel = cap;
  }
  if (area) filter.preferredLocations = area;

  const users = await User.find(filter)
    .select('name avatar skillLevel stats preferredLocations')
    .limit(20);

  sendSuccess(res, { users: users.map(formatUser), players: users.map(formatUser) });
});

export const getRecommendedPlayers = asyncHandler(async (req, res) => {
  const users = await User.find({
    _id: { $ne: req.user._id },
    skillLevel: req.user.skillLevel,
    isBanned: false,
  })
    .select('name avatar skillLevel stats')
    .limit(6);

  sendSuccess(res, { users: users.map(formatUser) });
});
