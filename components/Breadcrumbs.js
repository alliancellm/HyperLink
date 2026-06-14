'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Breadcrumbs({ items }) {
  const router = useRouter();

  return (
    <nav className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-6">
      <Link 
        href="/" 
        className="hover:text-blue-400 transition-colors duration-200 flex items-center gap-1"
      >
        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
        Ana Sayfa
      </Link>
      
      {items.map((item, index) => (
        <div key={index} className="flex items-center gap-2">
          <svg className="w-3 h-3 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          {item.href ? (
            <Link 
              href={item.href} 
              className="hover:text-blue-400 transition-colors duration-200"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-slate-300">{item.label}</span>
          )}
        </div>
      ))}
    </nav>
  );
}
