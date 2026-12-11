# Jobbee API

Jobbee is a Node.js and Express REST API backed by MongoDB and Mongoose. It supports account management, job discovery, employer job listings, and job applications with resume uploads.

- API prefix: `/api/v1`
- OpenAPI specification: [Document/swagger.yaml](Document/swagger.yaml)
- Main entry point: `app.js`

## Contents

- [Project flow](#project-flow)
- [Architecture and code layout](#architecture-and-code-layout)
- [Requirements and local setup](#requirements-and-local-setup)
- [Configuration](#configuration)
- [Authentication and roles](#authentication-and-roles)
- [API reference](#api-reference)
- [End-to-end user journeys](#end-to-end-user-journeys)
- [Data model](#data-model)
- [Filtering, uploads, and operational behavior](#filtering-uploads-and-operational-behavior)
- [Known implementation caveats](#known-implementation-caveats)
- [Tests](#tests)

## Project flow

The application accepts JSON and multipart requests through Express, applies shared middleware, dispatches requests to routers, and uses controllers and services to access MongoDB or external resources.

```mermaid
flowchart LR
    Client[Web or mobile client]
    subgraph API[Express application - /api/v1]
        Middleware[Parsing, cookies, uploads, security, rate limit, CORS]
        Routes[Authentication, jobs, and user routes]
        Auth[JWT and role checks on protected routes]
        Controllers[Controllers]
        Services[Services and query helpers]
        Models[Mongoose user and job models]
    end
    Database[(MongoDB)]
    Mail[Mailtrap email service]
    Uploads[(Resume files on server disk)]

    Client --> Middleware --> Routes
    Routes --> Auth --> Controllers
    Routes --> Controllers
    Controllers --> Services
    Controllers --> Models
    Services --> Models --> Database
    Services --> Mail
    Services --> Uploads
    Controllers --> Client
```

Public routes skip authentication. Protected routes accept a JWT from the `token` cookie or an `Authorization: Bearer <token>` header. Role checks are applied to employer, applicant, and admin operations.

## Architecture and code layout

| Path | Responsibility |
| --- | --- |
| `app.js` | Loads configuration, connects to MongoDB, installs application middleware, mounts routers, and starts the HTTP server. |
| `routes/authentication.js` | Registration, login, password recovery, reset, and logout endpoints. |
| `routes/jobsRoute.js` | Job search, job details, radius search, status summaries, employer listing management, and applications. |
| `routes/userRoute.js` | Authenticated profile, password, application-history, published-jobs, and admin endpoints. |
| `controllers/` | Translates HTTP requests into service/model calls and formats JSON responses. |
| `services/` | Account, job, and user business logic. |
| `models/usersModel.js` | User schema, password hashing/comparison, JWT creation, and reset-token generation. |
| `models/jobModels.js` | Job schema, validation, slug creation, location fields, and embedded applicant data. |
| `middleware/auth.js` | JWT authentication and role authorization. |
| `middleware/asyncErr.js` | Forwards rejected controller promises to Express error handling. |
| `middleware/errors.js` | Custom error response middleware (currently not mounted by `app.js`). |
| `utils.js/apiFilters.js` | Filtering, sorting, field selection, topic search, and pagination for list endpoints. |
| `utils.js/jwtToken.js` | Adds the JWT cookie and token response fields after registration/login/reset. |
| `utils.js/sendEmail.js` | Sends password recovery messages through Mailtrap. |
| `config/db.js` | Opens the MongoDB connection using `DB_LOCAL_URI`. |
| `config/config.env` | Local environment configuration; keep credentials private and do not commit secrets. |
| `Document/swagger.yaml` | OpenAPI 3.0 specification for the HTTP API. |
| `testcase/` | Mocha tests grouped by authentication, jobs, users, and email. |

Most request flows follow `route -> middleware -> controller -> service/model -> MongoDB`. Some user controller operations query Mongoose models directly.

## Requirements and local setup

Install a Node.js version compatible with the dependencies in `package.json`, and have a MongoDB instance available.

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create or update `config/config.env` with the variables listed below.
3. Ensure the MongoDB URI is reachable and the directory configured by `UPLOAD_PATH` exists and is writable.
4. Start the development server:

   ```sh
   npm run dev
   ```

   Or start without Nodemon:

   ```sh
   npm start
   ```

5. The server listens on `PORT`. For example, with `PORT=3000`, the API base URL is `http://localhost:3000/api/v1`.

The `prod` script sets `NODE_ENV=production` and starts Nodemon; use the script appropriate to your deployment process.

## Configuration

`app.js` loads `config/config.env` relative to the project working directory. Supply values locally; do not put real credentials in source control.

| Variable | Purpose |
| --- | --- |
| `PORT` | Port used by the Express server. |
| `NODE_ENV` | Runtime environment label. |
| `DB_LOCAL_URI` | MongoDB connection URI. |
| `JWT_SECRET` | Secret used to sign and verify JWTs. |
| `JWT_EXPIRE_TIME` | JWT lifetime accepted by `jsonwebtoken`. |
| `COOKIE_EXPIRE_TIME` | Authentication-cookie lifetime in days. |
| `UPLOAD_PATH` | Directory used to store uploaded resumes. |
| `MAX_FILE_SIZE` | Maximum resume size checked by the upload service, in bytes. |
| `MAIL_TOKEN` | Mailtrap API credential used for password-reset email. |
| `MAILTRAP_FROM_EMAIL` | Sender email address for Mailtrap. |
| `MAILTRAP_FROM_NAME` | Sender display name for Mailtrap. |
| `GEOCODER_PROVIDER` | Geocoder provider setting. |
| `GEOCODER_API_KEY` | Geocoder credential, if geocoding is enabled. |

The password recovery flow needs the Mailtrap variables. The job schema currently uses configured default location data; the geocoder variables are not used to resolve each submitted address at present.

## Authentication and roles

### Token lifecycle

- Registration and login return a JWT in the JSON response and set it in an HTTP-only `token` cookie.
- Protected routes also accept `Authorization: Bearer <token>`.
- The JWT contains the user's MongoDB ID and expires according to `JWT_EXPIRE_TIME`.
- Logout expires the cookie on the client.
- Password reset tokens are emailed, stored as a hash, and expire after 30 minutes. Successful reset returns a new JWT.
- Passwords must be at least 8 characters and are hashed with bcrypt before storage.

### Roles

| Role | Access |
| --- | --- |
| `user` | Apply to jobs, view applied jobs, and manage their profile. |
| `employeer` | Create jobs and view published jobs. The role spelling is `employeer` in the current code. |
| `admin` | Admin user listing/deletion routes and employer-level job routes. Admin is not assignable through public registration. |

All routes in `routes/userRoute.js` require authentication. The routes in `routes/jobsRoute.js` are public unless their operation explicitly requires authentication.

## API reference

All paths below are relative to `/api/v1`. See [Document/swagger.yaml](Document/swagger.yaml) for request schemas and response structures.

### Authentication

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Create an account with `name`, `email`, and `password`; optional role is `user` or `employeer`. |
| `POST` | `/login` | Public | Authenticate with `email` and `password`. |
| `POST` | `/password/forgot` | Public | Send a password recovery email for `email`. |
| `PUT` | `/password/reset/{token}` | Public | Set a new password using the emailed token and a `password` body field. |
| `GET` | `/logout` | Authenticated | Expire the authentication cookie. |

### Jobs

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/jobs` | Public | List jobs; supports filters, topic search, sorting, field selection, and pagination. |
| `GET` | `/job/{id}/{slug}` | Public | Fetch one job by MongoDB ID and slug. |
| `GET` | `/job/radius/{zipcode}/{distance}` | Public | Search jobs within `distance` miles. |
| `GET` | `/jobs/status/{topic}` | Public | Aggregate job counts and salary/position statistics by experience for a topic. |
| `POST` | `/job/new` | Employer or admin | Create a job listing. |
| `PUT` | `/job/{id}` | Employer or admin | Update a job listing. |
| `DELETE` | `/job/{id}` | Employer or admin | Delete a job listing. |
| `PUT` | `/job/{id}/apply` | User | Submit a resume using multipart field `file` (PDF or DOCX). |

### User and admin

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/me` | Authenticated | Get the current profile and populated applied-job data. |
| `GET` | `/jobs/applied` | User | List jobs the current user applied to. |
| `GET` | `/jobs/published` | Employer or admin | List jobs published by the current account. |
| `PUT` | `/password/update` | Authenticated | Change password with `currentPassword` and `newPassword`. |
| `PUT` | `/me/update` | Authenticated | Update profile `name` and/or `email`. |
| `DELETE` | `/me/delete` | Authenticated | Delete the current account and related application/employer data. |
| `GET` | `/admin/users` | Admin | List users; supports filtering, sorting, field selection, and pagination. |
| `DELETE` | `/admin/user/{id}` | Admin | Admin user-removal operation. |

### Job request fields

Job creation requires `title`, `description`, `address`, `company`, `industry`, `jobType`, `minEducation`, `experience`, `salary`, and `user`. The `user` value is a MongoDB user ID in the current implementation. Optional fields include `email`, `position`, and `lastDate`.

Supported values:

- `industry`: `Business`, `Information Technology`, `Banking`, `Education/Training`, `Telecommunication`, `Others`
- `jobType`: `Permanent`, `Temporary`, `Internship`
- `minEducation`: `Bachelors`, `Masters`, `PhD`
- `experience`: `No experience`, `1 Year - 2 Years`, `2 Year - 5 Years`, `5+ years`
- `title` maximum length: 150 characters
- `description` maximum length: 1000 characters

## End-to-end user journeys

### New applicant registers, logs in, and applies

```mermaid
sequenceDiagram
    autonumber
    actor Applicant
    participant API as Jobbee API
    participant Auth as Auth service
    participant User as User model
    participant DB as MongoDB
    participant Jobs as Job service
    participant Disk as Resume storage

    Applicant->>API: POST /api/v1/register
    API->>Auth: Validate and create account
    Auth->>User: Create user and hash password
    User->>DB: Store user
    API-->>Applicant: 200 with JWT and token cookie
    Applicant->>API: POST /api/v1/login (email, password)
    API->>Auth: Verify credentials
    Auth->>User: Compare password hash
    User->>DB: Read user
    API-->>Applicant: 200 with JWT and token cookie
    Applicant->>API: GET /api/v1/jobs
    API->>Jobs: Filter and paginate jobs
    Jobs->>DB: Query job listings
    API-->>Applicant: Job results
    Applicant->>API: GET /api/v1/job/{id}/{slug}
    API->>DB: Fetch selected job
    API-->>Applicant: Job details
    Applicant->>API: PUT /api/v1/job/{id}/apply (multipart file)
    API->>API: Verify JWT and user role
    API->>Jobs: Validate deadline, duplicate application, and resume
    Jobs->>Disk: Save PDF or DOCX resume
    Jobs->>DB: Add applicant ID and resume filename to job
    API-->>Applicant: Application result
```

An already-registered applicant starts at login. To review submitted applications later, call `GET /api/v1/jobs/applied`; `GET /api/v1/me` also includes populated applied-job details.

Registration itself already returns a JWT and sets the authentication cookie, so the login step in the diagram is optional immediately after signup; login is needed again on a later visit if the token is no longer available.

### Employer publishes a job

```mermaid
sequenceDiagram
    autonumber
    actor Employer
    participant API as Jobbee API
    participant Auth as Auth and role middleware
    participant Job as Job service/model
    participant DB as MongoDB

    Employer->>API: POST /api/v1/login
    API-->>Employer: JWT and token cookie
    Employer->>API: POST /api/v1/job/new (job fields)
    API->>Auth: Verify JWT and employeer/admin role
    Auth-->>API: Authorized
    API->>Job: Validate and create listing
    Job->>DB: Store job
    API-->>Employer: Created job
    Employer->>API: GET /api/v1/jobs/published
    API->>DB: Find jobs owned by current account
    API-->>Employer: Published jobs
```

### Password recovery

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant API as Jobbee API
    participant Auth as Auth service
    participant DB as MongoDB
    participant Mail as Mailtrap

    User->>API: POST /api/v1/password/forgot (email)
    API->>Auth: Generate one-time reset token
    Auth->>DB: Save token hash and 30-minute expiry
    Auth->>Mail: Send reset URL and raw token
    Mail-->>User: Password recovery email
    User->>API: PUT /api/v1/password/reset/{token} (new password)
    API->>Auth: Hash token and check expiry
    Auth->>DB: Update password and clear reset token
    API-->>User: New JWT and token cookie
```

## Data model

### User

- `name`, unique `email`, `password`, and `role`
- Roles assignable through the user model: `user` or `employeer`; default: `user`
- Password is selected out of normal queries and hashed on save
- Reset-token hash and expiry are stored temporarily during password recovery
- `jobsApplied` is a virtual relation populated from job application records

### Job

- Listing fields include title, slug, description, contact email, address, company, industry, job type, minimum education, position count, experience, salary, posting date, and closing date.
- The `user` field references the posting account.
- Location is stored as a GeoJSON point.
- `applicantApplied` is an embedded list containing applicant IDs and uploaded resume filenames; it is excluded from ordinary job queries by default.
- New job titles are slugified before save. The default closing date is seven days after creation.

## Filtering, uploads, and operational behavior

### Listing and search

`GET /jobs` supports:

- `page` (default `1`) and `limit` (default `10`)
- `sort` with comma-separated fields; prefix with `-` for descending order
- `fields` with comma-separated response field names
- `q` for text search; hyphens in the phrase are converted to spaces
- Advanced Mongo-style comparisons such as `salary[gte]=50000`; supported operators are `gt`, `gte`, `lt`, `lte`, and `in`

`GET /admin/users` supports filter, sort, field selection, and pagination, but not topic search.

### Resume upload

Apply with `multipart/form-data` and the file field named `file`. The service accepts `.pdf` and `.docx` extensions and checks the configured `MAX_FILE_SIZE`. Uploaded files are stored under `UPLOAD_PATH`; the filename is generated from the applicant name and job ID.

### Shared middleware

`app.js` installs body parsing, static file serving from `public/`, Helmet, cookie parsing, file upload handling, Mongo sanitization, HPP, rate limiting, and CORS. The limiter is configured for 5 requests per 10-minute window across the app.

## Known implementation caveats

These are details of the current code, not intended API guarantees:

- The radius route accepts a ZIP code, but the service currently uses configured fixed coordinates rather than geocoding that ZIP code or each job address.
- Job creation passes the request body directly to Mongoose. The authenticated account ID is not automatically assigned to `user`; the model requires `user`.
- The job-update service refers to undefined `req` and `deleteJob` values. Treat `PUT /job/{id}` as incomplete until that code path is corrected.
- The application service references `res` in its upload callback although it only receives `req`. The upload may be saved, but the successful HTTP response path is incomplete.
- The admin user-removal service cleans up related data but does not currently delete the user document.
- Job update/delete routes enforce an employer-or-admin role, but the delete service does not check that an employer owns the target job.
- `middleware/errors.js` is present, but `app.js` does not register it. Errors forwarded by `asyncErr` therefore use Express's default error handling rather than the project's custom JSON formatter.

## Tests

Run the Mocha suite with:

```sh
npm test
```

Tests are organized under `testcase/` by authentication, jobs, users, and email behavior. Shared fixtures are in `testcase/testData.js`.

## React authentication client

The React/Vite login and registration UI is in `client/` and runs independently from the API:

1. Copy `client/.env.example` to `client/.env` and set `VITE_API_PROXY_TARGET` to the backend origin (default: `http://localhost:3000`).
2. In `client/`, install dependencies and start the UI:

   ```sh
   npm install
   npm run dev
   ```

3. Open the Vite URL shown in the terminal. The development server proxies `/api` requests to the backend. Set `VITE_API_BASE_URL` when the API is served at a different path in the deployed environment.

The client uses the API's HTTP-only auth cookie and does not persist the returned token in browser storage. For production on a separate origin, configure the hosting proxy and API CORS policy to allow credentialed requests from the frontend origin.
