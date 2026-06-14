/** Normalize MongoDB documents for the React frontend */

const toId = (v) => (v?._id ? v._id.toString() : v?.toString?.() || v);

export const formatUser = (user) => {
  if (!user) return null;
  const u = user.toObject ? user.toObject() : { ...user };
  return {
    id: toId(u._id || u.id),
    name: u.name,
    email: u.email,
    avatar: u.avatar || '',
    bio: u.bio || '',
    skillLevel: (u.skillLevel || 'Beginner').toLowerCase(),
    role: u.role || 'user',
    location: u.preferredLocations?.[0] || '',
    preferredLocations: u.preferredLocations || [],
    matchesPlayed: u.stats?.matchesPlayed ?? 0,
    wins: u.stats?.wins ?? 0,
    losses: u.stats?.losses ?? 0,
    badges: u.badges || [],
    referralCode: u.referralCode,
    isVerified: u.isVerified,
    isBanned: u.isBanned,
    groups: u.groups,
  };
};

export const formatMatch = (match) => {
  if (!match) return null;
  const m = match.toObject ? match.toObject() : { ...match };
  const dt = m.dateTime ? new Date(m.dateTime) : new Date();
  const hostName = m.host?.name || (typeof m.host === 'string' ? m.host : 'Host');
  const players = Array.isArray(m.players)
    ? m.players.map((player) => (player?.name ? formatUser(player) : player))
    : [];
  const joinRequests = Array.isArray(m.joinRequests)
    ? m.joinRequests.map((request) => ({
        id: toId(request._id),
        user: request.user?.name ? formatUser(request.user) : request.user,
        message: request.message || '',
        status: request.status || 'pending',
        createdAt: request.createdAt,
        reviewedAt: request.reviewedAt,
      }))
    : [];

  return {
    id: toId(m._id),
    _id: m._id,
    title: m.title,
    description: m.description,
    date: Number.isNaN(dt.getTime()) ? '' : dt.toISOString().split('T')[0],
    time: Number.isNaN(dt.getTime()) ? '' : dt.toTimeString().slice(0, 5),
    dateTime: m.dateTime,
    location: m.venue?.name || m.venue?.address || m.area || '',
    area: m.area || m.venue?.area || '',
    skillLevel: (m.skillLevel || 'All').toLowerCase(),
    type: (m.matchType || 'Doubles').toLowerCase(),
    matchType: m.matchType,
    slots: m.capacity ?? 4,
    capacity: m.capacity ?? 4,
    filled: players.length,
    players,
    host: hostName,
    hostId: toId(m.host?._id || m.host),
    hostUser: m.host?.name ? formatUser(m.host) : null,
    status: m.status,
    checkInCode: m.checkInCode,
    joinRequests,
    pendingRequests: joinRequests.filter((request) => request.status === 'pending'),
  };
};

export const formatCommunity = (group) => {
  if (!group) return null;
  const g = group.toObject ? group.toObject() : { ...group };
  const membersList = Array.isArray(g.members)
    ? g.members
        .filter((member) => member?.name)
        .map(formatUser)
    : [];
  const admins = Array.isArray(g.admins)
    ? g.admins
        .filter((admin) => admin?.name)
        .map(formatUser)
    : [];

  return {
    id: toId(g._id),
    _id: g._id,
    name: g.name,
    slug: g.slug,
    area: g.area,
    location: g.area,
    description: g.description || '',
    members: g.memberCount ?? g.members?.length ?? 0,
    memberCount: g.memberCount ?? g.members?.length ?? 0,
    membersList,
    admins,
    image:
      g.coverImage ||
      'https://images.unsplash.com/photo-1626224583764-f87db4ef6f8c?w=600&q=80',
    announcements: g.announcements,
    feed: g.feed,
  };
};

export const formatTournament = (tournament) => {
  if (!tournament) return null;
  const t = tournament.toObject ? tournament.toObject() : { ...tournament };
  const fmt = (d) =>
    d
      ? new Date(d).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';

  return {
    id: toId(t._id),
    _id: t._id,
    name: t.name,
    description: t.description,
    startDate: fmt(t.startDate),
    endDate: fmt(t.endDate),
    venue: t.venue,
    area: t.area,
    status: t.status,
    format: t.format,
    skillLevel: t.skillLevel,
    prizePool: t.prizePool,
    teamsRegistered: t.teams?.length ?? 0,
    maxTeams: t.maxTeams,
    teams: t.teams,
    bracket: t.bracket,
    winners: t.winners,
  };
};

export const formatCourt = (court) => {
  if (!court) return null;
  const c = court.toObject ? court.toObject() : { ...court };
  return {
    id: toId(c._id),
    _id: c._id,
    name: c.name,
    description: c.description,
    images: c.images || [],
    image: c.images?.[0],
    location: c.location?.address || c.location?.area || '',
    address: c.location?.address || c.location?.area || '',
    area: c.location?.area,
    pricing: c.pricing,
    price: c.pricing?.weekday,
    rating: c.rating,
    reviewCount: c.reviewCount,
    timings: c.timings,
    amenities: c.amenities || [],
    courts: c.courtsCount ?? 0,
    courtsCount: c.courtsCount ?? 0,
  };
};

export const formatChat = (chat, currentUserId) => {
  if (!chat) return null;
  const c = chat.toObject ? chat.toObject() : { ...chat };
  const currentId = toId(currentUserId);
  const other =
    c.type === 'direct'
      ? c.participants?.find?.((p) => toId(p?._id || p) !== currentId && p?.name)
      : c.participants?.find?.((p) => p.name);
  return {
    id: toId(c._id),
    _id: c._id,
    name: c.name || other?.name || 'Chat',
    avatar: other?.avatar,
    lastMessage: c.lastMessage || '',
    unread: 0,
    type: c.type,
  };
};

export const formatMessage = (msg, currentUserId) => {
  const m = msg.toObject ? msg.toObject() : { ...msg };
  const senderId = toId(m.sender?._id || m.sender);
  const isMe = currentUserId && senderId === toId(currentUserId);
  const created = m.createdAt ? new Date(m.createdAt) : new Date();

  return {
    id: toId(m._id) || `${created.getTime()}`,
    text: m.content || m.text,
    content: m.content || m.text,
    sender: isMe ? 'me' : 'them',
    senderId,
    senderName: m.sender?.name,
    time: created.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: m.createdAt,
  };
};

export const formatNotification = (n) => {
  if (!n) return null;
  const x = n.toObject ? n.toObject() : { ...n };
  return {
    id: toId(x._id),
    title: x.title,
    message: x.message,
    type: x.type,
    link: x.link,
    read: x.isRead,
    isRead: x.isRead,
    createdAt: x.createdAt,
  };
};

export const formatLeaderboardEntry = (entry, index) => {
  const e = entry.user ? entry : { user: entry, score: entry.score };
  const u = e.user?.toObject ? e.user.toObject() : e.user;
  return {
    rank: e.rank ?? index + 1,
    id: toId(u?._id),
    name: u?.name,
    avatar: u?.avatar,
    skillLevel: u?.skillLevel,
    score: e.score ?? (u?.stats?.wins || 0) * 10,
    points: e.score ?? (u?.stats?.wins || 0) * 10 + (u?.stats?.matchesPlayed || 0),
    wins: e.wins ?? u?.stats?.wins ?? 0,
    matchesPlayed: e.matchesPlayed ?? u?.stats?.matchesPlayed ?? 0,
  };
};

export const parseCreateMatchBody = (body) => {
  let dateTime = body.dateTime;
  if (body.date && body.time) {
    dateTime = new Date(`${body.date}T${body.time}`);
  }
  if (!dateTime || Number.isNaN(new Date(dateTime).getTime())) {
    dateTime = new Date(Date.now() + 86400000);
  }

  const skillMap = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
  };
  const typeMap = {
    singles: 'Singles',
    doubles: 'Doubles',
    mixed: 'Mixed',
  };

  const location = body.location || body.venue?.name || '';

  return {
    title: body.title,
    description: body.description,
    dateTime,
    skillLevel:
      skillMap[String(body.skillLevel || '').toLowerCase()] || body.skillLevel || 'All',
    matchType: typeMap[String(body.type || '').toLowerCase()] || body.matchType || 'Doubles',
    capacity: parseInt(body.slots ?? body.capacity ?? 4, 10),
    area: body.area || location.split(',')[0]?.trim(),
    venue: {
      name: location,
      address: location,
      area: body.area,
    },
  };
};

export const findGroupBySlugOrId = async (Group, param) => {
  if (/^[a-fA-F0-9]{24}$/.test(param)) {
    return Group.findById(param);
  }
  return Group.findOne({ slug: param });
};
