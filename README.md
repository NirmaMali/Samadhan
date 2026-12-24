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
- **Complaint analysis**: Gemini classification, vision and text embeddings
- **Live updates**: Socket.IO with JWT-authenticated rooms
- **Citizen languages**: i18next and browser speech recognition for English, Hindi and Kannada

## Setup & Run

### Prerequisites
- Node.js 22+ for the installed Google Gen AI SDK
- MongoDB configured through `MONGO_URI`

### 1. Backend

Create `backend/.env` from [the example](backend/.env.example) if it does not exist. Set `MONGO_URI`, a private `JWT_SECRET`, and `GEMINI_API_KEY` on the backend. The default generation model is `gemini-3.5-flash-lite` and the [embedding model](https://ai.google.dev/gemini-api/docs/embeddings) is `gemini-embedding-2`. Existing installations should also check `GEMINI_MODEL` in their local environment.
```bash
cd backend
npm install
npm start       # Runs on http://localhost:5000
```

Only run `npm run seed` against a disposable demo database. It clears existing staff, citizen and complaint records.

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

### Reporting a complaint

1. Select English, हिन्दी or ಕನ್ನಡ in the citizen portal. Type a description or use the microphone in a browser with speech recognition and microphone permission. Speech uses the selected Indian locale. Typing remains available when recognition is unavailable.
2. The department and severity appear automatically. The citizen can correct the department or return to automatic assignment. With no title, the first line of the description supplies the title. The backend computes the office code from the category and supported city.
3. Select a city and enter the district, or use the location button. Similarity search checks up to 250 recent public, open or in-progress reports in the same city. With coordinates on both sides, the maximum distance is 1 km. Without both sets of coordinates, the UI labels results as city matches and requires closer wording or a higher similarity score.
4. Upvote one of the three closest matches or file a separate complaint. Retrying an upvote from this prompt cannot remove an existing vote.
5. Attach an optional JPEG, PNG or WebP photo up to 5 MB. A photo mismatch offers a department change. The server compares the image with the final category and shows the result to staff. An inconclusive or unavailable photo check still allows submission.
6. Open the matching officer dashboard in another browser tab. New complaints and votes refresh the assigned list. Changing the status updates the citizen's dashboard and shows a notification. Reconnecting refreshes the active list.

### AI configuration and older complaints

When enabled, the backend sends draft text and selected photos to Gemini for analysis before submission. Keep personal information out of reports and photos. Repeated previews and submissions reuse recent results in server memory. If Gemini is unavailable, multilingual keywords determine routing and severity, and word overlap still finds closely worded reports.

New public reports store a 768-dimensional embedding when available. The API omits vectors from responses. Cosine similarity thresholds are 0.92 within 1 km and 0.95 for city-only comparisons. These are starting values for the default model. Review them against local examples when changing models.

Older records, including seeded data, work with word overlap immediately. Running `npm run embeddings:backfill` from `backend` sends the titles and descriptions of eligible existing public reports to Gemini and writes the resulting vectors to MongoDB. This consumes API quota. The command skips private and completed reports and entries already using the configured model. It can resume after an interruption.

### Verification

Run `npm test` in `backend` for classification, matching and integration tests. With `mongod` on PATH the integration test starts a temporary loopback database and tests the HTTP routes and real sockets using simulated Gemini responses. Without `mongod`, that test is skipped. Run `npm test -- --watchAll=false --runInBand` and `npm run build` in each React app.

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
- `POST /api/ai/classify` — Preview category, department, severity and office code
- `POST /api/ai/analyze-image` — Preview photo analysis using multipart field `image`
- `POST /api/complaints/similar` — Find similar active public complaints by description, city and optional location
- `PUT /api/complaints/:id/upvote` — Add a vote to an active public complaint, safely repeatable
- `POST /api/complaints` — Create complaint (citizen auth, multipart)
- `GET /api/complaints/public` — Public complaints feed
- `GET /api/complaints/my` — Citizen's own complaints
- `GET /api/complaints/assigned` — Staff's assigned complaints
- `PUT /api/complaints/:id/status` — Update status (staff)
- `POST /api/complaints/:id/upvote` — Toggle upvote (citizen)

### Statistics
- `GET /api/stats/:city` — Per-department stats for a city
