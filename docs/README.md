# 🎫 Support Ticketing System

A complete, modern support ticketing system built with Laravel backend, pure HTML/CSS/JavaScript frontend, and Node.js real-time server.

## ✨ Features

### 🔐 Authentication & Authorization
- User registration and login
- Role-based access control (User & Admin)
- JWT token authentication
- Secure password hashing

### 🎫 Ticket Management
- Create, view, update, and delete tickets
- Priority levels (Low, Medium, High, Urgent)
- Status tracking (Open, In Progress, On Hold, Resolved, Closed)
- Category organization
- File attachments support

### 👥 User Features
- Personal dashboard
- Create and manage own tickets
- View ticket status and updates
- Comment on tickets
- Real-time notifications

### 🛠️ Admin Features
- Comprehensive admin dashboard
- View all system tickets
- Assign tickets to admins
- Update ticket status and priority
- Manage categories
- System statistics and analytics

### 🔄 Real-time Features
- Live comment updates
- Instant status change notifications
- Real-time ticket assignments
- Live dashboard updates

## 🏗️ Architecture

### Backend (Laravel PHP)
- **Framework**: Laravel 10
- **Authentication**: Laravel Sanctum
- **Database**: MySQL
- **API**: RESTful JSON API

### Frontend (Pure HTML/CSS/JS)
- **No Framework**: Pure vanilla JavaScript
- **Styling**: Custom CSS with Flexbox/Grid
- **HTTP Client**: Fetch API
- **Real-time**: Socket.io client

### Real-time Server (Node.js)
- **Runtime**: Node.js
- **WebSockets**: Socket.io
- **Scalability**: Ready for Redis integration

## 🚀 Quick Start

### Prerequisites
- PHP 8.1+
- Composer
- Node.js 16+
- MySQL 8.0+

### Installation

1. **Clone and setup backend:**
   ```bash
   cd backend
   composer install
   cp .env.example .env
   php artisan key:generate
   php artisan migrate --seed
   php artisan serve