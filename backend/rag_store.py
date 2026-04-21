from __future__ import annotations

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import Docx2txtLoader, PyPDFLoader

load_dotenv()
USE_LOCAL = os.getenv("USE_LOCAL_EMBEDDINGS", "true").lower() == "true"

try:
    from langchain_chroma import Chroma
except ImportError:
    Chroma = None

if USE_LOCAL:
    try:
        from langchain_community.embeddings import OllamaEmbeddings
    except ImportError:
        OllamaEmbeddings = None
else:
    try:
        from langchain_openai import OpenAIEmbeddings
    except ImportError:
        OpenAIEmbeddings = None


class RagStore:
    def __init__(self, persist_dir: str | None = None):
        self.persist_dir = Path(persist_dir or os.getenv("CHROMA_PERSIST_DIR", "./chroma_db"))
        self.persist_dir.mkdir(parents=True, exist_ok=True)
        self.fallback_chunks: List[str] = []
        self.db = None
        self.embeddings = None

        if Chroma is not None:
            if USE_LOCAL and OllamaEmbeddings is not None:
                self.embeddings = OllamaEmbeddings(
                    model=os.getenv("EMBEDDING_MODEL", "nomic-embed-text")
                )
            elif not USE_LOCAL and OpenAIEmbeddings is not None:
                self.embeddings = OpenAIEmbeddings(
                    api_key=os.getenv("OPENAI_API_KEY"),
                    model=os.getenv("OPENAI_EMBEDDING_MODEL", "text-embedding-3-small"),
                )

            if self.embeddings is not None:
                self.db = Chroma(
                    collection_name="stealthai_docs",
                    embedding_function=self.embeddings,
                    persist_directory=str(self.persist_dir),
                )
        self.splitter = RecursiveCharacterTextSplitter(chunk_size=900, chunk_overlap=120)

    def add_file(self, file_path: str) -> int:
        path = Path(file_path)
        if path.suffix.lower() == ".pdf":
            docs = PyPDFLoader(str(path)).load()
        elif path.suffix.lower() in {".docx", ".doc"}:
            docs = Docx2txtLoader(str(path)).load()
        else:
            raise ValueError("Unsupported file format. Use PDF or DOCX.")

        chunks = self.splitter.split_documents(docs)
        if chunks:
            if self.db is not None:
                self.db.add_documents(chunks)
            else:
                self.fallback_chunks.extend([doc.page_content for doc in chunks])
        return len(chunks)

    def retrieve(self, query: str, top_k: int = 4) -> List[str]:
        if self.db is not None:
            docs = self.db.similarity_search(query, k=top_k)
            return [doc.page_content for doc in docs]

        query_terms = {term for term in query.lower().split() if term}
        scored = []
        for chunk in self.fallback_chunks:
            chunk_terms = set(chunk.lower().split())
            overlap = len(query_terms.intersection(chunk_terms))
            if overlap > 0:
                scored.append((overlap, chunk))
        scored.sort(key=lambda item: item[0], reverse=True)
        return [chunk for _, chunk in scored[:top_k]]
