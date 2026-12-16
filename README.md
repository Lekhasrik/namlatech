# NAMLAtech Hotel Management App

A full-stack hotel listing and management web application. An admin logs in to view, search, filter, add, edit, and delete hotel listings, upload hotel images, and view each hotel's location on a map.

## Tech Stack

**Frontend (`frontend/`)**
- React 18 (Vite)
- Redux Toolkit & React Redux
- React Router DOM
- Axios
- React Helmet Async
- HTML5 & CSS3

**Backend (`backend/`)**
- Node.js & Express.js
- PostgreSQL (native SQL queries using `pg`, no ORM)
- Multer (image upload and local file storage)
- JWT (`jsonwebtoken`) & `bcryptjs` (authentication)
- `express-validator`, `cors`, `dotenv`, `nodemon`

## Folder Structure

```text
Namlatech/
├── frontend/
│   ├── src/
│   │   ├── app/              # Redux store
│   │   ├── components/       # Header, Footer, Sidebar, SearchBar, HotelCard, HotelForm, HotelMap, Pagination, Dialog, Toast
│   │   ├── features/         # authSlice and hotelsSlice
│   │   ├── pages/            # Login, HotelList, AddHotel, EditHotel, HotelDetails, NotFound
│   │   ├── services/         # Axios client, authService, hotelService
│   │   ├── styles/           # CSS variables and global styles
│   │   ├── utils/            # Validation, geo helpers, image fallback
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env
│   └── .env.example
├── backend/
│   ├── config/               # PostgreSQL pool and DB initializer/seed
│   ├── controllers/          # Auth, hotel, and request handlers
│   ├── db/                   # schema.sql and sample seed data
│   ├── middleware/           # JWT auth guard, Multer upload, error handler
│   ├── routes/               # Express route definitions
│   ├── uploads/              # Uploaded hotel images
│   ├── package.json
│   ├── server.js
│   ├── .env
│   └── .env.example
└── README.md
```

## Application Workflow

1. Opening the app redirects unauthenticated visitors to `/login`.
2. Admin signs in with email and password (`POST /api/auth/login`), which returns a JWT token.
3. After login, the app opens the hotel listing page (`/`):
   - Search hotels by title.
   - Filter by category, hotel type, price range (min/max), and star rating.
   - Sort results, toggle list/grid view, and browse paginated pages.
4. Click **Add Hotel** (`/hotels/add`) to upload a hotel image and save title, description, price, latitude, longitude, category, and location.
5. Click **Edit** (`/hotels/edit/:id`) to update hotel details or replace the hotel image (or keep the existing image).
6. Click **Delete** on any card or detail page to confirm and remove the hotel and its uploaded image.
7. Click **VIEW DETAILS** (`/hotels/:id`) to view the full hotel information, coordinates, and an interactive OpenStreetMap location view.

## Admin Login Credentials

- **Email:** `admin@gmail.com`
- **Password:** `admin`

The default admin account is created automatically when the backend starts for the first time.

## Setup & Running Locally

### 1. Prerequisites

- Node.js installed
- PostgreSQL 18 installed and running on port `5432`

### 2. Configure Environment Files

Create or update `backend/.env` (use `backend/.env.example` as reference):

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=5432
DB_NAME=namlatech_hotels
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=your_random_secret_key
JWT_EXPIRES_IN=7d
```

Create or check `frontend/.env` (use `frontend/.env.example` as reference):

```env
VITE_API_BASE_URL=http://localhost:5000
```

> Make sure PostgreSQL is running. On startup, `backend/server.js` automatically creates the `namlatech_hotels` database (if it doesn't exist), sets up the tables from `backend/db/schema.sql`, seeds the default admin account, and seeds sample hotels if the `hotels` table is empty.

### 3. Install Dependencies & Start Backend (Terminal 1)

```powershell
cd backend
npm install
npm run dev
```

Backend runs at `http://localhost:5000`.
You can check `http://localhost:5000/api/health` in your browser—it should return `{"status":"ok","database":"connected"}`.

### 4. Install Dependencies & Start Frontend (Terminal 2)

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL shown in the terminal (usually `http://localhost:5173/`).

## Main API Endpoints

- `GET /api/health` — Check server and PostgreSQL connection
- `POST /api/auth/login` — Authenticate admin and receive JWT token
- `GET /api/auth/me` — Verify current session
- `GET /api/hotels` — Fetch hotels with `search`, `minPrice`, `maxPrice`, `category`, `sortBy`, `page`, and `limit`
- `GET /api/hotels/:id` — Fetch a single hotel by ID
- `POST /api/hotels` — Create a new hotel (`multipart/form-data`)
- `PUT /api/hotels/:id` — Update a hotel and optionally replace its image
- `DELETE /api/hotels/:id` — Delete a hotel and remove its uploaded image
