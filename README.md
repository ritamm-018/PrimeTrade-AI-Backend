# PrimeTrade Backend Assignment

## Overview
This project contains the backend API and frontend UI for the PrimeTrade intern assignment. It includes user authentication, role-based access control, and a full CRUD system for managing tasks.

## Tech Stack
* **Backend:** Node.js, Express
* **Database:** PostgreSQL
* **Caching:** Redis (Setup for rate-limiting scaling)
* **Authentication:** JWT (Access and Refresh tokens), bcrypt
* **Frontend:** React (Vite), Zustand

## Running the Application

### 1. Start Services
First, make sure Docker Desktop is running. Then start the database and cache:
```bash
docker-compose up -d
```

### 2. Backend Setup
```bash
cd backend
npm install
npm run migrate
npm run dev
```
The server will start on port `5000`. You can test the API endpoints using the Swagger UI at `http://localhost:5000/api/docs`.

### 3. Frontend Setup
In a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
The UI will be available at `http://localhost:5173`.

## Scalability Note
To handle increased traffic, the system could be scaled by:
1. **Containerization**: Wrapping the Node API in a Docker container and deploying via Kubernetes for horizontal pod autoscaling.
2. **Database Optimization**: Implementing a primary/read-replica architecture for PostgreSQL and using PgBouncer for connection pooling to prevent DB bottlenecking.
3. **Caching**: We could expand the Redis implementation to cache repetitive database queries (like global stats or public profiles) rather than querying the DB directly on every request.
4. **Microservices**: Breaking out the authentication and task-management logic into separate microservices if the domains grow large enough.
