"use client";

import { useEffect, useState } from "react";

type HistoryItem = {
  id: number;
  prompt: string;
  response: string;
  model: string;
  created_at: string;
};

export default function HistoryPage() {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    fetch("http://localhost:8000/history")
      .then((res) => res.json())
      .then((data) => setItems(data))
      .catch(() => setItems([]));
  }, []);

  return (
    <main style={{ padding: 20 }}>
      <h1>StealthAI History</h1>
      {items.map((item) => (
        <article key={item.id} style={{ borderBottom: "1px solid #ddd", marginBottom: 12 }}>
          <div>
            <strong>{new Date(item.created_at).toLocaleString()}</strong> ({item.model})
          </div>
          <p>{item.response}</p>
        </article>
      ))}
    </main>
  );
}
