'use client';

import Link from 'next/link';

export default function Breadcrumbs({ items }) {
  return (
    <nav aria-label="Sayfa yolu" className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
      <Link
        href="/"
        className="hover:text-[var(--text-primary)] transition-colors"
      >
        Ana Sayfa
      </Link>

      {items.map((item, index) => (
        <span key={index} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true">/</span>
          {item.href ? (
            <Link
              href={item.href}
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-[var(--text-secondary)] font-medium">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
