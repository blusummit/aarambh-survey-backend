# 🚀 Aarambh Survey Backend API

Backend service for collecting Aarambh MVP validation survey responses using **Express.js** and **PostgreSQL**.

---

## 📋 Overview

Backend API that:
- ✅ Collects survey responses via REST API
- ✅ Stores data permanently in PostgreSQL
- ✅ Provides JSON/CSV exports
- ✅ Tracks response counts
- ✅ Zero data loss guaranteed

---

## 🏗️ Tech Stack

- **Node.js** 14+
- **Express.js** 4.x
- **PostgreSQL** 16
- **CORS** enabled
- **Deployed on** Render.com (free)

---

## 📦 Quick Start

```bash
# Install dependencies
npm install

# Set environment variable
export DATABASE_URL="postgres://user:pass@host:5432/dbname"

# Run server
npm start
```

Server runs on port 3000 (or `$PORT`)

---

## 🔌 API Endpoints

### Health Check
```
GET /health
```
Returns database connection status

### Submit Survey
```
POST /api/survey/submit
Content-Type: application/json

{
  "age": "26-35",
  "income": "₹12-25 lakhs",
  "assets": [...],
  ...
}
```

### Get Count
```
GET /api/survey/count
```

### Export JSON
```
GET /api/survey/export/json
```

### Export CSV
```
GET /api/survey/export/csv
```

---

## 🗄️ Database

PostgreSQL table created automatically on first run.

**Table:** `survey_responses`
- Stores 14 survey questions
- JSONB fields for arrays
- Full response backup in `full_response`

---

## 🚀 Deployment to Render

### 1. Create PostgreSQL Database
- Dashboard → New → PostgreSQL
- Free tier
- Copy "Internal Database URL"

### 2. Deploy Web Service
- New → Web Service
- Connect GitHub repo
- Add environment variable:
  - `DATABASE_URL` = [your database URL]
- Deploy!

**See [POSTGRESQL_SETUP_GUIDE.md](POSTGRESQL_SETUP_GUIDE.md) for detailed steps**

---

## 📁 Files

```
├── server.js          # Main app
├── package.json       # Dependencies  
├── .gitignore         # Ignore rules
├── README.md          # This file
└── POSTGRESQL_SETUP_GUIDE.md  # Deployment guide
```

---

## 💰 Cost

**Free tier:** $0/month
- PostgreSQL: 1GB storage
- Web Service: 750 hours/month

Perfect for 100-200 survey responses!

---

## 🔒 Security

- ✅ Parameterized SQL queries
- ✅ Unique response_id constraint
- ✅ SSL/TLS for database
- ✅ Environment variables for secrets

---

## 🐛 Troubleshooting

**Database connection failed?**
- Check `DATABASE_URL` is set
- Use "Internal Database URL" (not External)
- Verify database is "Available" in Render

**View logs:**
- Render Dashboard → Service → Logs

---

## 📧 Support

See [POSTGRESQL_SETUP_GUIDE.md](POSTGRESQL_SETUP_GUIDE.md) for deployment help.

---

**Built with ❤️ by Sathya @ BluSummit Ventures**

Building Aarambh: The net worth tracker Indian investors deserve.
