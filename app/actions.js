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

export async function createShortUrl(formData, userId = null) {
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
    const { data, error } = await supabase
      .from('links')
      .select('id')
      .eq('short_code', shortCode)
      .maybeSingle();

    if (error) return { error: `Veritabanı hatası: ${error.message}` };

    if (!data) {
      isUnique = true;
    } else {
      shortCode = generateShortCode();
      attempts++;
    }
  }

  if (!isUnique) return { error: 'Benzersiz kod üretilemedi.' };

  const { data, error } = await supabase
    .from('links')
    .insert([{ 
      original_url: originalUrl, 
      short_code: shortCode,
      user_id: userId // Kullanıcı ID'si mevcutsa eşleştirilir
    }])
    .select()
    .maybeSingle();

  if (error) return { error: 'Veritabanı kayıt hatası: ' + error.message };

  return { success: true, data };
}