
# Phase 4 - Authentication and Authorization

## Objective

Implement secure user authentication, session management,
and role-based authorization for ElectronicsHub.

## User Roles

- CUSTOMER
- SELLER
- ADMIN

Public registration must always assign the CUSTOMER role.
Elevated roles require authorized administrative approval.

## Authentication Technologies

- Argon2id password hashing
- JWT access tokens
- Cryptographically random refresh tokens
- HTTP-only authentication cookies
- PostgreSQL session storage
- Prisma ORM
- Zod input validation
- Helmet security headers
- Express Rate Limit
- React Context
- React Router
- Axios

## Database Models

### User

- ID
- First name
- Last name
- Email
- Password hash
- Role
- Account status
- Email verification status
- Creation timestamp
- Update timestamp

### Session

- ID
- User ID
- Refresh token hash
- Expiration timestamp
- Revocation timestamp
- Creation timestamp
- Update timestamp

## Authentication Strategy

- Hash passwords using Argon2id.
- Issue short-lived JWT access tokens.
- Use cryptographically random refresh tokens.
- Store refresh token hashes in PostgreSQL.
- Rotate refresh tokens when sessions are refreshed.
- Store browser credentials in HTTP-only cookies.
- Validate session status on protected requests.
- Revoke sessions when users log out.
- Support multiple sessions per user.

## Proposed Token Lifetimes

- Access token: 15 minutes.
- Refresh session: Maximum of 7 days.

## Security Requirements

- Never store plaintext passwords.
- Never expose password hashes through API responses.
- Never store authentication tokens in localStorage.
- Never accept elevated roles from public registration.
- Validate all authentication inputs.
- Normalize email addresses consistently.
- Apply rate limiting to authentication endpoints.
- Verify token signatures, issuers, audiences and expiration.
- Enforce authorization on the backend.
- Validate resource ownership.
- Implement CSRF protection.
- Restrict CORS to trusted origins.
- Use HTTPS and secure cookies in production.
- Keep authentication secrets outside source control.
- Revoke sessions after relevant security-sensitive changes.
- Detect and respond to refresh token reuse.
- Avoid logging passwords and authentication credentials.

## Planned Authentication Endpoints

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/refresh
- POST /api/auth/logout
- GET /api/auth/me
- GET /api/users/profile
- PATCH /api/users/profile
- PATCH /api/users/password

## Frontend Architecture

- Authentication context
- Authentication service
- Registration page
- Login page
- Protected routes
- Role-based routes
- Persistent authentication
- User profile page
- Logout functionality

## Future Integration

Authenticated user accounts will support:

- Shopping carts
- Wishlists
- Orders
- Seller dashboards
- Administrator dashboards
- AI shopping conversations
- Custom PC configurations
- OCR hardware recognition history

## Status

Step 1 - Authentication Architecture Design

The architecture is designed but has not yet been
implemented or security tested.
