import User from '../models/User.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatLeaderboardEntry } from '../utils/formatters.js';

export const getLeaderboards = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit || '25', 10), 100);
  const users = await User.find({ isBanned: false })
    .select('name avatar skillLevel stats preferredLocations')
    .lean();

  const entries = users
    .map((user) => {
      const matchesPlayed = user.stats?.matchesPlayed || 0;
      const wins = user.stats?.wins || 0;
      const losses = user.stats?.losses || 0;
      const winRate = matchesPlayed > 0 ? wins / matchesPlayed : 0;
      const score = wins * 30 + matchesPlayed * 5 - losses * 3 + Math.round(winRate * 20);

      return {
        user,
        score: Math.max(score, 0),
        wins,
        matchesPlayed,
        winRate,
      };
    })
    .sort((a, b) => b.score - a.score || b.wins - a.wins || b.matchesPlayed - a.matchesPlayed)
    .slice(0, limit)
    .map((entry, index) => formatLeaderboardEntry({ ...entry, rank: index + 1 }, index));

  sendSuccess(res, {
    leaderboard: { type: req.query.type || 'overall', entries, generatedAt: new Date() },
    entries,
    players: entries,
  });
});

export const getWeeklyLeaderboard = asyncHandler(async (req, res) => {
  const users = await User.find({ isBanned: false })
    .select('name avatar skillLevel stats preferredLocations')
    .lean();

  const entries = users
    .map((user) => {
      const matchesPlayed = user.stats?.matchesPlayed || 0;
      const wins = user.stats?.wins || 0;
      const losses = user.stats?.losses || 0;
      const activityBonus = Math.min(matchesPlayed, 10) * 5;
      const score = wins * 25 + activityBonus - losses * 2;
      return { user, score: Math.max(score, 0), wins, matchesPlayed };
    })
    .sort((a, b) => b.score - a.score || b.wins - a.wins || b.matchesPlayed - a.matchesPlayed)
    .slice(0, 25)
    .map((entry, index) => formatLeaderboardEntry({ ...entry, rank: index + 1 }, index));

  sendSuccess(res, {
    leaderboard: { type: 'weekly', entries, generatedAt: new Date() },
    entries,
    players: entries,
  });
});
