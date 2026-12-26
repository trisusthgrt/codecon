# CodeCon

CodeCon is a collaborative code editor. The React frontend runs code through Wandbox, and the Socket.IO backend synchronizes room membership, the active language, and each language's draft.

## Project layout

```text
backend/
  server.js           Process entry point and HTTP/Socket.IO composition
  src/app.js          Express routes, health check, and optional static build
  src/rooms/          Room state, socket event handlers, and event names
  test/               HTTP and Socket.IO integration tests
frontend/
  public/             Static assets and the HTML entry point
  src/app/            Application routes and theme provider
  src/features/
    rooms/            Room launcher, recent rooms, and socket client
    editor/           Editor page, workspace panes, and editor state
    languages/        Language catalog and picker
    execution/        Wandbox client and execution state
  src/shared/ui/      Shared icons, avatars, and clipboard feedback
  src/styles/        Base, shared, and feature styles
```

## Local development

Install the frontend and backend independently using Node.js 22 or newer. Run these commands from the repository root in PowerShell.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
```

Start the backend and frontend in separate terminals.

```powershell
npm.cmd --prefix backend run dev
```

```powershell
npm.cmd --prefix frontend run dev
```

Open [http://localhost:3001](http://localhost:3001). The backend defaults to port 3002 and exposes `/healthz`. The frontend reads its development URL from `frontend/.env.development`. If you override the backend's `PORT`, set `REACT_APP_BACKEND_URL` to the matching URL before starting the frontend.

## Build and test

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix frontend test -- --watchAll=false
npm.cmd --prefix frontend run build
```

The backend tests use temporary loopback ports. The frontend tests mock the execution provider.

## Deployment

Run `npm start` from `backend/` for the Socket.IO service. Set `PORT` when your host assigns a port. Set `REACT_APP_BACKEND_URL` to the backend's public URL before building the frontend. When the frontend is hosted separately, configure its static host to serve `index.html` for `/editor/:roomId` links. To serve the frontend from Express, set `FRONTEND_BUILD_DIR` to the built frontend directory. Express defaults to `backend/build`.

Room drafts are held in memory by a single backend process until the last peer leaves. Room IDs act as invite links. The browser sends execution requests directly to Wandbox, so execution availability depends on that service.

### Render deployment history in GitHub

The [Render deployment status workflow](.github/workflows/render-deployment.yml) tracks the current CodeCon Render service. It creates a GitHub deployment under **Render Production** for `main` and reports success when Render marks that exact commit live.

Create a Render API key with **Deploys → Read** access and add it in GitHub under **Settings → Secrets and variables → Actions** as the repository secret `RENDER_API_KEY`. In Render, use **Auto-Deploy → On Commit** so Render starts the deployment while GitHub Actions waits for its result. For a different Render service, update the service ID and environment URL in the workflow.
