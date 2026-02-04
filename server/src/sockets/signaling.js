export default function setupSignaling(io) {
  // Map userId -> socketId so we can route signaling by user id
  const userSocketMap = new Map();

  io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("join_room", async ({ roomCode, user }) => {
      socket.join(roomCode);
      socket.userId = user?._id; // Store user ID for later reference
      if (user && user._id) userSocketMap.set(user._id, socket.id);

      // Notify all other participants in the room
      socket.to(roomCode).emit("participant-joined", { 
        _id: user._id,
        name: user.name,
        email: user.email,
        socketId: socket.id
      });
      console.log(`User ${user.name} (${socket.id}) joined room ${roomCode}`);
    });

    socket.on("leave_room", ({ roomCode, user }) => {
      socket.leave(roomCode);
      // Notify all other participants that this user left
      const userId = socket.userId || user?._id;
      if (userId) {
        userSocketMap.delete(userId);
        socket.to(roomCode).emit("participant-left", userId);
        console.log(`User ${user?.name || 'Unknown'} (${socket.id}) left room ${roomCode}`);
      }
    });

    // WebRTC signaling events - accept participantId as either a userId or socketId
    socket.on("offer", ({ roomCode, offer, participantId, senderId }) => {
      const targetSocketId = userSocketMap.get(participantId) || participantId;
      if (targetSocketId) {
        io.to(targetSocketId).emit("offer", { 
          offer, 
          participantId: senderId // The sender's user ID
        });
        console.log(`Offer sent from ${senderId} to ${participantId} (socket ${targetSocketId}) in room ${roomCode}`);
      } else {
        console.warn(`No socket found for participantId ${participantId}`);
      }
    });

    socket.on("answer", ({ roomCode, answer, participantId, senderId }) => {
      const targetSocketId = userSocketMap.get(participantId) || participantId;
      if (targetSocketId) {
        io.to(targetSocketId).emit("answer", { 
          answer, 
          participantId: senderId // The sender's user ID
        });
        console.log(`Answer sent from ${senderId} to ${participantId} (socket ${targetSocketId}) in room ${roomCode}`);
      } else {
        console.warn(`No socket found for participantId ${participantId}`);
      }
    });

    socket.on("ice-candidate", ({ roomCode, candidate, participantId, senderId }) => {
      const targetSocketId = userSocketMap.get(participantId) || participantId;
      if (targetSocketId) {
        io.to(targetSocketId).emit("ice-candidate", { 
          candidate, 
          participantId: senderId // The sender's user ID
        });
        console.log(`ICE candidate sent from ${senderId} to ${participantId} (socket ${targetSocketId})`);
      } else {
        console.warn(`No socket found for participantId ${participantId}`);
      }
    });

    socket.on("disconnect", () => {
      if (socket.userId) userSocketMap.delete(socket.userId);
      console.log("User disconnected:", socket.id);
    });
  });
}