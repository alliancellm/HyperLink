import { supabase } from '../../lib/supabase';
import { redirect, notFound } from 'next/navigation';

// Sayfanın önbelleğe alınmasını engeller ve her istekte dinamik olarak çalışmasını zorunlu kılar
export const dynamic = 'force-dynamic';

export default async function RedirectPage({ params }) {
  const { code } = await params;

  // 1. Koda ait orijinal URL ve mevcut tıklanma sayısını getir
  const { data, error } = await supabase
    .from('links')
    .select('original_url, clicks')
    .eq('short_code', code)
    .maybeSingle();

  // Kod veritabanında yoksa veya hata oluştuysa 404 sayfasına gönder
  if (error || !data) {
    notFound();
  }

  // 2. Tıklanma sayısını arka planda 1 artır
  await supabase
    .from('links')
    .update({ clicks: data.clicks + 1 })
    .eq('short_code', code);

  // 3. Kullanıcıyı orijinal URL'e yönlendir
  redirect(data.original_url);
}