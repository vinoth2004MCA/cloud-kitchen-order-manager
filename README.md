# NEXUS KITCHEN — Cloud Kitchen & Multi-Brand Order Manager

A full-stack CRUD web application built with **Python, FastAPI, MySQL, and React (HTML/CSS/JS)** featuring a dark cyber-tech command center UI.

## Project Structure
```
cloud-kitchen-order-manager/
├── database/
│   └── schema.sql          # MySQL relational schema + sample seed data
├── backend/
│   ├── app/
│   │   ├── database.py     # SQLAlchemy + PyMySQL connection setup
│   │   ├── models.py       # ORM models (Brand, MenuItem, Order, OrderItem)
│   │   ├── schemas.py      # Pydantic request/response validation schemas
│   │   └── main.py         # Full REST API CRUD endpoints + Dashboard telemetry
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── components/
        │   ├── OrdersBoard.jsx
        │   ├── MenuManager.jsx
        │   └── BrandsManager.jsx
        ├── App.jsx
        └── index.css
```

## Setup & Run Instructions

### 1. MySQL Database Setup
Open MySQL Workbench or MySQL CLI and run `database/schema.sql`:
```bash
mysql -u root -p < database/schema.sql
```

### 2. Python FastAPI Backend
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Update DB_PASSWORD in .env
uvicorn app.main:app --reload --port 8000
```
API Swagger Docs will be live at: `http://127.0.0.1:8000/docs`

### 3. React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

## Project Documentation

See [PROJECT_DOCUMENTATION.md](PROJECT_DOCUMENTATION.md) for the architecture, database design, API endpoints, setup procedure, verification steps, and troubleshooting guide.
