from __future__ import annotations

from datetime import datetime
from typing import List

from sqlalchemy import DateTime, Integer, String, Text, create_engine, desc
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, sessionmaker


class Base(DeclarativeBase):
    pass


class SessionEntry(Base):
    __tablename__ = "session_entries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    prompt: Mapped[str] = mapped_column(Text)
    response: Mapped[str] = mapped_column(Text)
    model: Mapped[str] = mapped_column(String(120), default="claude-sonnet-4-20250514")
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)


class SessionStore:
    def __init__(self, db_url: str = "sqlite:///./stealthai.db") -> None:
        self.engine = create_engine(db_url, connect_args={"check_same_thread": False})
        self.SessionLocal = sessionmaker(bind=self.engine, autocommit=False, autoflush=False)
        Base.metadata.create_all(bind=self.engine)

    def add_entry(self, prompt: str, response: str, model: str) -> None:
        with Session(self.engine) as db:
            db.add(SessionEntry(prompt=prompt, response=response, model=model))
            db.commit()

    def get_recent_entries(self, limit: int = 30) -> List[SessionEntry]:
        with Session(self.engine) as db:
            rows = db.query(SessionEntry).order_by(desc(SessionEntry.created_at)).limit(limit).all()
            return rows
