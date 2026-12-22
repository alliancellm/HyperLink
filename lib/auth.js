import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

function getSecretKey() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0) {
    return new TextEncoder().encode(process.env.JWT_SECRET.trim());
  }

  if (globalThis.__hyperlinkJwtSecret) {
    return globalThis.__hyperlinkJwtSecret;
  }

  // Yerel kurulumda .env.local tanımlı değilse makineye özel kalıcı rastgele anahtar üret
  const secretFile = path.join(/*turbopackIgnore: true*/ process.cwd(), '.jwt-secret');
  let secret;
  try {
    if (fs.existsSync(secretFile)) {
      secret = fs.readFileSync(secretFile, 'utf8').trim();
    }
    if (!secret) {
      secret = crypto.randomBytes(32).toString('hex');
      fs.writeFileSync(secretFile, secret, { mode: 0o600 });
    }
  } catch {
    secret = crypto.randomBytes(32).toString('hex');
  }

  globalThis.__hyperlinkJwtSecret = new TextEncoder().encode(secret);
  return globalThis.__hyperlinkJwtSecret;
}

export async function createSession(userId, email) {
  const token = await new SignJWT({ userId, email })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set('session', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get('session')?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.set('session', '', {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}
