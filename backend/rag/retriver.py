from .vector_store import VectorStore
from .embedding_manager import EmbeddingManager


class RAGRetriever:
    def __init__(self, vector_store: VectorStore, embedding_manager: EmbeddingManager):
        self.vector_store = vector_store
        self.embedding_manger = embedding_manager

    def retriver(
        self,
        collection_name: str,
        query: str,
        top_k: int = 5,
        score_threshold: float = 0.0,
    ) -> list[dict[str:any]]:
        query_embeddings = self.embedding_manger.generate_embedding_query(query)
        results = self.vector_store.search(
            collection_name=collection_name,
            query_embeddings=query_embeddings,
            top_k=top_k,
        )
        documents = results["documents"][0]
        metadatas = results["metadatas"][0]
        distances = results["distances"][0]
        retrived_doc = []
        for doc, metadata, distance in zip(documents, metadatas, distances):
            similarity_distance = 1 - distance
            if similarity_distance >= score_threshold:
                retrived_doc.append(
                    {"content": doc, "metadata": metadata, "similarity_score": distance}
                )
        return retrived_doc
