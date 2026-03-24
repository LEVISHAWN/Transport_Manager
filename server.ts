import express from 'express';
import cors from 'cors';
import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import path from 'path';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(cors());
  app.use(express.json());

  // SQLite Connection (Lazy Initialization)
  let dbInstance: Database | null = null;

  const getDb = async () => {
    if (!dbInstance) {
      try {
        dbInstance = await open({
          filename: './database.sqlite',
          driver: sqlite3.Database
        });
        
        // Initialize tables
        await dbInstance.exec(`
          CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            fullName TEXT NOT NULL,
            role TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `);
        console.log('SQLite connected and tables initialized.');
      } catch (error) {
        console.error('Failed to initialize SQLite tables:', error);
        dbInstance = null;
        throw error;
      }
    }
    return dbInstance;
  };

  // API Routes
  app.post('/api/users/sync', async (req, res) => {
    try {
      const { uid, email, fullName, role } = req.body;
      
      if (!uid || !email || !fullName || !role) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      const db = await getDb();
      
      // Insert or update user in SQLite
      await db.run(
        `INSERT INTO users (id, email, fullName, role) 
         VALUES (?, ?, ?, ?) 
         ON CONFLICT(id) DO UPDATE SET 
         fullName = excluded.fullName, role = excluded.role`,
        [uid, email, fullName, role]
      );

      res.json({ success: true, message: 'User synced to SQLite successfully' });
    } catch (error: any) {
      console.error('Error syncing user to SQLite:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
