class Dashboard {
    constructor() {
        this.user = JSON.parse(localStorage.getItem('user'));
        this.tickets = [];
        this.categories = [];
        this.filters = {
            status: '',
            priority: '',
            search: ''
        };
        this.init();
    }

    async init() {
        if (!this.user) {
            window.location.href = 'login.html';
            return;
        }

        await this.loadCategories();
        await this.loadTickets();
        this.setupEventListeners();
        this.updateUI();
    }

    async loadTickets() {
        try {
            const data = await api.getTickets(this.filters);
            this.tickets = data.data || data;
            this.renderTickets();
        } catch (error) {
            this.showError('Failed to load tickets');
        }
    }

    async loadCategories() {
        try {
            this.categories = await api.getCategories();
        } catch (error) {
            console.error('Failed to load categories:', error);
        }
    }

    setupEventListeners() {
        // Filter event listeners
        const statusFilter = document.getElementById('statusFilter');
        const priorityFilter = document.getElementById('priorityFilter');
        const searchInput = document.getElementById('searchInput');

        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.filters.status = e.target.value;
                this.loadTickets();
            });
        }

        if (priorityFilter) {
            priorityFilter.addEventListener('change', (e) => {
                this.filters.priority = e.target.value;
                this.loadTickets();
            });
        }

        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filters.search = e.target.value;
                this.loadTickets();
            });
        }

        // Create ticket form
        const createForm = document.getElementById('createTicketForm');
        if (createForm) {
            createForm.addEventListener('submit', (e) => this.handleCreateTicket(e));
        }
    }

    renderTickets() {
        const container = document.getElementById('ticketsContainer');
        if (!container) return;

        if (this.tickets.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>No tickets found</h3>
                    <p>Create your first ticket to get started</p>
                    <a href="create-ticket.html" class="btn btn-primary">Create Ticket</a>
                </div>
            `;
            return;
        }

        container.innerHTML = this.tickets.map(ticket => `
            <div class="ticket-item" onclick="dashboard.viewTicket(${ticket.id})">
                <div class="ticket-header">
                    <div>
                        <h3 class="ticket-title">${ticket.title}</h3>
                        <div class="ticket-meta">
                            <span class="ticket-id">${ticket.ticket_id}</span>
                            <span class="badge status-${ticket.status}">${ticket.status.replace('_', ' ')}</span>
                            <span class="badge priority-${ticket.priority}">${ticket.priority}</span>
                        </div>
                    </div>
                </div>
                <p class="ticket-description">${ticket.description}</p>
                <div class="ticket-footer">
                    <div class="ticket-info">
                        <span>Category: ${ticket.category?.name || 'N/A'}</span>
                        <span>Created: ${new Date(ticket.created_at).toLocaleDateString()}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async handleCreateTicket(e) {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            title: formData.get('title'),
            description: formData.get('description'),
            priority: formData.get('priority'),
            category_id: formData.get('category_id')
        };

        try {
            await api.createTicket(data);
            this.showMessage('Ticket created successfully!', 'success');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } catch (error) {
            this.showMessage('Failed to create ticket: ' + error.message, 'error');
        }
    }

    viewTicket(ticketId) {
        window.location.href = `ticket-detail.html?id=${ticketId}`;
    }

    updateUI() {
        // Update user info
        const userNameEl = document.getElementById('userName');
        const userRoleEl = document.getElementById('userRole');
        
        if (userNameEl) userNameEl.textContent = this.user.name;
        if (userRoleEl) userRoleEl.textContent = this.user.role;

        // Populate category dropdown
        const categorySelect = document.getElementById('category_id');
        if (categorySelect && this.categories.length > 0) {
            categorySelect.innerHTML = this.categories.map(cat => 
                `<option value="${cat.id}">${cat.name}</option>`
            ).join('');
        }
    }

    showMessage(message, type) {
        // Create or find message container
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

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new Dashboard();
});