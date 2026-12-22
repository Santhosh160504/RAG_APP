from fastapi import APIRouter,HTTPException,Request
from pydantic import BaseModel
from database import get_document

router = APIRouter(prefix="/chat",tags=[])

class ChatRequest(BaseModel):
    document_id:str
    question : str
    top_k :int = 5

@router.post("/ask")
def ask_question(request: Request,data : ChatRequest):
    if not get_document(data.document_id):
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )
    pipeline = request.app.state.pipeline
    result = pipeline.ask_question(
        collection_name = data.document_id,
        question = data.question
    )
    return result