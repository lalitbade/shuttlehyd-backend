import Tournament from '../models/Tournament.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatTournament } from '../utils/formatters.js';

export const getTournaments = asyncHandler(async (req, res) => {
  const { status, area } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (area) filter.area = area;

  const tournaments = await Tournament.find(filter)
    .populate('organizer', 'name avatar')
    .sort('-startDate');

  sendSuccess(res, { tournaments: tournaments.map(formatTournament) });
});

export const getTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id)
    .populate('organizer', 'name avatar')
    .populate('teams.players', 'name avatar');

  if (!tournament) return sendError(res, 'Tournament not found', 404);
  sendSuccess(res, { tournament: formatTournament(tournament) });
});

export const createTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.create({ ...req.body, organizer: req.user._id });
  sendSuccess(res, { tournament: formatTournament(tournament) }, 201);
});

export const registerTeam = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findById(req.params.id);
  if (!tournament) return sendError(res, 'Tournament not found', 404);
  if (tournament.teams.length >= tournament.maxTeams) {
    return sendError(res, 'Registration full', 400);
  }

  tournament.teams.push({
    name: req.body.teamName || `${req.user.name}'s Team`,
    players: [req.user._id, ...(req.body.players || [])],
    captain: req.user._id,
  });
  await tournament.save();
  sendSuccess(res, { tournament: formatTournament(tournament) }, 200, 'Team registered');
});

export const updateTournament = asyncHandler(async (req, res) => {
  const tournament = await Tournament.findByIdAndUpdate(req.params.id, req.body, { new: true });
  sendSuccess(res, { tournament: formatTournament(tournament) });
});
