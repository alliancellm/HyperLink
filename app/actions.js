'use server';

import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import {
  createUser,
  getUserByEmail,
  getUserById,
  createLink,
  getLinkByShortCode,
  getLinkById,
  deleteLink,
  getUserLinks,
  getUserAnalytics,
} from '@/lib/data';
import { createSession, getSession, deleteSession } from '@/lib/auth';

const RESERVED_CODES = new Set([
  'login',
  'register',
  'dashboard',
  'api',
  '_next',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function generateShortCode(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(crypto.randomInt(0, chars.length));
  }
  return result;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function registerAction(formData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !EMAIL_REGEX.test(email)) {
    return { error: 'Geçerli bir e-posta adresi girin.' };
  }

  if (password.length < 6) {
    return { error: 'Şifre en az 6 karakter olmalıdır.' };
  }

  if (password.length > 128) {
    return { error: 'Şifre çok uzun.' };
  }

  try {
    const existing = getUserByEmail(email);
    if (existing) {
      return { error: 'Bu e-posta adresi zaten kayıtlı.' };
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = createUser(email, passwordHash);
    return { success: true, user };
  } catch (error) {
    return { error: `Kayıt sırasında hata oluştu: ${error.message}` };
  }
}

export async function loginAction(formData) {
  const email = String(formData.get('email') || '').trim().toLowerCase();
  const password = String(formData.get('password') || '');

  if (!email || !password) {
    return { error: 'E-posta ve şifre gereklidir.' };
  }

  try {
    const user = getUserByEmail(email);
    if (!user) {
      return { error: 'E-posta veya şifre hatalı.' };
    }

    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return { error: 'E-posta veya şifre hatalı.' };
    }

    await createSession(user.id, user.email);
    return { success: true, user: { id: user.id, email: user.email } };
  } catch (error) {
    return { error: `Giriş sırasında hata oluştu: ${error.message}` };
  }
}

export async function logoutAction() {
  await deleteSession();
  return { success: true };
}

export async function getCurrentUserAction() {
  const session = await getSession();
  if (!session?.userId) {
    return { user: null };
  }

  const user = getUserById(session.userId);
  if (!user) {
    return { user: null };
  }

  return { user: { id: user.id, email: user.email } };
}

export async function getDashboardDataAction() {
  const session = await getSession();
  if (!session?.userId) {
    return { error: 'Oturum açmanız gerekiyor.', unauthorized: true };
  }

  try {
    const links = getUserLinks(session.userId);
    const analytics = getUserAnalytics(session.userId);
    return { success: true, links, analytics };
  } catch (error) {
    return { error: `Veriler alınamadı: ${error.message}` };
  }
}

export async function createShortUrl(formData) {
  let originalUrl = '';

  if (formData instanceof FormData) {
    originalUrl = String(formData.get('url') || formData.get('original_url') || '').trim();
  } else if (formData && typeof formData === 'object') {
    originalUrl = String(formData.url || formData.original_url || '').trim();
  }

  if (!originalUrl) {
    return { error: 'URL alanı boş olamaz.' };
  }

  if (originalUrl.length > 2048) {
    return { error: 'URL en fazla 2048 karakter olabilir.' };
  }

  if (!isValidHttpUrl(originalUrl)) {
    return { error: 'Geçersiz URL. Sadece http:// veya https:// adresleri desteklenir.' };
  }

  // Kullanıcı kimliği daima sunucu oturumundan alınır (istemciden gelen değer kabul edilmez)
  const session = await getSession();
  const userId = session?.userId || null;

  let shortCode = generateShortCode();
  let isUnique = false;
  let attempts = 0;

  while (!isUnique && attempts < 10) {
    if (!RESERVED_CODES.has(shortCode.toLowerCase()) && !getLinkByShortCode(shortCode)) {
      isUnique = true;
    } else {
      shortCode = generateShortCode();
      attempts++;
    }
  }

  if (!isUnique) {
    return { error: 'Benzersiz kod üretilemedi. Lütfen tekrar deneyin.' };
  }

  try {
    const data = createLink(originalUrl, shortCode, userId);
    return { success: true, data };
  } catch (error) {
    return { error: `Veritabanı kayıt hatası: ${error.message}` };
  }
}

export async function deleteShortUrl(linkId) {
  try {
    const session = await getSession();
    if (!session?.userId) {
      return { error: 'Bu işlem için oturum açmanız gerekiyor.' };
    }

    if (!linkId || typeof linkId !== 'string') {
      return { error: 'Geçersiz link kimliği.' };
    }

    const link = getLinkById(linkId);
    if (!link) {
      return { error: 'Link bulunamadı.' };
    }

    if (link.user_id !== session.userId) {
      return { error: 'Bu linki silme yetkiniz yok.' };
    }

    deleteLink(linkId);
    return { success: true };
  } catch (error) {
    return { error: `Beklenmeyen hata: ${error.message}` };
  }
}
