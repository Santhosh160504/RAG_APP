from fastapi import APIRouter,UploadFile,File,HTTPException
from pathlib import Path
from fastapi import Request
import shutil
import uuid
from database import save_document,get_all_documents,delete_document

router = APIRouter(prefix="/documents",tags=["Documents"])
UPLOAD_DIR = Path("data/uploads")
UPLOAD_DIR.mkdir(parents=True,exist_ok=True)
## /documents

@router.post("/upload")
def upload_document(request:Request,file:  UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException (
            status_code=400,
            detail="Only PDF files are allowed"
        )
    document_id = str(uuid.uuid4())
    file_path = UPLOAD_DIR / f"{document_id}.pdf"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    pipeline = request.app.state.pipeline
    result = pipeline.process_documents(
        file_path= str(file_path),
        collection_name = document_id
    )
    save_document(
    document_id=document_id,
    filename=file.filename,
    total_pages=result["total_page"],
    total_chunks=result["total_chunks"]
    )
    return {
        "document_id": document_id,
        "filename": file.filename,
        "total_pages": result["total_page"],
        "total_chunks": result["total_chunks"],
        "status": "uploaded"
    }

@router.get("/")
def list_documents():
    return get_all_documents()

@router.delete("/{document_id}")
def remove_document(document_id: str, request: Request):
    file_path = UPLOAD_DIR / f"{document_id}.pdf"

    if not file_path.is_file():
        raise HTTPException(status_code=404, detail="Document not found")

    pipeline = request.app.state.pipeline
    pipeline.vector_store.delete_collection(document_id)
    pipeline.clear_history(document_id)
    file_path.unlink()
    delete_document(document_id)

    return {"message": "Document deleted successfully"}
