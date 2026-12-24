# WorkDesk - Smart Service Workflow Management System

WorkDesk is a MERN application for creating, viewing, assigning, updating, deleting, and tracking service requests through the lifecycle `Pending -> In Progress -> Resolved`.

## Project Structure

```text
Backend/
  config/db.js
  controllers/authController.js
  controllers/requestController.js
  middleware/authMiddleware.js
  middleware/errorHandler.js
  middleware/optionalAuthMiddleware.js
  middleware/roleMiddleware.js
  models/Request.js
  models/User.js
  routes/authRoutes.js
  routes/requestRoutes.js
  utils/generateToken.js
  .env
  .env.example
  MyServer.js
  seedAdmin.js
  package.json
  package-lock.json

Frontend/
  public/favicon.svg
  src/components/HeaderComponent.js
  src/components/FooterComponent.js
  src/components/RequestListComponent.js
  src/components/CreateRequestComponent.js
  src/components/LoginComponent.js
  src/components/ProtectedRoute.js
  src/components/RegisterComponent.js
  src/components/ViewRequestComponent.js
  src/components/UpdateRequestComponent.js
  src/services/AuthService.js
  src/services/RequestService.js
  src/styles/app.css
  src/App.js
  src/index.js
  index.html
  vite.config.js
  package.json
  package-lock.json

WorkDesk.postman_collection.json
WorkDesk-Documentation.md
```

## Installation Guide

1. Open `Backend/.env`.
2. Paste your MongoDB Atlas connection string into `MONGO_URI`.
3. Install and run the backend:

```bash
cd Backend
npm install
npm run dev
```

4. In another terminal, install and run the frontend:

```bash
cd Frontend
npm install
npm start
```

5. Open `http://localhost:3000`.

## MongoDB Atlas Connection Setup

Create a MongoDB Atlas cluster, create a database user, allow your IP address in Network Access, then copy the driver connection string from Atlas. Put the exact string in `Backend/.env`.

```env
PORT=8080
MONGO_URI=your exact MongoDB Atlas connection string
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
JWT_SECRET=your strong JWT signing secret
```

The backend reads these values with `dotenv` and connects through `mongoose.connect()`.

## Backend Files

### `Backend/package.json`

Purpose: Defines backend metadata, dependencies, and run commands.

Imports: This is JSON, so it has no JavaScript imports.

Dependencies:

- `express`: Creates the HTTP API server.
- `mongoose`: Connects Node.js to MongoDB Atlas and defines models.
- `dotenv`: Loads variables from `.env`.
- `cors`: Allows the React frontend to call the backend.
- `bcrypt`: Hashes user passwords before saving.
- `jsonwebtoken`: Signs and verifies JWT authentication tokens.
- `nodemon`: Restarts the server during development.

Scripts:

- `npm run dev`: Runs `nodemon MyServer.js`.
- `npm start`: Runs `node MyServer.js`.

### `Backend/package-lock.json`

Purpose: Locks exact installed backend dependency versions so installs are repeatable.

Imports: This is JSON, so it has no JavaScript imports.

### `Backend/.env` and `Backend/.env.example`

Purpose: Store environment-specific settings outside source code.

Variables:

- `PORT`: Backend port. The app uses `8080`.
- `MONGO_URI`: MongoDB Atlas connection string.
- `NODE_ENV`: Environment name.
- `FRONTEND_URL`: The frontend origin allowed by CORS.
- `JWT_SECRET`: Secret used to sign and verify login tokens.

### `Backend/config/db.js`

Purpose: Connects the backend to MongoDB Atlas.

Import:

- `mongoose`: Used to call `mongoose.connect()`.

Function:

- `connectDB()`: Reads `MONGO_URI`, checks that it exists, connects to MongoDB, logs success, and throws a clear error if the connection fails.

### `Backend/models/User.js`

Purpose: Defines authenticated WorkDesk users.

Import:

- `mongoose`: Used to create the schema and model.
- `bcrypt`: Used by the pre-save hook and password comparison method.

Schema fields:

- `name`: Required user display name.
- `email`: Required, unique, lowercased email address.
- `password`: Required password hash. Plain passwords are hashed before save.
- `role`: Must be `employee` or `admin`; defaults to `employee`.
- `createdAt`: Defaults to the current date and time.

Methods:

- `comparePassword(candidate)`: Compares a login password with the stored hash.

### `Backend/models/Request.js`

Purpose: Defines the MongoDB document structure for service requests.

Import:

- `mongoose`: Used to create the schema and model.

Schema fields:

- `requestTitle`: Required text, minimum 3 characters.
- `description`: Required text, minimum 10 characters.
- `category`: Required text.
- `priority`: Must be `Low`, `Medium`, or `High`; defaults to `Medium`.
- `status`: Must be `Pending`, `In Progress`, or `Resolved`; defaults to `Pending`.
- `raisedBy`: Optional `User` ObjectId reference. It is set when an authenticated staff user creates a request and remains `null` for public requests.
- `assignedTo`: Optional `User` ObjectId reference; defaults to `null`.
- `createdAt`: Defaults to the current date and time.

Export:

- `mongoose.model("Request", requestSchema)`: Gives controllers a model for creating and reading request documents.

### `Backend/controllers/authController.js`

Purpose: Handles registration, login, and current-user lookup.

Imports:

- `User`: The Mongoose user model.
- `generateToken`: Signs JWTs for authenticated sessions.

Controller functions:

- `register(req, res)`: Creates a user and always forces `role` to `employee`, ignoring any role sent by the client.
- `login(req, res)`: Verifies email and password, then returns `{ token, user: { id, name, email, role } }`.
- `getMe(req, res)`: Returns the authenticated user for the token attached to the request.

### `Backend/controllers/requestController.js`

Purpose: Contains all CRUD business logic.

Imports:

- `mongoose`: Validates MongoDB ObjectIds.
- `Request`: The Mongoose model.
- `User`: Used to validate real `assignedTo` account references.

Helpers:

- `asyncHandler(controller)`: Sends async errors to Express error middleware.
- `createHttpError(statusCode, message)`: Creates errors with HTTP status codes.
- `ensureValidObjectId(id)`: Rejects invalid MongoDB IDs before querying.
- `isValidStatusTransition(currentStatus, nextStatus)`: Allows only `Pending -> In Progress -> Resolved`.

Controller functions:

- `createRequest(req, res)`: Creates a request from title, description, category, and priority. If a valid token is present, `raisedBy` is set from `req.user.id`; public requests keep `raisedBy` as `null`.
- `getAllRequests(req, res)`: Authenticated employees and admins receive all requests sorted by newest first.
- `getRequestById(req, res)`: Public tracking endpoint that fetches one request by ID.
- `updateRequest(req, res)`: Employees may update request status in normal lifecycle order. Admins may update `status` and `assignedTo`.
- `deleteRequest(req, res)`: Deletes one request and returns a success message. The route is admin-only.

### `Backend/middleware/authMiddleware.js`

Purpose: Protects API routes with JWT authentication.

Behavior:

- Reads `Authorization: Bearer <token>`.
- Verifies the token with `JWT_SECRET`.
- Attaches `req.user = { id, role }`.
- Returns `401` for missing, invalid, or expired tokens.

### `Backend/middleware/optionalAuthMiddleware.js`

Purpose: Allows public routes to accept a token when present without requiring login.

Behavior:

- Reads `Authorization: Bearer <token>` when provided.
- Attaches `req.user = { id, role }` for valid tokens.
- Allows requests with no token to continue.
- Returns `401` when an invalid token is explicitly provided.

### `Backend/middleware/roleMiddleware.js`

Purpose: Restricts a route to allowed roles.

Behavior:

- `roleMiddleware(["admin"])` allows admins through.
- Returns `403` when the authenticated user's role is not in the allowed role list.

### `Backend/routes/authRoutes.js`

Purpose: Maps authentication URLs to controller functions.

Routes:

- `POST /register`: Register an employee account.
- `POST /login`: Login and receive a JWT.
- `GET /me`: Protected route that returns the current user.

Because `MyServer.js` mounts this router at `/api/v1/auth`, the full login route is `POST /api/v1/auth/login`.

### `Backend/routes/requestRoutes.js`

Purpose: Maps API URLs to controller functions.

Imports:

- `express`: Creates the router.
- Controller functions from `requestController.js`.
- `authMiddleware`: Protects request list, update, and delete routes.
- `optionalAuthMiddleware`: Lets public create and tracking routes work with or without a token.
- `roleMiddleware`: Restricts delete to admins.

Routes:

- `POST /`: Public create request route. If the caller is logged in, the request is linked to that user.
- `GET /`: Protected staff queue. Employees and admins see all requests.
- `GET /:id`: Public tracking route for one request.
- `PUT /:id`: Update a request. Employees and admins may call this route, with role-based rules in the controller.
- `DELETE /:id`: Delete request. Admin only.

Because `MyServer.js` mounts this router at `/api/v1/requests`, the full create route is `POST /api/v1/requests`.

### `Backend/utils/generateToken.js`

Purpose: Signs JWTs with `id` and `role`.

Behavior:

- Uses `process.env.JWT_SECRET`.
- Sets token expiration to 7 days.

### `Backend/seedAdmin.js`

Purpose: Creates one admin user from environment-provided or fallback credentials.

Usage:

```bash
cd Backend
node seedAdmin.js
```

Environment overrides:

- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

This script is not exposed through an API route.

### `Backend/middleware/errorHandler.js`

Purpose: Converts backend errors into consistent JSON responses.

Function:

- `errorHandler(error, req, res, next)`: Handles validation errors, invalid IDs, duplicate values, database connection errors, and unexpected server errors.

Response shape:

```json
{
  "success": false,
  "message": "Error Message"
}
```

### `Backend/MyServer.js`

Purpose: Starts the Express server.

Imports:

- `express`: Creates the app.
- `dotenv`: Loads `.env`.
- `cors`: Enables frontend access.
- `connectDB`: Connects MongoDB.
- `requestRoutes`: Adds request APIs.
- `errorHandler`: Handles all errors.

Main setup:

- Calls `dotenv.config()`.
- Enables CORS for `FRONTEND_URL`.
- Enables `express.json()`.
- Adds `GET /api/health`.
- Mounts auth routes at `/api/v1/auth`.
- Mounts request routes at `/api/v1/requests`.
- Adds a 404 handler.
- Adds the global error handler.
- Starts the server after MongoDB connects.

## Backend APIs

### Register

`POST /api/v1/auth/register`

Request body:

```json
{
  "name": "Jane Employee",
  "email": "jane.employee@workdesk.local",
  "password": "Password@123"
}
```

Returns a message and no token: an admin must approve the account on `/admin` before it can log in. The backend always stores new registrations with `role: "employee"` even if the request body includes another role.

### Login

`POST /api/v1/auth/login`

Request body:

```json
{
  "email": "jane.employee@workdesk.local",
  "password": "Password@123"
}
```

Returns:

```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "name": "Jane Employee",
    "email": "jane.employee@workdesk.local",
    "role": "employee"
  }
}
```

### Get Current User

`GET /api/v1/auth/me`

Requires:

```http
Authorization: Bearer <token>
```

Returns the authenticated user's `id`, `name`, `email`, and `role`.

### Create Request

`POST /api/v1/requests`

Login is not required. If `Authorization: Bearer <token>` is present, the request is linked to that logged-in user; otherwise it is created as a public request.

Request body:

```json
{
  "requestTitle": "Network Issue",
  "description": "Internet not working in Lab 2",
  "category": "IT Support",
  "priority": "High"
}
```

Returns the created request with default `status` as `Pending`, `raisedBy` set to the authenticated user or `null`, default `assignedTo` as `null`, and a generated `createdAt`. The returned `_id` is used as the tracking ID.

### Get All Requests

`GET /api/v1/requests`

Requires:

```http
Authorization: Bearer <token>
```

Authenticated employees and admins receive all requests sorted by latest first. Public users cannot list the queue.

### Get Request By ID

`GET /api/v1/requests/:id`

Login is not required. This endpoint powers public request tracking by tracking ID.

Returns one request. Invalid IDs return `400`; missing records return `404`.

### Update Request

`PUT /api/v1/requests/:id`

Requires:

```http
Authorization: Bearer <token>
```

Request body:

```json
{
  "status": "In Progress",
  "assignedTo": "user-object-id",
  "forceStatus": false
}
```

Employees may update request `status` for any request, but must follow `Pending -> In Progress -> Resolved`. If an employee is also the original authenticated creator of a pending request, they may still update `requestTitle`, `description`, `category`, and `priority`. Admins may update `status` and `assignedTo` for any request. Admin status updates must follow `Pending -> In Progress -> Resolved` unless `forceStatus: true` is sent.

### Delete Request

`DELETE /api/v1/requests/:id`

Requires:

```http
Authorization: Bearer <admin-token>
```

Deletes one request and returns a success message. Admin only.

## Frontend Files

### `Frontend/package.json`

Purpose: Defines frontend dependencies and scripts.

Imports: This is JSON, so it has no JavaScript imports.

Dependencies:

- `react` and `react-dom`: Build the UI.
- `react-router-dom`: Handles browser routes.
- `axios`: Calls the backend APIs.
- `bootstrap`: Provides responsive UI styles.
- `vite`: Runs and builds the React app.

Scripts:

- `npm start`: Runs the React app on port `3000`.
- `npm run build`: Creates a production build.

### `Frontend/package-lock.json`

Purpose: Locks exact installed frontend dependency versions so installs are repeatable.

Imports: This is JSON, so it has no JavaScript imports.

### `Frontend/index.html`

Purpose: Browser entry page for Vite.

Important line:

- `<script type="module" src="/src/index.js"></script>` loads the React app.

### `Frontend/vite.config.js`

Purpose: Configures Vite for React.

Imports:

- `defineConfig`: Gives Vite a typed configuration shape.
- `normalizePath`: Makes Windows and Unix paths consistent inside the custom Vite plugin.
- `transformWithOxc`: Converts JSX in source `.js` files before Vite import analysis.
- `react`: Enables React fast refresh support.

Functions:

- `jsAsJsxPlugin()`: A small pre-transform plugin that keeps the requested `.js` file names while allowing JSX syntax in the modern Vite 8 build pipeline.

Configuration:

- `optimizeDeps.rolldownOptions.moduleTypes[".js"]`: Lets Vite dependency scanning treat source `.js` files as JSX during development.

### `Frontend/public/favicon.svg`

Purpose: Browser tab icon for WorkDesk.

### `Frontend/src/index.js`

Purpose: Starts React.

Imports:

- `React`: Enables React strict mode.
- `createRoot`: Mounts React into the page.
- Bootstrap CSS and JS: Provides styles and navbar behavior.
- `app.css`: Custom WorkDesk styles.
- `App`: Main route component.

Functionality:

- Finds the `root` div from `index.html`.
- Renders `<App />` inside `<React.StrictMode>`.

### `Frontend/src/App.js`

Purpose: Defines the page layout and routes.

Imports:

- `BrowserRouter`, `Routes`, `Route`, `Link`: Configure navigation.
- Header, footer, list, create, view, and update components.
- Login, register, and protected-route components.

Components:

- `HomePage`: Dashboard landing screen.
- `NotFoundPage`: 404 page for unknown routes.
- `App`: Wraps the app with router, header, main content area, and footer.

Routes:

- `/`: Home.
- `/login`: Public login form.
- `/register`: Public registration form.
- `/requests`: Protected staff request list. Employees and admins see the service queue.
- `/create-request`: Public create form.
- `/view-request/:id`: Public request tracking screen with live status refresh.
- `/update-request/:id`: Staff status update screen. Employees can progress status; admins can also assign and force status.
- `/admin`: Admin-only request list. Admins see all requests because the backend returns all rows for admin tokens.
- `*`: 404 page.

### `Frontend/src/services/AuthService.js`

Purpose: Centralizes auth API calls and browser session storage.

Import:

- `axios`: HTTP client.

Functions:

- `register(userData)`: Calls `POST /api/v1/auth/register`. The account must be approved before it can log in.
- `login(credentials)`: Calls `POST /api/v1/auth/login`, stores the returned JWT and user in `localStorage`.
- `logout()`: Clears the stored JWT and user.
- `getCurrentUser()`: Reads the stored user from `localStorage`.
- `getToken()`: Reads the stored JWT from `localStorage`.

### `Frontend/src/services/RequestService.js`

Purpose: Centralizes all Axios API calls.

Import:

- `axios`: HTTP client.

Constants:

- `API_BASE_URL`: Defaults to `http://localhost:8080/api/v1/requests`.
- `apiClient`: Axios instance with base URL, JSON headers, and timeout.
- Request interceptor: Adds `Authorization: Bearer <token>` from `localStorage` to every request call when a token exists.

Functions:

- `getErrorMessage(error)`: Converts Axios errors into user-friendly text.
- `handleApiError(error)`: Throws a normal JavaScript error.
- `createRequest(requestData)`: Calls `POST /`.
- `getAllRequests()`: Calls `GET /`.
- `getRequestById(id)`: Calls `GET /:id`.
- `updateRequest(id, requestData)`: Calls `PUT /:id`.
- `deleteRequest(id)`: Calls `DELETE /:id`.

### `Frontend/src/components/HeaderComponent.js`

Purpose: Responsive Bootstrap navbar.

Import:

- `NavLink`: Creates navigation links with active route styling.
- `AuthService`: Reads the current user and logs out.

Component:

- `HeaderComponent`: Shows WorkDesk brand and public Create Request access, Login/Register when logged out, and user name, role, Logout, staff request links, and an Admin link when logged in as an admin.

### `Frontend/src/components/LoginComponent.js`

Purpose: Login form.

Functionality:

- Sends email and password through `AuthService.login()`.
- Stores the JWT through `AuthService`.
- Redirects to `/requests` after successful login.

### `Frontend/src/components/RegisterComponent.js`

Purpose: Employee registration form.

Functionality:

- Sends name, email, and password through `AuthService.register()`.
- Stores the JWT through `AuthService`.
- Redirects to `/requests` after successful registration.

### `Frontend/src/components/ProtectedRoute.js`

Purpose: Guards protected frontend routes.

Behavior:

- Redirects to `/login` if no JWT or user exists in `localStorage`.
- Redirects to `/` when `allowedRoles` is provided and the current user's role is not allowed.

### `Frontend/src/components/FooterComponent.js`

Purpose: Footer content.

Component:

- `FooterComponent`: Shows project name, team name, and copyright year.

### `Frontend/src/components/CreateRequestComponent.js`

Purpose: Form for creating a new service request.

Imports:

- `useState`: Stores form state and errors.
- `useNavigate`: Redirects after successful creation.
- `AuthService`: Checks whether Cancel should return to the staff queue or home page.
- `RequestService`: Calls the backend.

Functions:

- `validateForm()`: Checks required fields and minimum lengths.
- `handleChange(event)`: Updates the correct form field.
- `handleSubmit(event)`: Prevents browser reload, validates, sends data to backend, and redirects to `/view-request/:id` for live tracking.

### `Frontend/src/components/RequestListComponent.js`

Purpose: Displays all requests in a searchable, filterable, paginated table.

Imports:

- `useEffect`, `useMemo`, `useState`: Manage data, computed filters, loading, and pagination.
- `Link`, `useLocation`, `useNavigate`: Route links and success messages.
- `RequestService`: Calls APIs.

Functions:

- `fetchRequests()`: Loads all requests from backend.
- `handleDelete(id)`: Confirms and deletes a request.

Features:

- Search by title, category, technician, or request owner.
- Filter by status and priority.
- Pagination with 5 rows per page.
- Loading spinner.
- Empty state UI.
- Bootstrap status and priority badges.
- Staff users see Edit actions and the request owner column. Admin users also see Delete.

### `Frontend/src/components/ViewRequestComponent.js`

Purpose: Displays one request in a professional live tracking layout.

Imports:

- `useEffect`, `useState`: Load request data and poll for status updates.
- `Link`, `useLocation`, `useParams`: Read the route ID, success state, and navigate.
- `RequestService`: Calls API.

Functionality:

- Fetches one request using the URL ID and refreshes it every 5 seconds.
- Shows a `Pending -> In Progress -> Resolved` progress tracker.
- Shows title, description, category, priority, status, technician, and created date.
- Provides a link to update the request for logged-in staff users.

### `Frontend/src/components/UpdateRequestComponent.js`

Purpose: Staff screen for updating lifecycle status and, for admins, assigned technician.

Imports:

- `useEffect`, `useMemo`, `useState`: Load request, compute allowed statuses, save form state.
- `Link`, `useParams`: Read route ID and navigate.
- `RequestService`: Calls update API.

Functions:

- `allowedStatuses`: Lets a request stay in the same status or move one step forward.
- `handleChange(event)`: Updates form fields.
- `handleSubmit(event)`: Sends status updates to backend and shows confirmation. Admin submissions can also include assigned user and `forceStatus`.

### `Frontend/src/styles/app.css`

Purpose: Custom UI styling on top of Bootstrap.

Styles include:

- WorkDesk theme colors.
- Dashboard spacing.
- Workflow panel.
- Cards, forms, buttons, detail grids, live tracking progress, empty states, and responsive table behavior.

## Complete Frontend-Backend Data Flow

1. User opens `http://localhost:3000`.
2. React Router shows the matching page.
3. A component calls a method in `RequestService.js`.
4. `RequestService.js` sends an Axios request to `http://localhost:8080/api/v1/requests`.
5. Express receives the request in `MyServer.js`.
6. Express forwards the request to `requestRoutes.js`.
7. The route calls the matching controller function.
8. The controller uses the `Request` Mongoose model.
9. Mongoose reads or writes data in MongoDB Atlas.
10. Controller returns JSON to the frontend.
11. React updates the UI with loading, success, error, table, form, or card states.

Public users can create a request and track it by ID without logging in. Authenticated staff routes include the stored JWT in the `Authorization` header. The backend uses that token to attach `req.user`, protect the staff queue, allow employees to progress status in lifecycle order, and allow admins to assign, force status, and delete.

## Project Architecture Diagram

```mermaid
flowchart LR
  U["User Browser"] --> R["React App"]
  R --> C["React Components"]
  C --> S["AuthService.js and RequestService.js / Axios"]
  S --> A["Express API"]
  A --> AUTH["authMiddleware / optionalAuthMiddleware / roleMiddleware"]
  AUTH --> RT["requestRoutes.js"]
  A --> ART["authRoutes.js"]
  RT --> CTRL["requestController.js"]
  ART --> ACTRL["authController.js"]
  CTRL --> M["Request Mongoose Model"]
  ACTRL --> UMODEL["User Mongoose Model"]
  M --> DB["MongoDB Atlas"]
  UMODEL --> DB
  A --> EH["errorHandler.js"]
```

## Data Flow Diagram

```mermaid
sequenceDiagram
  participant User
  participant React
  participant Axios
  participant Express
  participant Controller
  participant MongoDB

  User->>React: Login, submit, or view service request
  React->>Axios: Call AuthService or RequestService method
  Axios->>Express: HTTP request with JWT when needed
  Express->>Controller: Optionally authenticate, authorize, and route to controller
  Controller->>MongoDB: Mongoose query or write
  MongoDB-->>Controller: Request data
  Controller-->>Express: JSON response
  Express-->>Axios: API response
  Axios-->>React: Parsed data or error
  React-->>User: Updated UI
```

## Assumptions

- Admins can send `forceStatus: true` on `PUT /api/v1/requests/:id` to bypass the normal `Pending -> In Progress -> Resolved` order for edge cases such as reopening a resolved ticket. Non-admin status changes still use the existing lifecycle validation behavior and cannot use this bypass.
- Public request tracking uses the request `_id` as the tracking ID. The full request list remains protected, but anyone with a valid tracking ID can view that specific request's progress.

## Postman Collection

Import `WorkDesk.postman_collection.json` into Postman. The collection includes:

- Register
- Login
- Get Current User
- Create Request (Public)
- Get All Requests
- Track Request By ID (Public)
- Update Request
- Delete Request

Set `auth_token` after login, and set `request_id` after creating or listing a request.
