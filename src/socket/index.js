export const setupSocket = (io) => {
  const onlineUsers = new Map();

  io.on('connection', (socket) => {
    socket.on('join', ({ userId, chatId }) => {
      if (userId) onlineUsers.set(userId, socket.id);
      if (chatId) socket.join(`chat:${chatId}`);
      io.emit('online-users', Array.from(onlineUsers.keys()));
    });

    socket.on('leave', ({ chatId }) => {
      if (chatId) socket.leave(`chat:${chatId}`);
    });

    socket.on('typing', ({ chatId, userName }) => {
      socket.to(`chat:${chatId}`).emit('typing', { userName });
    });

    socket.on('stop-typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('stop-typing');
    });

    socket.on('send-message', ({ chatId, message }) => {
      io.to(`chat:${chatId}`).emit('new-message', message);
    });

    socket.on('disconnect', () => {
      for (const [uid, sid] of onlineUsers.entries()) {
        if (sid === socket.id) onlineUsers.delete(uid);
      }
      io.emit('online-users', Array.from(onlineUsers.keys()));
    });
  });
};
