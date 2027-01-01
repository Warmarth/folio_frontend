# Folio Frontend

Folio is a developer learning platform built with Next.js. This frontend handles the learner experience, mentor workflows, profile creation, exercise browsing, submission review, and mentorship interactions.

The app expects a running backend API to provide authentication, exercise data, profile management, mentor and learner actions, and submission endpoints.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- ESLint

## Prerequisites

- Node.js 20.9+
- npm
- A running Folio backend API on a local address such as `http://127.0.0.1:5000`

## Environment Setup

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:5000
NEXT_PUBLIC_PLAYGROUND_WS_URL=ws://127.0.0.1:4000
```

`NEXT_PUBLIC_API_URL` is used for all API calls. `NEXT_PUBLIC_PLAYGROUND_WS_URL` is the [language server](https://github.com/Warmarth/lsp) that shows errors in the code editor; use a `wss://` address on an HTTPS site. Both are visible in the browser and fixed at build time, so rebuild after changing them.

To run all four parts of Folio together, see the [setup guide](https://github.com/Warmarth/folio/blob/main/docs/setup.md).

Make sure the backend allows requests from:

- `http://localhost:3000`
- `http://127.0.0.1:3000`

## Local Development

```bash
npm install
npm run dev
```

Then open:

- `http://localhost:3000`

Useful scripts:

```bash
npm run lint
npm run build
npm run start
```

## App Features

- Web playground for HTML, CSS, JavaScript and React. It runs in the learner's browser, inside a sandboxed frame; React and imported packages come from esm.sh. Code in `.ts` and `.tsx` files runs, and can be submitted, only when its types are right; other packages than React are not checked
- SQL playground: run your tables to see them, or upload a CSV file to make one, then query them
- Playground subscription and video courses, paid on Paystack's page. [How it works and how to set it up](https://github.com/Warmarth/folio#paid-content)
- Landing page and public marketing content
- User registration and login
- Learner dashboard with profiles and mentorship discovery
- Exercise catalog and exercise detail pages
- Exercise submission flow
- Mentor dashboard for creating exercises and reviewing submissions
- Learner and mentor profile management
- Mentorship request and status workflows

## Main Routes

### Public

| Route       | Purpose                                    |
| ----------- | ------------------------------------------ |
| `/`         | Landing page                               |
| `/register` | Create a new account                       |
| `/login`    | Sign in and store the JWT/access token     |
| `/me`       | View and manage the signed-in user profile |

### Learner / Dashboard

| Route                        | Purpose                               |
| ---------------------------- | ------------------------------------- |
| `/dashboard`                 | Learner home and profile overview     |
| `/dashboard/user/[id]`       | User profile detail                   |
| `/dashboard/exercises`       | List available exercises              |
| `/dashboard/exercises/[id]`  | Open an exercise and submit work      |
| `/dashboard/courses`         | Find, buy and watch video courses     |
| `/dashboard/payment`         | Where Paystack sends learners back to |
| `/dashboard/projects`        | Project-related views                 |
| `/dashboard/code-review`     | Review workflow and submissions       |
| `/dashboard/mentorship`      | Browse mentors and request mentorship |
| `/dashboard/mentorship/[id]` | Mentor profile and mentorship details |
| `/dashboard/progress`        | Progress tracking                     |
| `/dashboard/settings`        | Account settings                      |

### Mentor

| Route                               | Purpose                         |
| ----------------------------------- | ------------------------------- |
| `/mentor`                           | Mentor entry and profile setup  |
| `/mentor/dashboard`                 | Mentor dashboard overview       |
| `/mentor/dashboard/create_exercise` | Create a new exercise           |
| `/mentor/exercises`                 | Manage mentor-created exercises |
| `/mentor/exercises/[id]`            | Exercise detail and management  |
| `/mentor/courses`                   | Make, publish and sell courses  |
| `/mentor/submissions`               | Review learner submissions      |
| `/mentor/learners`                  | View assigned learners          |
| `/mentor/performance`               | Mentor performance and activity |
| `/mentor/settings`                  | Mentor settings                 |

### Admin

| Route             | Purpose                                         |
| ----------------- | ----------------------------------------------- |
| `/admin`          | Overview                                        |
| `/admin/people`   | Learners and mentors                            |
| `/admin/payments` | Playground price, Folio's share, latest payments |

## Authentication Notes

Protected routes rely on the browser-stored token named `access_token`. The app reads this token from local storage before calling secured API endpoints.

## Project Structure

```text
app/
  landing and route pages for public, learner, and mentor flows
  components/
    shared UI logic used across pages
public/
  static assets
```

## Backend Dependency

This repository is the frontend client only. It connects to the Folio backend API for business logic and persistence. Make sure the backend is running before testing authenticated flows.

## Notes

- The app is designed for local development with a separate API service.
- If the backend URL changes, update `NEXT_PUBLIC_API_URL` in `.env.local`.
- For production deployment, set this environment variable to the correct public API endpoint.
