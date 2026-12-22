from fastapi import FastAPI
from rag.rag_piipeline import RAGPipeline
from Routes.documents import router as document_router
from Routes.chat import router as chat_router
from database import init_db


init_db()


app = FastAPI(title="RAG Application")

pipeline = RAGPipeline()
app.state.pipeline = pipeline
app.include_router(document_router)
app.include_router(chat_router)
