# Samadhan — Civic Problem Reporting Platform

A full-stack civic complaint management platform with two separate frontend UIs sharing one backend.

## Architecture

```
/samadhan
  /backend          → Node + Express + MongoDB (port 5000)
  /citizen-app      → React Citizen Portal (port 3000)
  /municipal-app    → React Municipality Portal (port 3001)
```

## Tech Stack

- **Frontend**: React.js + React Router DOM + Axios
- **Backend**: Node.js + Express.js
- **Database**: MongoDB + Mongoose
- **Auth**: JWT + bcryptjs
- **File Upload**: Multer
- **Location**: Browser Geolocation API + Nominatim reverse geocoding

## Setup & Run

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on port 27017

### 1. Backend
```bash
cd backend
npm install
npm run seed    # Seeds demo data
npm start       # Runs on http://localhost:5000
```

### 2. Citizen Portal
```bash
cd citizen-app
npm install
npm start       # Runs on http://localhost:3000
```

### 3. Municipality Portal
```bash
cd municipal-app
set PORT=3001   # Windows
# export PORT=3001  # Mac/Linux
npm install
npm start       # Runs on http://localhost:3001
```

## Demo Credentials

### Municipality Portal
| Role | Email | Password |
|------|-------|----------|
| Municipal Head | head@hunsurmun.in | head123 |
| Water Officer | water@hunsurmun.in | staff123 |
| Roads Officer | roads@hunsurmun.in | staff123 |
| Electricity Officer | elec@hunsurmun.in | staff123 |

### Citizen Portal
- **Phone OTP**: Use any 10-digit number (OTP shown on screen in testing mode)
- **Aadhaar**: Use any 12-digit number (simulated verification)
- **Sample phones**: 9876543210, 9876543211, 9876543212, 9876543214

## Features

### Citizen Portal (localhost:3000)
- **Home**: Hero section, how-it-works, live feed, city stats
- **Login**: Phone OTP (with testing display) + Aadhaar login
- **Dashboard**: File complaints, view own complaints, public feed with upvoting
- **Statistics**: City-wide department performance metrics

### Municipality Portal (localhost:3001)
- **Login**: Staff email/password with demo credential quick-fill
- **Head Dashboard**: Overview stats, department performance table, all complaints
- **Officer Dashboard**: Department-specific complaints, status management

## API Endpoints

### Auth
- `POST /api/auth/send-otp` — Send OTP to phone
- `POST /api/auth/verify-otp` — Verify OTP and get JWT
- `POST /api/auth/aadhaar-login` — Login with Aadhaar
- `POST /api/auth/staff-login` — Staff login

### Complaints
- `POST /api/complaints` — Create complaint (citizen auth, multipart)
- `GET /api/complaints/public` — Public complaints feed
- `GET /api/complaints/my` — Citizen's own complaints
- `GET /api/complaints/assigned` — Staff's assigned complaints
- `PUT /api/complaints/:id/status` — Update status (staff)
- `POST /api/complaints/:id/upvote` — Toggle upvote (citizen)

### Statistics
- `GET /api/stats/:city` — Per-department stats for a city
