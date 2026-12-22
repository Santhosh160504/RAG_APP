# Folio

React, TypeScript and Vite client for the FastAPI service in the sibling `backend` directory. The browser calls `/api` on its own origin. Vite forwards those requests to `http://127.0.0.1:8000` in development and preview.

## Run locally

Use Node 22.12 or newer. If FastAPI is already running, skip the first terminal.

In a PowerShell terminal at the project root, start FastAPI with its configured Python environment and Groq key. The backend resolves its database and file storage relative to the working directory.

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

In another terminal at the project root, run the following commands.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the local URL Vite prints. To change the backend address, set `RAG_API_URL=http://127.0.0.1:8001` in `frontend/.env.local` and restart Vite. Keep API credentials on the backend.

## Usage

- Upload a PDF, drop it into the workspace, or choose **Try a sample PDF** to upload the included two-page solar system guide. The server stores and indexes each upload.
- Select a PDF to chat. Try asking “Which planet is closest to the Sun?” about the sample. Expand the source excerpts to see retrieved passages and page numbers. Retrieved passages may include text that the answer did not use.
- Switch documents in the sidebar. The visible chat and drafts are kept in React state until reload. Preferences use local storage. The server maintains its own context per document until restart or deletion.
- Click the connection indicator to refresh the library. **Connected** indicates that the backend is reachable. Groq is contacted when asking questions.
- Deleting a document removes its server-side PDF, index and in-memory conversation for everyone using the service.

## Build and deployment

Run `npm run build` to type-check and build into `dist`, then `npm run preview` for a local preview. For static hosting, serve `dist` at the site root and configure a reverse proxy that strips `/api` before forwarding requests to FastAPI. Preserve the trailing slash in `/documents/` and allow enough time for embedding and model requests.

The existing FastAPI routes share one document library, with no user authentication. Keep the app local or restrict access at the proxy. Relevant passages, questions and recent conversation context go to the configured Groq model.
