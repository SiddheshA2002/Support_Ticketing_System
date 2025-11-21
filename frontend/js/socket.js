class SocketManager {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.init();
    }

    init() {
        this.connect();
    }

    connect() {
        try {
            this.socket = io('http://localhost:3001');
            
            this.socket.on('connect', () => {
                this.isConnected = true;
                console.log('Connected to real-time server');
                
                // Join user to their room
                const user = JSON.parse(localStorage.getItem('user'));
                if (user) {
                    this.socket.emit('user-connected', user.id);
                }
            });

            this.socket.on('disconnect', () => {
                this.isConnected = false;
                console.log('Disconnected from real-time server');
            });

            // Listen for real-time events
            this.socket.on('comment-added', (data) => {
                this.handleNewComment(data);
            });

            this.socket.on('status-changed', (data) => {
                this.handleStatusChange(data);
            });

            this.socket.on('ticket-assigned-to-you', (data) => {
                this.handleTicketAssigned(data);
            });

        } catch (error) {
            console.error('Failed to connect to real-time server:', error);
        }
    }

    joinTicket(ticketId) {
        if (this.isConnected && this.socket) {
            this.socket.emit('join-ticket', ticketId);
        }
    }

    leaveTicket(ticketId) {
        if (this.isConnected && this.socket) {
            this.socket.emit('leave-ticket', ticketId);
        }
    }

    sendNewComment(ticketId, comment) {
        if (this.isConnected && this.socket) {
            this.socket.emit('new-comment', { ticketId, comment });
        }
    }

    sendStatusUpdate(ticketId, ticket, userId) {
        if (this.isConnected && this.socket) {
            this.socket.emit('status-updated', { ticketId, ticket, userId });
        }
    }

    sendTicketAssigned(ticket, assignedAdminId) {
        if (this.isConnected && this.socket) {
            this.socket.emit('ticket-assigned', { ticket, assignedAdminId });
        }
    }

    handleNewComment(data) {
        // Refresh comments if we're on the ticket detail page
        if (window.ticketDetail && window.ticketDetail.ticket) {
            window.ticketDetail.loadComments(window.ticketDetail.ticket.id);
        }
        
        // Show notification
        this.showNotification('New comment added to ticket');
    }

    handleStatusChange(data) {
        // Refresh ticket if we're on the ticket detail page
        if (window.ticketDetail && window.ticketDetail.ticket) {
            window.ticketDetail.loadTicket(window.ticketDetail.ticket.id);
        }
        
        // Refresh tickets list if we're on dashboard
        if (window.dashboard) {
            window.dashboard.loadTickets();
        }
        
        // Refresh admin dashboard if we're there
        if (window.admin) {
            window.admin.loadTickets();
            window.admin.loadStats();
        }

        this.showNotification('Ticket status updated');
    }

    handleTicketAssigned(data) {
        if (window.admin) {
            window.admin.loadTickets();
        }
        this.showNotification('New ticket assigned to you');
    }

    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.innerHTML = `
            <div class="notification-content">
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 1rem;
            border-radius: 0.5rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-in';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize socket manager
const socketManager = new SocketManager();
window.socketManager = socketManager;