# Medical Equipment Calibration Tracker (MERN)

Hospital ke biomedical equipment ki calibration track karne ka chhota project.

## Features
- Login (admin / technician) with JWT
- Equipment add / search / filter
- Calibration add karo -> next due date aur status auto update
- Dashboard (total, active, due soon, overdue, out of service)
- Roz subah 8 baje email alert (cron)

## Folder structure
```
calibration-tracker/
├── server/                  (Node + Express + MongoDB)
│   └── src/
│       ├── config/          db.js            -> MongoDB connection
│       ├── models/          User, Equipment, Calibration
│       ├── controllers/     asli logic yahan hai
│       ├── routes/          URL -> controller mapping
│       ├── middleware/      auth.js, errorHandler.js
│       ├── jobs/            dueDateAlerts.js -> cron + email
│       ├── utils/           calcStatus, sendEmail, seed
│       └── server.js        starting file
└── client/                  (React + Vite)
    └── src/
        ├── api/             api.js (axios)
        ├── context/         AuthContext.jsx (login state)
        ├── components/      Sidebar, AuthLayout, StatusBadge
        ├── pages/           Login, Register, Dashboard, EquipmentList, EquipmentDetail
        ├── App.jsx          routes
        └── main.jsx
```

## Setup (step by step)

### 1. Server
```bash
cd server
npm install
```
`server/.env` kholo aur ye fill karo:
- `MONGO_URI` -> MongoDB Atlas ka connection string
- `JWT_SECRET` -> koi bhi lamba random text
- `EMAIL_USER`, `EMAIL_PASS`, `ALERT_TO_EMAIL` -> email alerts ke liye (optional, khali chhodo to email skip hoga)

Demo data daalo (optional):
```bash
npm run seed
```
Server chalao:
```bash
npm run dev
```

### 2. Client
```bash
cd client
npm install
npm run dev
```
Browser me kholo: http://localhost:5173

### Register
- `/register` page se naya account bana sakte ho.
- **Sabse pehla registered user apne aap admin banta hai**, uske baad ke sab technician.
- Admin hi equipment add / edit / delete kar sakta hai.
- Agar seed nahi chalaya, to seedha register karke admin ban jao.

### Demo login (sirf `npm run seed` ke baad)
- Admin: `admin@hospital.com` / `admin123`
- Technician: `tech@hospital.com` / `tech123`

## Pages
| Page | Kaun dekh sakta hai | Kya hota hai |
|---|---|---|
| Login / Register | sab | Account banao ya login karo |
| Dashboard | sab | Counts ke cards (click karne par filtered list), compliance bar, "Needs attention" |
| Equipment | sab | Search aur status filter. Add sirf admin |
| Device detail | sab | Info, calibration add, history. Edit, out of service, delete sirf admin |
| Calibrations | sab | Saari calibrations, search, naya calibration add |
| Users | sirf admin | Users ki list, role badalna |
| My profile | sab | Naam, email, password badalna |

## API (short)
| Method | URL | Kaun |
|---|---|---|
| POST | /api/auth/register | sab |
| POST | /api/auth/login | sab |
| GET | /api/auth/me | login user |
| GET | /api/equipment | login user |
| GET | /api/equipment/:id | login user |
| POST/PUT/DELETE | /api/equipment | admin |
| GET/POST | /api/calibrations | login user |
| GET | /api/dashboard/stats | login user |
| PUT | /api/users/me | login user (profile, password) |
| GET | /api/users | admin |
| PUT | /api/users/:id/role | admin |

## Tests
```bash
cd server
npm test
```
Ye API ke 22 tests chalata hai: login, roles, equipment, calibration, status, dashboard, profile aur users.
Tests asli routes aur controllers use karte hain, lekin database ki jagah `server/test/fakeDb.js` (in-memory) lagta hai.
Isliye asli MongoDB par ek baar manually check karna zaroori hai (register, add device, calibration, edit, delete).

## Future me add kar sakte ho
Maintenance (PM) scheduler, certificate PDF upload, QR code, PDF/Excel reports, audit log, forgot password.
