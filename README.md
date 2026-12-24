# WorkDesk

WorkDesk is a MERN service workflow management system for creating, tracking, assigning, updating, and resolving service requests through the lifecycle `Pending -> In Progress -> Resolved`.

## Latest Updates

- Public users can create a service request without logging in.
- After creation, users are redirected to a public tracking page for that request.
- Request tracking refreshes automatically every 5 seconds while staff update progress.
- Staff login is still required for the service queue and request updates.
- Employees can progress request status in lifecycle order.
- Admins can assign requests, delete requests, and use `forceStatus` for lifecycle exceptions.
- JWT authentication, user registration/login, role middleware, and admin seeding are now included.

## Project Structure

- `Backend/` - Express, MongoDB Atlas, Mongoose API
- `Frontend/` - React, React Router DOM, Axios, Bootstrap 5 app
- `WorkDesk.postman_collection.json` - Postman examples
- `WorkDesk-Documentation.md` - detailed architecture, file, API, and data-flow documentation

## Backend Setup

Create `Backend/.env` from `Backend/.env.example` and set:

```env
PORT=8080
MONGO_URI=your MongoDB Atlas connection string
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
JWT_SECRET=your long random JWT secret
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

Install and run the backend:

```bash
cd Backend
npm install
npm run dev
```

## Admin Seed

Create the first admin account with:

```bash
cd Backend
node seedAdmin.js
```

Set your own password first (the others are optional):

```env
ADMIN_NAME=WorkDesk Admin
ADMIN_EMAIL=admin@workdesk.local
ADMIN_PASSWORD=choose your own
```

## Frontend Setup

Install and run the frontend:

```bash
cd Frontend
npm install
npm start
```

Open `http://localhost:3000`.

## Main Flows

Public user flow:

1. Open `/create-request`.
2. Submit a service request without logging in.
3. Use the redirected `/view-request/:id` page to track progress live.

Staff flow:

1. Login through `/login`.
2. Open `/requests` to view the service queue.
3. Open a request and update its status.

Admin flow:

1. Login as an admin.
2. Open `/admin` for the admin queue and approve new staff accounts there.
3. Assign users, update status, force status when needed, or delete requests.

## API Summary

Auth routes:

- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`
- `GET /api/v1/auth/pending` - admin only, accounts waiting for approval
- `PUT /api/v1/auth/:id/approve` - admin only

Request routes:

- `POST /api/v1/requests` - public create
- `GET /api/v1/requests` - protected staff queue
- `GET /api/v1/requests/:id` - public tracking
- `PUT /api/v1/requests/:id` - protected staff/admin update
- `DELETE /api/v1/requests/:id` - admin only

## Assumptions

- Public request tracking uses the request `_id` as the tracking ID, so anyone with that exact ID can view that request's progress.
- Employees can update request status only in the normal `Pending -> In Progress -> Resolved` order.
- Admins can send `forceStatus: true` on `PUT /api/v1/requests/:id` to bypass lifecycle order for edge cases such as reopening a resolved ticket.
