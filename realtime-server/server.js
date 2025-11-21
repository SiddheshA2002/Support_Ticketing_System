import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const PORT = process.env.PORT || 3001;

const httpServer = createServer();
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Store connected users
const connectedUsers = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User joins the app
  socket.on('user-connected', (userId) => {
    connectedUsers.set(userId.toString(), socket.id);
    console.log(`User ${userId} connected with socket ${socket.id}`);
    
    // Join user to their personal room for notifications
    socket.join(`user-${userId}`);
  });

  // Join specific ticket room
  socket.on('join-ticket', (ticketId) => {
    socket.join(`ticket-${ticketId}`);
    console.log(`Socket ${socket.id} joined ticket-${ticketId}`);
  });

  // Leave ticket room
  socket.on('leave-ticket', (ticketId) => {
    socket.leave(`ticket-${ticketId}`);
    console.log(`Socket ${socket.id} left ticket-${ticketId}`);
  });

  // New comment added
  socket.on('new-comment', (data) => {
    const { ticketId, comment, userId } = data;
    
    // Broadcast to everyone in the ticket room
    io.to(`ticket-${ticketId}`).emit('comment-added', { 
      comment,
      userId 
    });
    
    console.log(`New comment on ticket ${ticketId} by user ${userId}`);
  });

  // Ticket status updated
  socket.on('status-updated', (data) => {
    const { ticketId, ticket, userId } = data;
    
    // Broadcast to ticket room
    io.to(`ticket-${ticketId}`).emit('status-changed', { 
      ticket,
      updatedBy: userId 
    });
    
    // Notify ticket owner if they are not the one who updated
    if (ticket.user_id && ticket.user_id.toString() !== userId.toString()) {
      io.to(`user-${ticket.user_id}`).emit('ticket-updated', {
        ticket,
        updateType: 'status'
      });
    }
    
    // Notify assigned admin if different from who made the change
    if (ticket.assigned_admin_id && ticket.assigned_admin_id.toString() !== userId.toString()) {
      const adminSocketId = connectedUsers.get(ticket.assigned_admin_id.toString());
      if (adminSocketId) {
        io.to(adminSocketId).emit('assigned-ticket-updated', { 
          ticket,
          updateType: 'status'
        });
      }
    }
    
    console.log(`Status updated for ticket ${ticketId} by user ${userId}`);
  });

  // Ticket assigned
  socket.on('ticket-assigned', (data) => {
    const { ticket, assignedAdminId, assignedBy } = data;
    
    // Notify the assigned admin
    io.to(`user-${assignedAdminId}`).emit('ticket-assigned-to-you', { 
      ticket,
      assignedBy 
    });
    
    // Notify ticket owner
    if (ticket.user_id) {
      io.to(`user-${ticket.user_id}`).emit('ticket-assigned', {
        ticket,
        assignedAdminId
      });
    }
    
    console.log(`Ticket ${ticket.id} assigned to admin ${assignedAdminId}`);
  });

  // Ticket created
  socket.on('ticket-created', (data) => {
    const { ticket } = data;
    
    // Notify all admins about new ticket
    connectedUsers.forEach((socketId, userId) => {
      // In a real app, you'd check if user is admin from database
      // For now, we'll assume admins have userId 1 or are in admin room
      if (userId === '1' || socket.rooms.has('admin-room')) {
        io.to(socketId).emit('new-ticket-created', { ticket });
      }
    });
    
    console.log(`New ticket created: ${ticket.ticket_id}`);
  });

  // Admin joins admin room
  socket.on('join-admin-room', (adminId) => {
    socket.join('admin-room');
    console.log(`Admin ${adminId} joined admin room`);
  });

  // User disconnects
  socket.on('disconnect', () => {
    // Remove user from connected users
    for (const [userId, socketId] of connectedUsers.entries()) {
      if (socketId === socket.id) {
        connectedUsers.delete(userId);
        console.log(`User ${userId} disconnected`);
        break;
      }
    }
    
    console.log('User disconnected:', socket.id);
  });

  // Error handling
  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server gracefully...');
  io.close(() => {
    console.log('Socket.io server closed');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  console.log('Shutting down server gracefully...');
  io.close(() => {
    console.log('Socket.io server closed');
    process.exit(0);
  });
});

httpServer.listen(PORT, () => {
  console.log(`✅ Real-time server running on port ${PORT}`);
  console.log(`📡 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
});