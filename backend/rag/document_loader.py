from langchain_community.document_loaders import PyMuPDFLoader
from langchain_core.documents import Document
from pathlib import Path


class DocumentLoader:
    def __init__(self,file_path :str):
        self.file_path = file_path


    def load_pdf(self)-> list[Document]:
        if not self.file_path:
            raise FileNotFoundError(f"file not found: {self.file_path}")
        loader = PyMuPDFLoader(str(self.file_path))
        documents = loader.load()
        return documents
    
         
        