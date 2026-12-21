# NEXUS KITCHEN - Project Documentation

## 1. Project Overview

NEXUS KITCHEN is a full-stack cloud-kitchen and multi-brand order management application. It provides:

- A live order board for kitchen operations.
- A unified menu catalog.
- CRUD management for virtual brands.
- Dashboard metrics for order volume, revenue, active orders, and brands.
- Order filtering and status updates.
- Delivery-platform tracking for Direct, Swiggy, Zomato, and ONDC orders.

The application uses:

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite 6, Axios, Lucide React |
| Backend | Python, FastAPI, Uvicorn |
| ORM | SQLAlchemy 2 |
| Validation | Pydantic 2 |
| Database | MySQL |
| Database driver | PyMySQL |

## 2. Architecture

```text
Browser
  |
  | HTTP requests
  v
React frontend (Vite)
  |
  | http://127.0.0.1:8000/api
  v
FastAPI REST API
  |
  | SQLAlchemy / PyMySQL
  v
MySQL database: cloud_kitchen_db
```

### Frontend structure

```text
frontend/
  src/
    api/client.js         Axios API configuration
    components/
      OrdersBoard.jsx     Order display and status operations
      MenuManager.jsx     Menu CRUD interface
      BrandsManager.jsx   Brand CRUD interface
    App.jsx               Application layout and dashboard state
    main.jsx              React entry point
    index.css             Application styling
```

The React application loads dashboard, brand, menu, and order data in one synchronized request. The `Sync Data` button and CRUD operations refresh the state by calling the backend again.

### Backend structure

```text
backend/
  app/
    database.py           Database engine and session configuration
    models.py             SQLAlchemy table models
    schemas.py            Pydantic request and response models
    main.py               REST endpoints and dashboard calculations
  requirements.txt        Python dependencies
  .env                    Local database configuration
```

## 3. Database Design

The database is initialized by [database/schema.sql](database/schema.sql).

### Tables

#### `brands`

Stores each virtual brand.

- `id`
- `name`
- `cuisine_type`
- `accent_color`
- `is_active`
- `created_at`

One brand can have many menu items.

#### `menu_items`

Stores the dishes offered by a brand.

- `id`
- `brand_id`
- `name`
- `category`
- `price`
- `is_veg`
- `is_available`
- `prep_time_mins`
- `created_at`

The `brand_id` foreign key uses `ON DELETE CASCADE`.

#### `orders`

Stores customer orders.

- `id`
- `order_code`
- `customer_name`
- `customer_phone`
- `delivery_platform`
- `status`
- `total_amount`
- `notes`
- `created_at`
- `updated_at`

Supported order statuses:

`New`, `Preparing`, `Packed`, `Out for Delivery`, `Delivered`, `Cancelled`

Supported delivery platforms:

`Direct`, `Swiggy`, `Zomato`, `ONDC`

#### `order_items`

Links orders to menu items and stores the ordered quantity and unit price.

- `id`
- `order_id`
- `menu_item_id`
- `quantity`
- `unit_price`

Deleting an order also deletes its order items. A menu item cannot be deleted while it is referenced by an existing order.

## 4. API Endpoints

FastAPI Swagger documentation is available at `http://127.0.0.1:8000/docs`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Retrieve dashboard metrics and brand revenue |
| GET | `/api/brands` | List brands |
| POST | `/api/brands` | Create a brand |
| PUT | `/api/brands/{brand_id}` | Update a brand |
| DELETE | `/api/brands/{brand_id}` | Delete a brand |
| GET | `/api/menu` | List menu items with optional filters |
| POST | `/api/menu` | Create a menu item |
| PUT | `/api/menu/{item_id}` | Update a menu item |
| DELETE | `/api/menu/{item_id}` | Delete or reject deletion of a menu item |
| GET | `/api/orders` | List orders with optional status/platform filters |
| POST | `/api/orders` | Create an order |
| PUT | `/api/orders/{order_id}` | Update order details or status |
| DELETE | `/api/orders/{order_id}` | Delete an order |

Menu filtering supports `brand_id`, `search`, and `veg_only`. Order filtering supports `status` and `platform`.

## 5. Frontend Data Flow

1. React starts and calls `/api/dashboard`, `/api/brands`, `/api/menu`, and `/api/orders`.
2. Axios sends each request to the FastAPI backend.
3. FastAPI uses SQLAlchemy sessions to query MySQL.
4. Pydantic serializes validated API output.
5. React stores the response in component state.
6. Dashboard cards and module views render from that state.
7. CRUD operations call their API endpoints and trigger `fetchAllData()` again.

The frontend is configured in [frontend/src/api/client.js](frontend/src/api/client.js) with the backend base URL `http://127.0.0.1:8000/api`.

## 6. Environment Setup

### Prerequisites

- Windows
- Python 3.13
- Node.js and npm
- MySQL server
- MySQL command-line client or MySQL Workbench

Python 3.14 is not compatible with all pinned dependencies used by this project. The project virtual environment should use Python 3.13.

### Database setup

Run the SQL schema:

```powershell
mysql -u root -p < database/schema.sql
```

On Windows PowerShell, use the project virtual environment for Python commands.

### Backend environment variables

Configure [backend/.env](backend/.env) with:

```text
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=cloud_kitchen_db
```

Keep real passwords out of source-control commits and do not share `.env` contents.

### Backend setup

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

Backend URLs:

- Application: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`
- OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`

### Frontend setup

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL:

- `http://localhost:5173`

### Production frontend build

```powershell
cd frontend
npm run build
```

The generated static application is placed in `frontend/dist`.

## 7. Running the Complete Application

Start MySQL first. Then run the backend:

```powershell
cd backend
.\venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

In a separate terminal, start the frontend:

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## 8. Verification

Verify backend dependencies:

```powershell
cd backend
.\venv\Scripts\python.exe -m pip check
.\venv\Scripts\python.exe -c "import fastapi, sqlalchemy, dotenv, pymysql; print('backend imports ok')"
```

Verify backend HTTP responses:

```powershell
curl.exe http://127.0.0.1:8000/docs
curl.exe http://127.0.0.1:8000/api/dashboard
```

Verify frontend build:

```powershell
cd frontend
npm run build
```

## 9. Troubleshooting

### Backend imports cannot be resolved

Confirm VS Code and the terminal use:

```text
backend/venv/Scripts/python.exe
```

Reinstall dependencies when needed:

```powershell
cd backend
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### Pydantic or SQLAlchemy installation fails

Do not use Python 3.14 for the existing pinned dependency set. Recreate the virtual environment with Python 3.13:

```powershell
cd backend
py -3.13 -m venv --clear venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

### MySQL connection fails

Check:

- MySQL Server is running.
- The database name is `cloud_kitchen_db`.
- `DB_USER` and `DB_PASSWORD` are valid.
- `schema.sql` has been executed.
- The host and port match the MySQL configuration.

### Frontend shows backend connection error

Confirm the FastAPI server is running on port 8000 and open `http://127.0.0.1:8000/docs`. Confirm the browser API URL remains `http://127.0.0.1:8000/api`.

### A menu item cannot be deleted

This is deliberate. Menu items referenced by existing orders are protected by the `order_items` foreign key and the API blocks deletion to preserve order history. Mark the item unavailable instead.

## 10. Current Verified State

At completion of setup:

- Backend dependencies were installed with Python 3.13.
- VS Code was configured to use `backend/venv/Scripts/python.exe`.
- Pylance workspace diagnostics contained no remaining reported errors.
- The frontend completed a successful Vite production build.
- FastAPI responded on port 8000.
- Swagger documentation returned HTTP 200.
- The dashboard endpoint returned HTTP 200 and seeded database metrics.
- Vite responded on port 5173.
