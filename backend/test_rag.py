from rag.rag_piipeline import RAGPipeline

pipeline = RAGPipeline()

response = pipeline.ask_question(
    collection_name="test_pdf",
    question="What is RAG?"
)
print(response["answer"])

response = pipeline.ask_question(
    collection_name="test_pdf",
    question="How does it work?"
)
print(response["answer"])