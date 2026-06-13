'use client';

import { useState } from 'react';
import { createShortUrl } from './actions';

export default function Home() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    const formData = new FormData(event.target);
    const response = await createShortUrl(formData);

    setLoading(false);

    if (response.error) {
      setError(response.error);
    } else if (response.success) {
      const baseUrl = window.location.origin;
      setResult(`${baseUrl}/${response.data.short_code}`);
      event.target.reset();
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gray-50">
      <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-md">
        <h1 className="text-2xl font-bold text-gray-800 mb-6 text-center">URL Kısaltıcı</h1>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Uzun URL</label>
            <input
              type="text"
              name="url"
              placeholder="https://example.com/very-long-link"
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none text-black"
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition duration-200 disabled:opacity-50"
          >
            {loading ? 'Kısaltılıyor...' : 'Kısalt'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm font-medium text-green-800 mb-1">Kısaltılmış Linkiniz:</p>
            <a
              href={result}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline break-all font-mono text-lg"
            >
              {result}
            </a>
          </div>
        )}
      </div>
    </main>
  );
}