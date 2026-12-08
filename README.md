# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set B)  
**Tech Stack:** React (Vite) + Express.js + MongoDB (Mongoose) · JWT, bcrypt, `node-cache`, Node.js `EventEmitter`

---

## Project Structure

```text
├── frontend/        # React (Vite) client application
├── backend/         # Express.js REST API + Mongoose models
├── .env.example     # Environment variable template
└── README.md
```

---

## Setup & Run Instructions

### 1. MongoDB Setup
- Start a local MongoDB instance or use MongoDB Atlas.
- Seed at least 3 doctors (with one having `isAvailable: false`) and a doctor user (`role: 'doctor'`) in the `users` collection.

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env` file (based on `.env.example`):
```env
MONGO_URI=mongodb://localhost:27017/medislot
JWT_SECRET=your_jwt_secret
PORT=5000
```
Start the backend server:
```bash
npm start
# or
node server.js
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```
Create a `.env` file inside `frontend/`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```
Start the frontend dev server:
```bash
npm run dev
```

---

## Examination Analysis & Evidence (To Be Updated)

- **Richardson Maturity Model (Task 3):** _Level & 2-line justification_
- **Lazy Loading Bundle Size (Task 2):** _Before/After table_
- **Cache Response-Time Table (Task 5):** _3 MISS & 3 HIT timings + average + interpretation_
- **Scaling Analysis (Task 5):** _3–5 lines on `node-cache`, `EventEmitter`, and slot-clash checks across 3 instances_
