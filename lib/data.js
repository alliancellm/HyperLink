import db from './db.js';
import crypto from 'crypto';

export function createUser(email, passwordHash) {
  const id = crypto.randomUUID();
  const normalizedEmail = email.trim().toLowerCase();
  const stmt = db.prepare('INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)');
  stmt.run(id, normalizedEmail, passwordHash);
  return { id, email: normalizedEmail };
}

export function getUserByEmail(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
  return stmt.get(normalizedEmail);
}

export function getUserById(id) {
  const stmt = db.prepare('SELECT id, email, created_at FROM users WHERE id = ?');
  return stmt.get(id);
}

export function createLink(originalUrl, shortCode, userId = null) {
  const id = crypto.randomUUID();
  const stmt = db.prepare(
    'INSERT INTO links (id, original_url, short_code, user_id) VALUES (?, ?, ?, ?)'
  );
  stmt.run(id, originalUrl, shortCode, userId);
  return db.prepare('SELECT * FROM links WHERE id = ?').get(id);
}

export function getLinkByShortCode(shortCode) {
  const stmt = db.prepare('SELECT * FROM links WHERE short_code = ?');
  return stmt.get(shortCode);
}

export function getLinkById(id) {
  const stmt = db.prepare('SELECT * FROM links WHERE id = ?');
  return stmt.get(id);
}

export function deleteLink(id) {
  const deleteAnalytics = db.prepare('DELETE FROM analytics WHERE link_id = ?');
  const deleteLinkStmt = db.prepare('DELETE FROM links WHERE id = ?');

  const transaction = db.transaction(() => {
    deleteAnalytics.run(id);
    deleteLinkStmt.run(id);
  });

  transaction();
}

export function recordClickAndAnalytics(linkId, analyticsData) {
  const incrementClick = db.prepare('UPDATE links SET clicks = clicks + 1 WHERE id = ?');
  const insertAnalytics = db.prepare(`
    INSERT INTO analytics (id, link_id, os, os_version, browser, browser_version, device_type, ip, country, city, isp)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const analyticsId = crypto.randomUUID();

  const transaction = db.transaction(() => {
    incrementClick.run(linkId);
    insertAnalytics.run(
      analyticsId,
      linkId,
      analyticsData.os || null,
      analyticsData.os_version || null,
      analyticsData.browser || null,
      analyticsData.browser_version || null,
      analyticsData.device_type || null,
      analyticsData.ip || null,
      analyticsData.country || null,
      analyticsData.city || null,
      analyticsData.isp || null
    );
  });

  transaction();
}

export function getUserLinks(userId) {
  const stmt = db.prepare('SELECT * FROM links WHERE user_id = ? ORDER BY created_at DESC');
  return stmt.all(userId);
}

export function getUserAnalytics(userId) {
  const stmt = db.prepare(`
    SELECT a.*
    FROM analytics a
    INNER JOIN links l ON a.link_id = l.id
    WHERE l.user_id = ?
    ORDER BY a.created_at DESC
  `);
  return stmt.all(userId);
}

export function getLinkAnalytics(linkId) {
  const stmt = db.prepare('SELECT * FROM analytics WHERE link_id = ? ORDER BY created_at DESC');
  return stmt.all(linkId);
}
