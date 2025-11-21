class AdminDashboard {
    constructor() {
        this.user = JSON.parse(localStorage.getItem('user'));
        this.tickets = [];
        this.stats = {};
        this.filters = {
            status: '',
            priority: '',
            category_id: '',
            assigned_admin_id: ''
        };
        this.init();
    }

    async init() {
        if (!this.user || this.user.role !== 'admin') {
            window.location.href = 'dashboard.html';
            return;
        }

        await this.loadStats();
        await this.loadTickets();
        this.setupEventListeners();
        this.updateUI();
    }

    async loadStats() {
        try {
            this.stats = await api.getAdminStats();
            this.renderStats();
        } catch (error) {
            this.showError('Failed to load statistics');
        }
    }

    async loadTickets() {
        try {
            const data = await api.getAdminTickets(this.filters);
            this.tickets = data.data || data;
            this.renderTickets();
        } catch (error) {
            this.showError('Failed to load tickets');
        }
    }

    renderStats() {
        const statsContainer = document.getElementById('statsContainer');
        if (!statsContainer) return;

        statsContainer.innerHTML = `
            <div class="admin-stat-card">
                <div class="icon">📊</div>
                <span class="number">${this.stats.total_tickets || 0}</span>
                <span class="label">Total Tickets</span>
            </div>
            <div class="admin-stat-card">
                <div class="icon">⚠️</div>
                <span class="number">${this.stats.open_tickets || 0}</span>
                <span class="label">Open Tickets</span>
            </div>
            <div class="admin-stat-card">
                <div class="icon">🔄</div>
                <span class="number">${this.stats.in_progress_tickets || 0}</span>
                <span class="label">In Progress</span>
            </div>
            <div class="admin-stat-card">
                <div class="icon">✅</div>
                <span class="number">${this.stats.resolved_tickets || 0}</span>
                <span class="label">Resolved</span>
            </div>
            <div class="admin-stat-card">
                <div class="icon">🚨</div>
                <span class="number">${this.stats.high_priority_tickets || 0}</span>
                <span class="label">High Priority</span>
            </div>
        `;
    }

    renderTickets() {
        const container = document.getElementById('ticketsTable');
        if (!container) return;

        if (this.tickets.length === 0) {
            container.innerHTML = `
                <tr>
                    <td colspan="7" class="text-center">No tickets found</td>
                </tr>
            `;
            return;
        }

        container.innerHTML = this.tickets.map(ticket => `
            <tr>
                <td>${ticket.ticket_id}</td>
                <td>
                    <strong>${ticket.title}</strong><br>
                    <small class="text-muted">by ${ticket.user?.name}</small>
                </td>
                <td>${ticket.category?.name || 'N/A'}</td>
                <td>
                    <span class="badge priority-${ticket.priority}">${ticket.priority}</span>
                </td>
                <td>
                    <span class="badge status-${ticket.status}">${ticket.status.replace('_', ' ')}</span>
                </td>
                <td>${ticket.assigned_admin?.name || 'Unassigned'}</td>
                <td>
                    <div class="actions">
                        <button class="btn btn-outline btn-sm" onclick="admin.viewTicket(${ticket.id})">View</button>
                        <button class="btn btn-outline btn-sm" onclick="admin.showStatusModal(${ticket.id})">Status</button>
                        <button class="btn btn-outline btn-sm" onclick="admin.showAssignModal(${ticket.id})">Assign</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    setupEventListeners() {
        // Filter event listeners
        const filters = ['status', 'priority', 'category_id', 'assigned_admin_id'];
        filters.forEach(filter => {
            const element = document.getElementById(`${filter}Filter`);
            if (element) {
                element.addEventListener('change', (e) => {
                    this.filters[filter] = e.target.value;
                    this.loadTickets();
                });
            }
        });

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

    viewTicket(ticketId) {
        window.location.href = `ticket-detail.html?id=${ticketId}`;
    }

    showStatusModal(ticketId) {
        this.currentTicketId = ticketId;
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

    showAssignModal(ticketId) {
        this.currentTicketId = ticketId;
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
            await api.updateTicketStatus(this.currentTicketId, status);
            this.showMessage('Status updated successfully!', 'success');
            this.hideStatusModal();
            await this.loadTickets();
            await this.loadStats();
        } catch (error) {
            this.showMessage('Failed to update status: ' + error.message, 'error');
        }
    }

    async handleAssignTicket(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const adminId = formData.get('admin_id');

        try {
            await api.assignTicket(this.currentTicketId, adminId);
            this.showMessage('Ticket assigned successfully!', 'success');
            this.hideAssignModal();
            await this.loadTickets();
        } catch (error) {
            this.showMessage('Failed to assign ticket: ' + error.message, 'error');
        }
    }

    updateUI() {
        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        
        if (userNameEl) userNameEl.textContent = this.user.name;
        if (userRoleEl) userRoleEl.textContent = this.user.role;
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

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', () => {
    window.admin = new AdminDashboard();
});