const API_BASE = 'http://localhost:8000/api';

class API {
    constructor() {
        this.token = localStorage.getItem('token');
    }

    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        };

        if (this.token) {
            config.headers.Authorization = `Bearer ${this.token}`;
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();

            if (!response.ok) {
                if (response.status === 401) {
                    window.auth.logout();
                }
                throw new Error(data.message || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API request failed:', error);
            throw error;
        }
    }

    // Auth
    async getUser() {
        return this.request('/user');
    }

    // Tickets
    async getTickets(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/tickets?${queryString}`);
    }

    async getTicket(id) {
        return this.request(`/tickets/${id}`);
    }

    async createTicket(data) {
        return this.request('/tickets', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    async updateTicket(id, data) {
        return this.request(`/tickets/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    async deleteTicket(id) {
        return this.request(`/tickets/${id}`, {
            method: 'DELETE'
        });
    }

    // Comments
    async getComments(ticketId) {
        return this.request(`/tickets/${ticketId}/comments`);
    }

    async addComment(ticketId, comment, isInternal = false) {
        return this.request(`/tickets/${ticketId}/comments`, {
            method: 'POST',
            body: JSON.stringify({ comment, is_internal: isInternal })
        });
    }

    // Categories
    async getCategories() {
        return this.request('/categories');
    }

    // Admin endpoints
    async getAdminTickets(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        return this.request(`/admin/tickets?${queryString}`);
    }

    async updateTicketStatus(id, status) {
        return this.request(`/admin/tickets/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status })
        });
    }

    async assignTicket(id, adminId) {
        return this.request(`/admin/tickets/${id}/assign`, {
            method: 'PUT',
            body: JSON.stringify({ admin_id: adminId })
        });
    }

    async getAdminStats() {
        return this.request('/admin/stats');
    }
}

const api = new API();
window.api = api;