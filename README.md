# PFMS — Personal Finance Management System

A secure, full-stack web application built for university students to manage personal finances.

> **Murang'a University of Technology — BIT Final Year Project**  
> Simon Maina | SC232/1287/2021

---

## 🚀 Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite, Tailwind CSS, Recharts |
| **Backend** | Node.js, Express.js |
| **Database** | MongoDB Atlas (Mongoose ODM) |
| **Auth** | JWT + bcryptjs |
| **Deployment** | Vercel (client) + Render/Railway (server) |

---

## 📁 Project Structure

```
pfms/
├── server/                 # Node.js + Express API
│   ├── models/
│   │   ├── User.js         # User schema (auth, preferences)
│   │   ├── Transaction.js  # Income/Expense records
│   │   └── Budget.js       # Monthly budget limits
│   ├── routes/
│   │   ├── auth.js         # Register, Login, Profile
│   │   ├── transactions.js # CRUD + aggregations
│   │   ├── budgets.js      # CRUD budget limits
│   │   ├── categories.js   # Kenyan-specific categories
│   │   └── dashboard.js    # Analytics summaries
│   ├── middleware/
│   │   └── auth.js         # JWT verification
│   └── server.js           # Express app entry
│
└── client/                 # React frontend
    └── src/
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── DashboardPage.jsx   # Analytics overview
        │   ├── TransactionsPage.jsx # CRUD with filters
        │   ├── BudgetsPage.jsx      # Budget tracking
        │   ├── ReportsPage.jsx      # Visual reports
        │   └── ProfilePage.jsx
        ├── components/
        │   └── Layout.jsx          # Sidebar navigation
        ├── context/
        │   └── AuthContext.jsx     # Global auth state
        ├── api.js                  # Axios instance
        └── App.jsx                 # Router setup
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (free tier works)
- npm or yarn

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd pfms
npm install         # installs root dev deps
npm run install:all # installs server + client deps
```

### 2. Configure Environment

```bash
cp server/.env.example server/.env
```

Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<pass>@cluster0.mongodb.net/pfms
JWT_SECRET=your_long_random_secret_here
NODE_ENV=development
```

### 3. Run Development Servers

```bash
npm run dev
```

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000/api

---

## 🔑 API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/profile` | Update profile |

### Transactions
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/transactions` | List (paginated, filtered) |
| POST | `/api/transactions` | Create |
| PUT | `/api/transactions/:id` | Update |
| DELETE | `/api/transactions/:id` | Delete |
| GET | `/api/transactions/summary/monthly` | Monthly totals |
| GET | `/api/transactions/summary/categories` | By category |

### Budgets
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/budgets` | List for month/year |
| POST | `/api/budgets` | Create/update |
| PUT | `/api/budgets/:id` | Update limit |
| DELETE | `/api/budgets/:id` | Delete |

### Dashboard
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/dashboard/summary` | Full analytics |

---

## 🌟 Features

- ✅ **Secure auth** — JWT tokens, bcrypt password hashing
- ✅ **Expense & Income tracking** — categorized, dated, with payment method
- ✅ **Budget management** — per-category monthly limits with real-time tracking
- ✅ **Visual analytics** — area charts, bar charts, pie charts, trend lines
- ✅ **Kenya-specific** — KES currency, M-Pesa payment method, HELB income category
- ✅ **Responsive design** — works on mobile, tablet, and desktop
- ✅ **Pagination** — efficient data loading
- ✅ **Dark theme** — easy on the eyes, student-friendly

---

## 🚀 Deployment

### Vercel (Frontend)
```bash
cd client
npm run build
# Deploy the dist/ folder to Vercel
```

### Environment for production
Set `VITE_API_URL` in Vercel environment variables to your backend URL.

---

## 🔒 Security Features
- Password hashing with bcrypt (12 salt rounds)
- JWT expiry (30 days)
- Protected routes (middleware on all data endpoints)
- Input validation with express-validator
- CORS configured for specific origins

---

## 📊 MongoDB Schema

**Users** → **Transactions** (one-to-many)  
**Users** → **Budgets** (one-to-many)  
Budgets automatically sync `spent` field when transactions are created/updated/deleted.

---

*Built for Murang'a University of Technology*
