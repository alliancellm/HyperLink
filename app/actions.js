'use server';

import { supabase } from '../lib/supabase';

function generateShortCode() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function createShortUrl(formData) {
  const originalUrl = formData.get('url');

  if (!originalUrl) {
    return { error: 'URL alanı boş olamaz.' };
  }

  try {
    new URL(originalUrl);
  } catch (_) {
    return { error: 'Geçersiz URL formatı.' };
  }

  let shortCode = generateShortCode();
  let isUnique = false;
  let attempts = 0;

  while (!isUnique && attempts < 5) {
    console.log(`[Döngü] Deneme ${attempts + 1}: Kod kontrol ediliyor -> ${shortCode}`);
    
    const { data, error } = await supabase
      .from('links')
      .select('id')
      .eq('short_code', shortCode)
      .maybeSingle(); // 0 satır dönerse hata fırlatmaz, null döner.

    if (error) {
      console.error('[Supabase Bağlantı Hatası]:', error.message);
      return { error: `Veritabanı sorgu hatası: ${error.message}` };
    }

    if (!data) {
      isUnique = true;
    } else {
      shortCode = generateShortCode();
      attempts++;
    }
  }

  if (!isUnique) {
    return { error: 'Benzersiz kod üretilemedi, lütfen tekrar deneyin.' };
  }

  console.log('[Supabase] Veritabanına kayıt isteği gönderiliyor...');
  const { data, error } = await supabase
    .from('links')
    .insert([{ original_url: originalUrl, short_code: shortCode }])
    .select()
    .maybeSingle();

  if (error) {
    console.error('[Supabase Kayıt Hatası]:', error.message);
    return { error: 'Veritabanı kayıt hatası: ' + error.message };
  }

  console.log('[Supabase] Kayıt başarılı:', data);
  return { success: true, data };
}