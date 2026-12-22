import chromadb
import hashlib
from langchain_core.documents import Document


class VectorStore:
    def __init__(self, persist_directory: str = "./data/vector_store"):
        self.client = chromadb.PersistentClient(path=persist_directory)

    def get_collection(self, collection_name: str):
        return self.client.get_or_create_collection(
            name=collection_name, configuration={"hnsw": {"space": "cosine"}}
        )

    def add_document(
        self,
        collection_name: str,
        chunks: list[Document],
        embeddings: list[list[float]],
    ):
        collection = self.get_collection(collection_name)
        ids = [
            hashlib.sha256(f"{i}_{chunk.page_content}".encode()).hexdigest()
            for i, chunk in enumerate(chunks)
        ]
        collection.upsert(
            ids=ids,
            documents=[chunk.page_content for chunk in chunks],
            metadatas=[chunk.metadata for chunk in chunks],
            embeddings=embeddings,
        )
        print("Chunks after storing:", collection.count())

    def search(
        self, collection_name: str, query_embeddings: list[float], top_k: int = 5
    ):
        collection = self.get_collection(collection_name)
        print("total stored chunks ", collection.count())
        result = collection.query(
            query_embeddings=query_embeddings,
            n_results=top_k,
            include=["documents", "metadatas", "distances"],
        )
        return result
    def delete_collection(self, collection_name: str):
        self.client.delete_collection(name=collection_name)
