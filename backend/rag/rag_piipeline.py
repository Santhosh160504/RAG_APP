from .vector_store import VectorStore
from .embedding_manager import EmbeddingManager
from .text_splitter import TextSplitter
from .document_loader import DocumentLoader
from .retriver import RAGRetriever

from langchain_groq import ChatGroq
from dotenv import load_dotenv

load_dotenv()

class RAGPipeline:
    def __init__(self):
        self.text_splitter = TextSplitter()
        self.embedding_manager = EmbeddingManager()
        self.vector_store = VectorStore()
        self.retriver = RAGRetriever(
            vector_store=self.vector_store,
            embedding_manager=self.embedding_manager
        )
        self.llm = ChatGroq(model = "openai/gpt-oss-20b",temperature=0.2)
        self.conversation_history ={}
    def process_documents(self,file_path :str,collection_name:str):
        loader = DocumentLoader(file_path)
        documents = loader.load_pdf()
        chunks = self.text_splitter.split_documents(documents)
        texts = [chunk.page_content for chunk in chunks]
        embeddings = self.embedding_manager.generate_embeddings(texts)
        self.vector_store.add_document(
            collection_name=collection_name,
            embeddings=embeddings,
            chunks=chunks
        )
        return {
            "collection_name":collection_name,
            "total_page":len(documents),
            "total_chunks": len(chunks),
            "status": "success"

        }
    def ask_question(self, collection_name :str,question :str,top_k : int = 5):
        chat_history = self.conversation_history.setdefault(collection_name, [])
        history = "\n".join(f"User {item['question']} AI Response {item['answer']}" for item in chat_history[-5:])
        search_query = question
        if history:
            
            rewritten_prompt = f"""Rewrite the follow-up question as a standalone question
                                    using the conversation history. Return only the question.
                                    If the question is independent, return it unchanged.
                                    Do not introduce unrelated information.
                                    Return only the question.
                                    History:{history}
                                    Question:{question}

                                """
            search_query= self.llm.invoke(rewritten_prompt).content
        retrived_doc=self.retriver.retriver(collection_name=collection_name,query=search_query)
        if not retrived_doc:
            return{
                "answer":"There is no relavent chunks",
                "source": []
            }
        context =  "\n\n".join(doc['content']   for doc in retrived_doc)
        prompt = f"""Answer the question only using these context 
                    conversation history : {history}
                    context: {context}
                    questions: {question}
                    Answer :"""
        response = self.llm.invoke(prompt)
        chat_history.append({
            "question":question,
            "answer":response.content 
        })
        
        
        return{
            "answer": response.content,
            "source":retrived_doc
        }
    def clear_history(self, collection_name: str):
        self.conversation_history.pop(collection_name, None)
        
        

