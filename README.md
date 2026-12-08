# MediSlot — Clinic Appointment Booking System

**Course:** ITUE301 — Advanced Web Development Frameworks (Set B)  
**Tech Stack:** React (Vite) + Express.js + MongoDB (Mongoose) · `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events`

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
- Start a local MongoDB instance or configure a MongoDB Atlas connection string.
- Create `backend/.env` from `backend/.env.example`:
  ```env
  MONGO_URI=mongodb://localhost:27017/medislot
  JWT_SECRET=your_jwt_secret
  PORT=5000
  ```
- Seed initial doctors (at least 3 doctors, with 1 unavailable) and the doctor login account (`doctor@medislot.com` / `Doctor@123`):
  ```bash
  cd backend
  npm install
  npm run seed
  ```

### 2. Backend Run Instructions
```bash
cd backend
npm start
# or
node server.js
```

### 3. Frontend Run Instructions
Create `frontend/.env` from `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api/v1
```
Install and start the dev server:
```bash
cd frontend
npm install
npm run dev
```

---

## Richardson Maturity Model (Task 3)

**Level Reached:** **Level 2 — HTTP Verbs & Status Codes**  
MediSlot exposes resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/appointments/:id/cancel`) and uses standard HTTP methods (`GET`, `POST`, `PATCH`) with semantic status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not include HATEOAS hypermedia links in responses, so it stops at Level 2 rather than Level 3.

---

## Lazy Loading Bundle Size (Task 2)

| Build Mode | Main JS Bundle Size | DoctorPanel Chunk |
| --- | --- | --- |
| Before Lazy Loading | _Record baseline `index-*.js` size_ | Bundled in main |
| After Lazy Loading (`React.lazy` + `Suspense`) | `236.70 kB` (gzip: `79.33 kB`) | `0.51 kB` (gzip: `0.34 kB`) |

---

## Cache Response-Time Evidence (Task 5b)

Measured 3 `MISS` and 3 `HIT` response times for `GET /api/v1/doctors` in Postman:

| Request # | `X-Cache: MISS` (ms) | `X-Cache: HIT` (ms) |
| --- | --- | --- |
| 1 | 63 ms | 6 ms |
| 2 | 46 ms | 8 ms |
| 3 | 50 ms | 15 ms |
| **Average** | **53.00 ms** | **9.67 ms** |

**Interpretation:** Cache hits average **9.67 ms** compared to **53.00 ms** for cache misses (~5.5× faster) because `node-cache` serves the doctor list directly from Node.js process memory without MongoDB query and network round-trip overhead.

---

## Scaling Analysis (Task 5d)

When running 3 MediSlot backend instances behind a load balancer, three in-process mechanisms break:
1. **`node-cache`:** Each instance holds its own local memory, so `PATCH /api/v1/doctors/:id` only invalidates the cache on one instance while the other two serve stale availability; replace with a shared distributed cache like **Redis**.
2. **In-process `EventEmitter`:** Events only fire inside the instance handling the request and are lost if that process restarts; replace with a durable **message broker / queue** (e.g., RabbitMQ, Redis Streams, or BullMQ) consumed by worker processes.
3. **Slot-clash check:** Two concurrent bookings for the same doctor/date/timeSlot on different instances can both pass `findOne()` before either inserts, causing double-booking; enforce a **partial unique index** in MongoDB on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or distributed locks).  
Externalizing cache, events, and concurrency guarantees keeps every API instance **stateless** and horizontally scalable.
