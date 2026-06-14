import Group from '../models/Group.js';
import User from '../models/User.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { formatCommunity, findGroupBySlugOrId } from '../utils/formatters.js';

const slugify = (value) =>
  String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const getGroups = asyncHandler(async (req, res) => {
  const groups = await Group.find().populate('admins', 'name avatar').sort('name');
  const communities = groups.map(formatCommunity);
  sendSuccess(res, { groups: communities, communities });
});

export const getGroup = asyncHandler(async (req, res) => {
  const group = await Group.findOne({ slug: req.params.slug })
    .populate('members', 'name avatar skillLevel')
    .populate('admins', 'name avatar')
    .populate('feed.author', 'name avatar')
    .populate('announcements.author', 'name avatar');

  if (!group) return sendError(res, 'Group not found', 404);

  const community = formatCommunity(group);
  sendSuccess(res, { group: community, community });
});

export const createGroup = asyncHandler(async (req, res) => {
  const slug = slugify(req.body.slug || req.body.name);
  if (!req.body.name || !slug || !req.body.area) {
    return sendError(res, 'Name, slug, and area are required', 400);
  }

  const exists = await Group.findOne({ $or: [{ name: req.body.name }, { slug }] });
  if (exists) return sendError(res, 'Community with this name or slug already exists', 400);

  const group = await Group.create({
    name: req.body.name.trim(),
    slug,
    area: req.body.area.trim(),
    description: req.body.description || '',
    coverImage: req.body.coverImage || req.body.image || '',
    admins: [req.user._id],
    members: [req.user._id],
    memberCount: 1,
  });

  await User.findByIdAndUpdate(req.user._id, { $addToSet: { groups: group._id } });
  await group.populate('admins', 'name avatar');

  const community = formatCommunity(group);
  sendSuccess(res, { group: community, community }, 201, 'Community created');
});

export const updateGroup = asyncHandler(async (req, res) => {
  const group = await findGroupBySlugOrId(Group, req.params.id || req.params.slug);
  if (!group) return sendError(res, 'Group not found', 404);

  const updates = ['name', 'area', 'description', 'coverImage'].reduce((acc, key) => {
    if (req.body[key] !== undefined) acc[key] = req.body[key];
    return acc;
  }, {});

  if (req.body.image !== undefined) updates.coverImage = req.body.image;
  if (req.body.slug) updates.slug = slugify(req.body.slug);
  if (updates.name) updates.name = updates.name.trim();
  if (updates.area) updates.area = updates.area.trim();

  Object.assign(group, updates);
  await group.save();
  await group.populate('admins', 'name avatar');

  const community = formatCommunity(group);
  sendSuccess(res, { group: community, community }, 200, 'Community updated');
});

export const deleteGroup = asyncHandler(async (req, res) => {
  const group = await findGroupBySlugOrId(Group, req.params.id || req.params.slug);
  if (!group) return sendError(res, 'Group not found', 404);

  await User.updateMany({ groups: group._id }, { $pull: { groups: group._id } });
  await group.deleteOne();

  sendSuccess(res, null, 200, 'Community deleted');
});

export const joinGroup = asyncHandler(async (req, res) => {
  const param = req.params.slug || req.params.id;
  const group = await findGroupBySlugOrId(Group, param);
  if (!group) return sendError(res, 'Group not found', 404);

  const memberIds = group.members.map((m) => m.toString());
  if (memberIds.includes(req.user._id.toString())) {
    return sendError(res, 'Already a member', 400);
  }

  group.members.push(req.user._id);
  group.memberCount = group.members.length;
  await group.save();
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { groups: group._id } });

  sendSuccess(res, { group: formatCommunity(group), community: formatCommunity(group) }, 200, 'Joined community');
});

export const leaveGroup = asyncHandler(async (req, res) => {
  const param = req.params.slug || req.params.id;
  const group = await findGroupBySlugOrId(Group, param);
  if (!group) return sendError(res, 'Group not found', 404);

  group.members = group.members.filter((m) => m.toString() !== req.user._id.toString());
  group.memberCount = group.members.length;
  await group.save();
  await User.findByIdAndUpdate(req.user._id, { $pull: { groups: group._id } });

  sendSuccess(res, { group: formatCommunity(group) }, 200, 'Left community');
});

export const addAnnouncement = asyncHandler(async (req, res) => {
  const group = await findGroupBySlugOrId(Group, req.params.id || req.params.slug);
  if (!group) return sendError(res, 'Group not found', 404);

  const isAdmin = group.admins.some((a) => a.toString() === req.user._id.toString());
  if (!isAdmin && req.user.role !== 'admin') return sendError(res, 'Not authorized', 403);

  group.announcements.unshift({ ...req.body, author: req.user._id });
  await group.save();
  sendSuccess(res, { group: formatCommunity(group) });
});

export const addFeedPost = asyncHandler(async (req, res) => {
  const group = await findGroupBySlugOrId(Group, req.params.id || req.params.slug);
  if (!group) return sendError(res, 'Group not found', 404);

  group.feed.unshift({ content: req.body.content, author: req.user._id, image: req.body.image });
  await group.save();
  sendSuccess(res, { group: formatCommunity(group) });
});
