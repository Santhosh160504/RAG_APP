import sqlite3
from pathlib import Path

DB_PATH = Path("data/rag.db")
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_connection()

    conn.execute("""
        CREATE TABLE IF NOT EXISTS documents (
            document_id TEXT PRIMARY KEY,
            filename TEXT NOT NULL,
            total_pages INTEGER,
            total_chunks INTEGER,
            uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    conn.execute("""
    CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        document_id TEXT NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    """)

    conn.commit()
    conn.close()

def save_document(document_id, filename, total_pages, total_chunks):
    conn = get_connection()

    conn.execute("""
        INSERT INTO documents 
        (document_id, filename, total_pages, total_chunks)
        VALUES (?, ?, ?, ?)
    """, (document_id, filename, total_pages, total_chunks))

    conn.commit()
    conn.close()
def get_all_documents():
    conn = get_connection()
    documents = conn.execute("SELECT * FROM documents").fetchall()
    conn.close()

    return [dict(doc) for doc in documents]
def delete_document(document_id):
    conn = get_connection()
    conn.execute(
        "DELETE FROM documents WHERE document_id = ?",
        (document_id,)
    )
    conn.commit()
    conn.close()
def get_document(document_id):
    conn = get_connection()

    document = conn.execute(
        "SELECT * FROM documents WHERE document_id = ?",
        (document_id,)
    ).fetchone()

    conn.close()
    return dict(document) if document else None

def save_chat(document_id, question, answer):
    conn = get_connection()

    conn.execute("""
        INSERT INTO chat_history (document_id, question, answer)
        VALUES (?, ?, ?)
    """, (document_id, question, answer))

    conn.commit()
    conn.close()