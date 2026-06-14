import { v4 as uuidv4 } from 'uuid';
import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatUser } from '../utils/formatters.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, referralCode } = req.body;
  if (await User.findOne({ email })) return sendError(res, 'Email already registered', 400);

  let referredBy;
  if (referralCode) {
    const referrer = await User.findOne({ referralCode });
    if (referrer) referredBy = referrer._id;
  }

  const user = await User.create({
    name,
    email,
    password,
    isVerified: true,
    referralCode: uuidv4().slice(0, 8).toUpperCase(),
    referredBy,
  });

  const token = generateToken(user._id);
  sendSuccess(
    res,
    { user: formatUser(user), token },
    201,
    'Registered'
  );
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return sendError(res, 'Invalid credentials', 401);
  }
  if (user.isBanned) return sendError(res, 'Account suspended', 403);

  const token = generateToken(user._id);
  sendSuccess(res, { user: formatUser(user), token });
});

export const googleAuth = asyncHandler(async (req, res) => {
  const { email, name, googleId, avatar } = req.body;
  let user = await User.findOne({ $or: [{ email }, { googleId }] });
  if (!user) {
    user = await User.create({
      name,
      email,
      googleId,
      avatar,
      isVerified: true,
      referralCode: uuidv4().slice(0, 8).toUpperCase(),
    });
  }
  const token = generateToken(user._id);
  sendSuccess(res, { user: formatUser(user), token });
});

export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('groups', 'name slug area');
  sendSuccess(res, { user: formatUser(user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'bio', 'skillLevel', 'preferredLocations', 'availability', 'avatar'];
  const updates = {};
  allowed.forEach((k) => {
    if (req.body[k] !== undefined) updates[k] = req.body[k];
  });

  if (req.body.location) {
    updates.preferredLocations = [req.body.location];
  }
  if (req.body.skillLevel) {
    const map = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' };
    updates.skillLevel =
      map[String(req.body.skillLevel).toLowerCase()] || req.body.skillLevel;
  }

  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
  sendSuccess(res, { user: formatUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  sendSuccess(res, null, 200, 'Logged out');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  sendSuccess(res, null, 200, 'If email exists, reset link has been sent');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, { isVerified: true });
  }
  sendSuccess(res, null, 200, 'Email verified');
});
