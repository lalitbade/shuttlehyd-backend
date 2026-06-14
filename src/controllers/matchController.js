import { v4 as uuidv4 } from 'uuid';
import Match from '../models/Match.js';
import Notification from '../models/Notification.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatMatch, parseCreateMatchBody } from '../utils/formatters.js';

const playerIds = (players) => players.map((p) => (p._id || p).toString());

export const getMatches = asyncHandler(async (req, res) => {
  const { area, skillLevel, status, date, q } = req.query;
  const filter = {};
  if (area) filter.area = area;
  if (skillLevel) {
    const cap = skillLevel.charAt(0).toUpperCase() + skillLevel.slice(1).toLowerCase();
    filter.skillLevel = { $in: [cap, 'All'] };
  }
  if (status) filter.status = status;
  if (date) {
    const d = new Date(date);
    filter.dateTime = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
  }
  if (q) filter.title = { $regex: q, $options: 'i' };

  const matches = await Match.find(filter)
    .populate('host', 'name avatar skillLevel')
    .populate('players', 'name avatar skillLevel')
    .populate('joinRequests.user', 'name avatar skillLevel stats')
    .sort('dateTime');

  sendSuccess(res, { matches: matches.map(formatMatch) });
});

export const getMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id)
    .populate('host', 'name avatar skillLevel stats')
    .populate('players', 'name avatar skillLevel stats')
    .populate('joinRequests.user', 'name avatar skillLevel stats');
  if (!match) return sendError(res, 'Match not found', 404);
  sendSuccess(res, { match: formatMatch(match) });
});

export const createMatch = asyncHandler(async (req, res) => {
  const payload = parseCreateMatchBody(req.body);
  const match = await Match.create({
    ...payload,
    host: req.user._id,
    players: [req.user._id],
    checkInCode: uuidv4().slice(0, 8).toUpperCase(),
  });
  await match.populate('host', 'name avatar');
  sendSuccess(res, { match: formatMatch(match) }, 201, 'Match created');
});

export const joinMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) return sendError(res, 'Match not found', 404);
  if (match.status === 'Cancelled') return sendError(res, 'Match cancelled', 400);
  if (match.host.toString() === req.user._id.toString()) {
    return sendError(res, 'You are hosting this match', 400);
  }

  const ids = playerIds(match.players);
  if (ids.includes(req.user._id.toString())) {
    return sendError(res, 'Already joined', 400);
  }

  const existingRequest = match.joinRequests?.find(
    (request) =>
      request.user.toString() === req.user._id.toString() &&
      request.status === 'pending'
  );
  if (existingRequest) {
    return sendError(res, 'Join request already pending', 400);
  }

  match.joinRequests.push({
    user: req.user._id,
    message: req.body.message,
    status: 'pending',
  });
  await match.save();

  await Notification.create({
    user: match.host,
    type: 'join_request',
    title: 'New match join request',
    message: `${req.user.name} wants to join "${match.title}"`,
    link: `/matches/${match._id}`,
    metadata: { matchId: match._id, userId: req.user._id },
  });

  await match.populate('host', 'name avatar skillLevel stats');
  await match.populate('players', 'name avatar skillLevel stats');
  await match.populate('joinRequests.user', 'name avatar skillLevel stats');
  sendSuccess(res, { match: formatMatch(match) }, 200, 'Join request sent');
});

export const reviewJoinRequest = asyncHandler(async (req, res) => {
  const { id, requestId } = req.params;
  const { action } = req.body;
  const match = await Match.findById(id);
  if (!match) return sendError(res, 'Match not found', 404);
  if (match.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return sendError(res, 'Only the host can review join requests', 403);
  }

  const request = match.joinRequests.id(requestId);
  if (!request) return sendError(res, 'Join request not found', 404);
  if (request.status !== 'pending') return sendError(res, 'Join request already reviewed', 400);
  if (!['approved', 'rejected'].includes(action)) {
    return sendError(res, 'Action must be approved or rejected', 400);
  }

  request.status = action;
  request.reviewedAt = new Date();

  if (action === 'approved') {
    const ids = playerIds(match.players);
    if (ids.includes(request.user.toString())) {
      return sendError(res, 'Player already joined', 400);
    }
    if (match.players.length >= match.capacity) {
      return sendError(res, 'Match is full', 400);
    }
    match.players.push(request.user);
  }

  await match.save();

  await Notification.create({
    user: request.user,
    type: 'join_request',
    title: action === 'approved' ? 'Join request approved' : 'Join request declined',
    message:
      action === 'approved'
        ? `You have been added to "${match.title}"`
        : `Your request to join "${match.title}" was declined`,
    link: `/matches/${match._id}`,
    metadata: { matchId: match._id },
  });

  await match.populate('host', 'name avatar skillLevel stats');
  await match.populate('players', 'name avatar skillLevel stats');
  await match.populate('joinRequests.user', 'name avatar skillLevel stats');
  sendSuccess(res, { match: formatMatch(match) }, 200, `Request ${action}`);
});

export const leaveMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) return sendError(res, 'Match not found', 404);

  match.players = match.players.filter((p) => p.toString() !== req.user._id.toString());
  match.waitlist = match.waitlist.filter((p) => p.toString() !== req.user._id.toString());
  match.joinRequests = match.joinRequests.filter((request) => {
    const userId = request.user?._id || request.user;
    return userId.toString() !== req.user._id.toString() || request.status !== 'pending';
  });

  if (match.waitlist.length && match.players.length < match.capacity) {
    match.players.push(match.waitlist.shift());
  }
  await match.save();
  sendSuccess(res, { match: formatMatch(match) }, 200, 'Left match');
});

export const cancelMatch = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.id);
  if (!match) return sendError(res, 'Match not found', 404);
  if (match.host.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return sendError(res, 'Not authorized', 403);
  }
  match.status = 'Cancelled';
  await match.save();
  sendSuccess(res, { match: formatMatch(match) }, 200, 'Match cancelled');
});

export const updateMatchStatus = asyncHandler(async (req, res) => {
  const match = await Match.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true }
  ).populate('host', 'name avatar');
  sendSuccess(res, { match: formatMatch(match) });
});
