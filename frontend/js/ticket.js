class TicketDetail {
    constructor() {
        this.user = JSON.parse(localStorage.getItem('user'));
        this.ticket = null;
        this.comments = [];
        this.init();
    }

    async init() {
        if (!this.user) {
            window.location.href = 'login.html';
            return;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const ticketId = urlParams.get('id');

        if (!ticketId) {
            window.location.href = 'dashboard.html';
            return;
        }

        await this.loadTicket(ticketId);
        await this.loadComments(ticketId);
        this.setupEventListeners();
        this.updateUI();
    }

    async loadTicket(ticketId) {
        try {
            this.ticket = await api.getTicket(ticketId);
            this.renderTicket();
        } catch (error) {
            this.showError('Failed to load ticket');
            console.error(error);
        }
    }

    async loadComments(ticketId) {
        try {
            this.comments = await api.getComments(ticketId);
            this.renderComments();
        } catch (error) {
            console.error('Failed to load comments:', error);
        }
    }

    renderTicket() {
        const container = document.getElementById('ticketDetail');
        if (!container || !this.ticket) return;

        container.innerHTML = `
            <div class="ticket-header">
                <div>
                    <h1>${this.ticket.title}</h1>
                    <div class="ticket-meta">
                        <span class="ticket-id">${this.ticket.ticket_id}</span>
                        <span class="badge status-${this.ticket.status}">${this.ticket.status.replace('_', ' ')}</span>
                        <span class="badge priority-${this.ticket.priority}">${this.ticket.priority}</span>
                    </div>
                </div>
                ${this.user.role === 'admin' ? `
                <div class="ticket-actions">
                    <button class="btn btn-outline" onclick="ticketDetail.showStatusModal()">Change Status</button>
                    <button class="btn btn-outline" onclick="ticketDetail.showAssignModal()">Assign</button>
                </div>
                ` : ''}
            </div>

            <div class="ticket-content">
                <div class="ticket-description">
                    <h3>Description</h3>
                    <p>${this.ticket.description}</p>
                </div>

                <div class="ticket-info-grid">
                    <div class="info-item">
                        <strong>Category:</strong>
                        <span>${this.ticket.category?.name || 'N/A'}</span>
                    </div>
                    <div class="info-item">
                        <strong>Submitted by:</strong>
                        <span>${this.ticket.user?.name}</span>
                    </div>
                    <div class="info-item">
                        <strong>Assigned to:</strong>
                        <span>${this.ticket.assigned_admin?.name || 'Unassigned'}</span>
                    </div>
                    <div class="info-item">
                        <strong>Created:</strong>
                        <span>${new Date(this.ticket.created_at).toLocaleString()}</span>
                    </div>
                    <div class="info-item">
                        <strong>Last updated:</strong>
                        <span>${new Date(this.ticket.updated_at).toLocaleString()}</span>
                    </div>
                </div>
            </div>
        `;
    }

    renderComments() {
        const container = document.getElementById('commentsContainer');
        if (!container) return;

        if (this.comments.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No comments yet</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.comments.map(comment => `
            <div class="comment ${comment.is_internal ? 'internal-comment' : ''}">
                <div class="comment-header">
                    <span class="comment-author">${comment.user?.name}</span>
                    <span class="comment-time">${new Date(comment.created_at).toLocaleString()}</span>
                </div>
                <div class="comment-content">${comment.comment}</div>
                ${comment.is_internal ? '<small class="internal-badge">Internal Note</small>' : ''}
            </div>
        `).join('');
    }

    setupEventListeners() {
        const commentForm = document.getElementById('commentForm');
        if (commentForm) {
            commentForm.addEventListener('submit', (e) => this.handleAddComment(e));
        }

        // Modal event listeners
        this.setupModalListeners();
    }

    setupModalListeners() {
        const statusModal = document.getElementById('statusModal');
        const assignModal = document.getElementById('assignModal');

        if (statusModal) {
            statusModal.addEventListener('click', (e) => {
                if (e.target === statusModal) {
                    this.hideStatusModal();
                }
            });

            document.getElementById('statusForm')?.addEventListener('submit', (e) => this.handleStatusUpdate(e));
            document.getElementById('closeStatusModal')?.addEventListener('click', () => this.hideStatusModal());
        }

        if (assignModal) {
            assignModal.addEventListener('click', (e) => {
                if (e.target === assignModal) {
                    this.hideAssignModal();
                }
            });

            document.getElementById('assignForm')?.addEventListener('submit', (e) => this.handleAssignTicket(e));
            document.getElementById('closeAssignModal')?.addEventListener('click', () => this.hideAssignModal());
        }
    }

    async handleAddComment(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const comment = formData.get('comment');
        const isInternal = formData.get('is_internal') === 'on';

        try {
            await api.addComment(this.ticket.id, comment, isInternal);
            e.target.reset();
            await this.loadComments(this.ticket.id);
            this.showMessage('Comment added successfully!', 'success');
        } catch (error) {
            this.showMessage('Failed to add comment: ' + error.message, 'error');
        }
    }

    showStatusModal() {
        const modal = document.getElementById('statusModal');
        if (modal) {
            modal.style.display = 'block';
        }
    }

    hideStatusModal() {
        const modal = document.getElementById('statusModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    showAssignModal() {
        const modal = document.getElementById('assignModal');
        if (modal) {
            modal.style.display = 'block';
        }
    }

    hideAssignModal() {
        const modal = document.getElementById('assignModal');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    async handleStatusUpdate(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const status = formData.get('status');

        try {
            await api.updateTicketStatus(this.ticket.id, status);
            this.showMessage('Status updated successfully!', 'success');
            this.hideStatusModal();
            await this.loadTicket(this.ticket.id);
        } catch (error) {
            this.showMessage('Failed to update status: ' + error.message, 'error');
        }
    }

    async handleAssignTicket(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const adminId = formData.get('admin_id');

        try {
            await api.assignTicket(this.ticket.id, adminId);
            this.showMessage('Ticket assigned successfully!', 'success');
            this.hideAssignModal();
            await this.loadTicket(this.ticket.id);
        } catch (error) {
            this.showMessage('Failed to assign ticket: ' + error.message, 'error');
        }
    }

    updateUI() {
        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        
        if (userNameEl) userNameEl.textContent = this.user.name;
        if (userRoleEl) userRoleEl.textContent = this.user.role;

        // Show/hide internal comment checkbox based on user role
        const internalCheckbox = document.getElementById('internalCheckbox');
        if (internalCheckbox) {
            internalCheckbox.style.display = this.user.role === 'admin' ? 'block' : 'none';
        }
    }

    showMessage(message, type) {
        let messageEl = document.getElementById('message');
        if (!messageEl) {
            messageEl = document.createElement('div');
            messageEl.id = 'message';
            document.body.appendChild(messageEl);
        }

        messageEl.textContent = message;
        messageEl.className = `message ${type}`;
        messageEl.style.display = 'block';

        setTimeout(() => {
            messageEl.style.display = 'none';
        }, 5000);
    }

    showError(message) {
        this.showMessage(message, 'error');
    }
}

// Initialize ticket detail
document.addEventListener('DOMContentLoaded', () => {
    window.ticketDetail = new TicketDetail();
});