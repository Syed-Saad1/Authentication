# Authentication App — Routes and Use Cases

## Frontend routes

| Page/action               | URL                     |
| ------------------------- | ----------------------- |
| Sign in                   | `/auth/login`           |
| Register                  | `/auth/register`        |
| Verify email              | `/auth/verify-email`    |
| Request password reset    | `/auth/forgot-password` |
| Reset password            | `/auth/reset-password`  |
| Account                   | `/account`              |
| Change signed-in password | `/account/password`     |

`/` and `/auth` redirect to `/auth/login`. Email is carried between verification and reset pages in the query string.

## Use cases

1. **Register and verify:** submit name/email/password, then verify the email using the OTP.
2. **Sign in:** submit credentials; the API sets a secure session cookie and opens `/account`.
3. **Sign out:** revoke the current session, clear its cookie, then return to sign-in.
4. **Change password:** require the current session and password; update the hash, revoke every active session, and require a new sign-in.
5. **Recover password:** request an OTP, set a new password, revoke every active session, then sign in again.
6. **Check service:** the shared auth/account shell reads `GET /api/health` and displays the service status.

## Code structure

- `src/app/auth/` and `src/app/account/` define page URLs; each page delegates to a shared auth or account component.
- `src/components/auth/` contains the shared form flow, account panel, visual frame, and service status.
- `src/lib/auth-api.js` contains the browser API client.
- `src/lib/mailer.js` creates the SMTP transport; `src/services/email.service.js` formats OTP emails.
- `src/services/otp.service.js` stores, emails, expires, and verifies email and reset codes.
- Existing API route handlers remain under `src/app/api/`; controller, service, middleware, and utility layers remain under their respective `src/` folders.

## Notes

OTP email delivery uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and optional `SMTP_FROM`. Local secrets stay in the ignored `.env`; `.env.example` is a blank template. OTP email flows now run in production when valid SMTP settings are supplied. Lint passes with warnings from generated Prisma files. No live SMTP message was sent during implementation.
