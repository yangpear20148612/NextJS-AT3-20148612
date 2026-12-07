# MyJamJar Project Management Workspace - A Next.js App
## link: https://next-js-at-3-20148612.vercel.app/

A web-based project management dashboard for working with the MyJamJar API. It brings projects, tasks, milestones, comments, people, and library resources together in one workspace.

## Features

- **Dashboard:** View project progress, open and overdue tasks, upcoming milestones, and recent comments.
- **Projects:** Browse projects and view their tasks, milestones, and comments.
- **Tasks:** Manage tasks, status, assignees, due dates, checklists, and comments.
- **Milestones and comments:** Create and view milestones and comments associated with projects or tasks.
- **People:** Browse the workspace directory and assigned tasks.
- **Library:** Access project-related attachments and logged time.
- **Authentication:** Sign in with a MyJamJar account.

## Technology

- Next.js 15 (App Router)
- JavaScript (no TypeScript)
- React 18
- Bootstrap 5
- Axios
- ESLint 9

## Getting started

### Requirements

- Node.js and npm
- Access to a MyJamJar API instance and workspace
- A MyJamJar account

### Setup

1. Install the project's existing dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and set the values:

   ```env
   API_URL=http://localhost:8000/v1
   WORKSPACE_ID=your-workspace-id
   INTEGRATION_NAME=your-integration-name
   ```

   `API_URL` should be the API base URL, including its version path. These settings are read server-side; do not rename them with a `NEXT_PUBLIC_` prefix or commit real credentials.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) and sign in with your MyJamJar account.

## Available scripts

- `npm run dev` — Start the development server.
- `npm run build` — Create a production build.
- `npm start` — Run the production server.
- `npm run eslint` — Lint the project.

## API documentation

See the [MyJamJar API documentation](https://documenter.getpostman.com/view/30237461/2sBY4HT3hk).
