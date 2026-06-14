import Chat from '../models/Chat.js';
import Match from '../models/Match.js';
import User from '../models/User.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatChat, formatMessage } from '../utils/formatters.js';

const hasParticipant = (chat, userId) =>
  chat.participants.some((p) => (p._id || p).toString() === userId.toString());

export const getChats = asyncHandler(async (req, res) => {
  const chats = await Chat.find({ participants: req.user._id })
    .populate('participants', 'name avatar')
    .sort('-lastMessageAt');

  const formatted = chats.map((chat) => formatChat(chat, req.user._id));
  sendSuccess(res, { chats: formatted, conversations: formatted });
});

export const getChat = asyncHandler(async (req, res) => {
  const chat = await Chat.findById(req.params.id)
    .populate('messages.sender', 'name avatar')
    .populate('participants', 'name avatar');

  if (!chat) return sendError(res, 'Chat not found', 404);
  if (!hasParticipant(chat, req.user._id)) return sendError(res, 'Not authorized', 403);

  const messages = chat.messages.map((m) => formatMessage(m, req.user._id));
  sendSuccess(res, { chat: formatChat(chat, req.user._id), messages });
});

export const getChatMessages = asyncHandler(async (req, res) => {
  const chat = await Chat.findById(req.params.id)
    .populate('messages.sender', 'name avatar')
    .populate('participants', 'name avatar');
  if (!chat) return sendError(res, 'Chat not found', 404);
  if (!hasParticipant(chat, req.user._id)) return sendError(res, 'Not authorized', 403);

  sendSuccess(res, {
    messages: chat.messages.map((m) => formatMessage(m, req.user._id)),
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const chat = await Chat.findById(req.params.id);
  if (!chat) return sendError(res, 'Chat not found', 404);
  if (!hasParticipant(chat, req.user._id)) return sendError(res, 'Not authorized', 403);

  const content = req.body.content || req.body.text;
  if (!content?.trim()) return sendError(res, 'Message content required', 400);

  chat.messages.push({ sender: req.user._id, content: content.trim() });
  chat.lastMessage = content.trim();
  chat.lastMessageAt = new Date();
  await chat.save();

  await chat.populate('messages.sender', 'name avatar');
  const message = chat.messages[chat.messages.length - 1];
  const formattedMessage = { ...formatMessage(message, req.user._id), chatId: chat._id.toString() };
  req.app.get('io')?.to(`chat:${chat._id}`).emit('new-message', formattedMessage);

  sendSuccess(res, {
    message: formattedMessage,
    chatId: chat._id,
  });
});

export const getOrCreateDirectChat = asyncHandler(async (req, res) => {
  const peerId = req.params.userId || req.body.userId;
  if (!peerId) return sendError(res, 'User id required', 400);
  if (peerId.toString() === req.user._id.toString()) {
    return sendError(res, 'Cannot start a chat with yourself', 400);
  }

  const peer = await User.findById(peerId).select('name avatar isBanned');
  if (!peer || peer.isBanned) return sendError(res, 'Player not found', 404);

  let chat = await Chat.findOne({
    type: 'direct',
    participants: { $all: [req.user._id, peer._id], $size: 2 },
  }).populate('participants', 'name avatar');

  if (!chat) {
    chat = await Chat.create({
      type: 'direct',
      name: peer.name,
      participants: [req.user._id, peer._id],
      lastMessageAt: new Date(),
    });
    await chat.populate('participants', 'name avatar');
  }

  sendSuccess(res, { chat: formatChat(chat, req.user._id) });
});

export const getOrCreateMatchChat = asyncHandler(async (req, res) => {
  const match = await Match.findById(req.params.matchId);
  if (!match) return sendError(res, 'Match not found', 404);

  const allowed =
    match.host.toString() === req.user._id.toString() ||
    match.players.some((player) => player.toString() === req.user._id.toString());
  if (!allowed) return sendError(res, 'Only approved match players can open match chat', 403);

  let chat = await Chat.findOne({ match: req.params.matchId, type: 'match' }).populate(
    'participants',
    'name avatar'
  );
  if (!chat) {
    chat = await Chat.create({
      type: 'match',
      match: req.params.matchId,
      name: match.title,
      participants: [match.host, ...match.players],
    });
    await chat.populate('participants', 'name avatar');
  } else {
    const participants = new Set(chat.participants.map((p) => (p._id || p).toString()));
    [match.host, ...match.players].forEach((player) => participants.add(player.toString()));
    chat.participants = Array.from(participants);
    await chat.save();
    await chat.populate('participants', 'name avatar');
  }
  sendSuccess(res, { chat: formatChat(chat, req.user._id) });
});
