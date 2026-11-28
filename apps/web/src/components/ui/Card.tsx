import type { ReactNode } from 'react';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="card">
      {title && <h2 style={{ marginTop: 0 }}>{title}</h2>}
      {children}
    </section>
  );
}
