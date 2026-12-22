# RAG_APP

Upload a PDF, ask questions about it, and review the passages used to answer. The React client talks to a FastAPI backend that indexes documents with Chroma and uses Groq for chat.

## Run locally

Install uv and Node.js 22.12 or newer. Create `backend/.env` with one line, replacing the placeholder with your Groq API key.

```dotenv
GROQ_API_KEY=your_key_here
```

From the project root, start the backend.

```powershell
Set-Location backend
uv sync --locked
uv run uvicorn main:app --host 127.0.0.1 --port 8000
```

Open a second terminal at the project root and start the frontend.

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open the local URL printed by Vite and select **Try a sample PDF**. See the [frontend guide](frontend/README.md) for usage and deployment details.

Keep the service local unless you add access controls. Users share one document library. Questions, recent conversation context and retrieved passages are sent to Groq. Uploaded PDFs, the database and the vector index are stored in `backend/data/` and excluded from Git.
