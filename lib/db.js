import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_PATH
  ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.DATABASE_PATH)
  : path.join(/*turbopackIgnore: true*/ process.cwd(), 'hyperlink.db');

function createDatabase() {
  const instance = new Database(dbPath);

  // Performans, eşzamanlılık ve yabancı anahtar desteği
  instance.pragma('journal_mode = WAL');
  instance.pragma('foreign_keys = ON');
  instance.pragma('busy_timeout = 5000');

  instance.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS links (
      id TEXT PRIMARY KEY,
      original_url TEXT NOT NULL,
      short_code TEXT UNIQUE NOT NULL,
      user_id TEXT,
      clicks INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS analytics (
      id TEXT PRIMARY KEY,
      link_id TEXT NOT NULL,
      os TEXT,
      os_version TEXT,
      browser TEXT,
      browser_version TEXT,
      device_type TEXT,
      ip TEXT,
      country TEXT,
      city TEXT,
      isp TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (link_id) REFERENCES links(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_links_short_code ON links(short_code);
    CREATE INDEX IF NOT EXISTS idx_links_user_id ON links(user_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_link_id ON analytics(link_id);
    CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics(created_at);
  `);

  return instance;
}

const db = globalThis.__hyperlinkDb ?? createDatabase();
if (process.env.NODE_ENV !== 'production') {
  globalThis.__hyperlinkDb = db;
}

export default db;
