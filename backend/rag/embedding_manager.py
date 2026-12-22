from sentence_transformers import SentenceTransformer

class EmbeddingManager:
    def __init__(self,model_name: str = "all-MiniLM-L6-v2"):
        self.model_name = model_name
        self.model = SentenceTransformer(self.model_name)
    def generate_embeddings(self, texts :list[str])-> list[list[float]]:
        embedings = self.model.encode(texts)
        return embedings.tolist()
    def generate_embedding_query(self,query:str )-> list[str]:
        embeddings = self.model.encode(query)
        return embeddings.tolist()
    
    

        