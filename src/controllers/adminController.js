import User from '../models/User.js';
import Match from '../models/Match.js';
import Tournament from '../models/Tournament.js';
import Group from '../models/Group.js';
import Court from '../models/Court.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatUser } from '../utils/formatters.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const [users, matches, tournaments, groups, courts, activeUsers, upcomingMatches] =
    await Promise.all([
      User.countDocuments(),
      Match.countDocuments(),
      Tournament.countDocuments(),
      Group.countDocuments(),
      Court.countDocuments(),
      User.countDocuments({ 'stats.matchesPlayed': { $gt: 0 } }),
      Match.countDocuments({ status: 'Upcoming' }),
    ]);

  const analytics = {
    users,
    matches,
    tournaments,
    groups,
    courts,
    activeUsers,
    upcomingMatches,
  };

  const stats = [
    { label: 'Total users', value: String(users), icon: 'Users' },
    { label: 'Active matches', value: String(upcomingMatches), icon: 'Swords' },
    { label: 'Tournaments', value: String(tournaments), icon: 'Trophy' },
    { label: 'Courts', value: String(courts), icon: 'MapPin' },
  ];

  sendSuccess(res, { analytics, stats });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('-password').sort('-createdAt').limit(100);
  sendSuccess(res, { users: users.map(formatUser) });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;
  const allowedRoles = ['user', 'moderator', 'admin'];
  if (!allowedRoles.includes(role)) return sendError(res, 'Invalid role', 400);

  const user = await User.findById(req.params.id);
  if (!user) return sendError(res, 'User not found', 404);

  if (user.role === 'admin' && role !== 'admin') {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount <= 1) return sendError(res, 'At least one admin account is required', 400);
  }

  user.role = role;
  if (role === 'admin') user.isVerified = true;
  await user.save();

  sendSuccess(res, { user: formatUser(user) }, 200, 'User role updated');
});

export const banUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBanned: true }, { new: true });
  if (!user) return sendError(res, 'User not found', 404);
  sendSuccess(res, { user: formatUser(user) }, 200, 'User banned');
});

export const unbanUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isBanned: false }, { new: true });
  sendSuccess(res, { user: formatUser(user) }, 200, 'User unbanned');
});

export const deleteMatch = asyncHandler(async (req, res) => {
  await Match.findByIdAndDelete(req.params.id);
  sendSuccess(res, null, 200, 'Match deleted');
});

export const deleteTournament = asyncHandler(async (req, res) => {
  await Tournament.findByIdAndDelete(req.params.id);
  sendSuccess(res, null, 200, 'Tournament deleted');
});
