import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

// Database setup
const db = new Database('app.db');

// Initialize tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS communities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    invite_code TEXT UNIQUE NOT NULL,
    creator_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (creator_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS community_members (
    community_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT DEFAULT 'member',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (community_id, user_id),
    FOREIGN KEY (community_id) REFERENCES communities(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS progress (
    user_id INTEGER NOT NULL,
    album_id TEXT NOT NULL,
    puzzle_id TEXT NOT NULL,
    piece_id TEXT NOT NULL,
    count INTEGER DEFAULT 0,
    PRIMARY KEY (user_id, album_id, puzzle_id, piece_id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friend_requests (
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (sender_id, receiver_id),
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS friendships (
    user_id1 INTEGER NOT NULL,
    user_id2 INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id1, user_id2),
    FOREIGN KEY (user_id1) REFERENCES users(id),
    FOREIGN KEY (user_id2) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sender_id INTEGER NOT NULL,
    receiver_id INTEGER NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sender_id) REFERENCES users(id),
    FOREIGN KEY (receiver_id) REFERENCES users(id)
  );
`);

// Migration: Add role to community_members if it doesn't exist
try {
  db.exec('ALTER TABLE community_members ADD COLUMN role TEXT DEFAULT "member"');
} catch (e) {
  // Column already exists or table doesn't exist yet
}

app.use(express.json());
app.use(cookieParser());

// Auth Middleware
const authenticate = (req: any, res: any, next: any) => {
  const token = req.cookies.token;
  if (!token) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    req.user = decoded;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// API Routes
app.post('/api/auth/register', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: 'Missing fields' });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const stmt = db.prepare('INSERT INTO users (username, password) VALUES (?, ?)');
    const result = stmt.run(username, hashedPassword);
    
    const token = jwt.sign({ id: result.lastInsertRowid, username }, JWT_SECRET);
    res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'none' });
    res.json({ id: result.lastInsertRowid, username });
  } catch (err: any) {
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Username already exists' });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;

  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET);
  res.cookie('token', token, { httpOnly: true, secure: true, sameSite: 'none' });
  res.json({ id: user.id, username: user.username });
});

app.get('/api/auth/me', authenticate, (req: any, res) => {
  res.json(req.user);
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true });
});

// Community Routes
app.post('/api/communities', authenticate, (req: any, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'Community name required' });

  const inviteCode = Math.random().toString(36).substring(2, 8).toUpperCase();
  
  try {
    const stmt = db.prepare('INSERT INTO communities (name, invite_code, creator_id) VALUES (?, ?, ?)');
    const result = stmt.run(name, inviteCode, req.user.id);
    
    // Auto-join creator as admin
    db.prepare('INSERT INTO community_members (community_id, user_id, role) VALUES (?, ?, ?)').run(result.lastInsertRowid, req.user.id, 'admin');
    
    res.json({ id: result.lastInsertRowid, name, inviteCode });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create community' });
  }
});

app.post('/api/communities/join', authenticate, (req: any, res) => {
  const { inviteCode } = req.body;
  if (!inviteCode) return res.status(400).json({ error: 'Invite code required' });

  const community = db.prepare('SELECT * FROM communities WHERE invite_code = ?').get(inviteCode) as any;
  if (!community) return res.status(404).json({ error: 'Community not found' });

  try {
    db.prepare('INSERT INTO community_members (community_id, user_id) VALUES (?, ?)').run(community.id, req.user.id);
    res.json({ success: true, community });
  } catch (err: any) {
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Already a member' });
    } else {
      res.status(500).json({ error: 'Failed to join community' });
    }
  }
});

app.get('/api/communities', authenticate, (req: any, res) => {
  const communities = db.prepare(`
    SELECT c.* FROM communities c
    JOIN community_members cm ON c.id = cm.community_id
    WHERE cm.user_id = ?
  `).all(req.user.id);
  res.json(communities);
});

app.get('/api/communities/:id/members', authenticate, (req: any, res) => {
  // Check if user is a member
  const isMember = db.prepare('SELECT 1 FROM community_members WHERE community_id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!isMember) return res.status(403).json({ error: 'Forbidden' });

  const members = db.prepare(`
    SELECT u.id, u.username, cm.role FROM users u
    JOIN community_members cm ON u.id = cm.user_id
    WHERE cm.community_id = ?
  `).all(req.params.id);
  res.json(members);
});

app.post('/api/communities/:id/promote', authenticate, (req: any, res) => {
  const { userId, role } = req.body;
  const communityId = req.params.id;

  // Check if current user is community creator or an admin
  const community = db.prepare('SELECT creator_id FROM communities WHERE id = ?').get(communityId) as any;
  if (!community) return res.status(404).json({ error: 'Community not found' });

  const currentUserMember = db.prepare('SELECT role FROM community_members WHERE community_id = ? AND user_id = ?').get(communityId, req.user.id) as any;
  
  if (community.creator_id !== req.user.id && (!currentUserMember || currentUserMember.role !== 'admin')) {
    return res.status(403).json({ error: 'Only creator or admins can promote members' });
  }

  try {
    db.prepare('UPDATE community_members SET role = ? WHERE community_id = ? AND user_id = ?').run(role, communityId, userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to promote member' });
  }
});

app.post('/api/communities/:id/kick', authenticate, (req: any, res) => {
  const { userId } = req.body;
  const communityId = req.params.id;

  const community = db.prepare('SELECT creator_id FROM communities WHERE id = ?').get(communityId) as any;
  if (!community) return res.status(404).json({ error: 'Community not found' });

  const currentUserMember = db.prepare('SELECT role FROM community_members WHERE community_id = ? AND user_id = ?').get(communityId, req.user.id) as any;
  const targetUserMember = db.prepare('SELECT role FROM community_members WHERE community_id = ? AND user_id = ?').get(communityId, userId) as any;

  if (!targetUserMember) return res.status(404).json({ error: 'Member not found' });

  const isCreator = community.creator_id === req.user.id;
  const isAdmin = currentUserMember && currentUserMember.role === 'admin';

  if (!isCreator && !isAdmin) {
    return res.status(403).json({ error: 'Only creator or admins can kick members' });
  }

  const targetIsCreator = community.creator_id === userId;
  const targetIsAdmin = targetUserMember.role === 'admin';

  // Creator can kick anyone except themselves
  // Admins can only kick regular members (not creator, not other admins)
  if (targetIsCreator) {
    return res.status(403).json({ error: 'Cannot kick the creator' });
  }

  if (!isCreator && targetIsAdmin) {
    return res.status(403).json({ error: 'Admins cannot kick other admins' });
  }

  try {
    db.prepare('DELETE FROM community_members WHERE community_id = ? AND user_id = ?').run(communityId, userId);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to kick member' });
  }
});

app.post('/api/communities/:id/leave', authenticate, (req: any, res) => {
  try {
    db.prepare('DELETE FROM community_members WHERE community_id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to leave community' });
  }
});

app.post('/api/communities/:id/invite', authenticate, (req: any, res) => {
  const { username } = req.body;
  const targetUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as any;
  if (!targetUser) return res.status(404).json({ error: 'User not found' });

  try {
    db.prepare('INSERT INTO community_members (community_id, user_id) VALUES (?, ?)').run(req.params.id, targetUser.id);
    res.json({ success: true });
  } catch (err: any) {
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Already a member' });
    } else {
      res.status(500).json({ error: 'Failed to invite user' });
    }
  }
});

app.get('/api/communities/:id/duplicates', authenticate, (req: any, res) => {
  // Check membership
  const isMember = db.prepare('SELECT 1 FROM community_members WHERE community_id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!isMember) return res.status(403).json({ error: 'Forbidden' });

  const duplicates = db.prepare(`
    SELECT u.username, p.album_id, p.puzzle_id, p.piece_id, p.count
    FROM progress p
    JOIN users u ON p.user_id = u.id
    JOIN community_members cm ON u.id = cm.user_id
    WHERE cm.community_id = ? AND p.count > 1 AND u.id != ?
  `).all(req.params.id, req.user.id);
  
  res.json(duplicates);
});

app.get('/api/users/search', authenticate, (req: any, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  
  const users = db.prepare(`
    SELECT id, username FROM users 
    WHERE username LIKE ? AND id != ?
    LIMIT 10
  `).all(`%${q}%`, req.user.id);
  res.json(users);
});

app.post('/api/friends/request', authenticate, (req: any, res) => {
  const { receiverId } = req.body;
  if (req.user.id === receiverId) return res.status(400).json({ error: 'Cannot add yourself' });

  // Check if already friends
  const u1 = Math.min(req.user.id, receiverId);
  const u2 = Math.max(req.user.id, receiverId);
  const isFriend = db.prepare('SELECT 1 FROM friendships WHERE user_id1 = ? AND user_id2 = ?').get(u1, u2);
  if (isFriend) return res.status(400).json({ error: 'Already friends' });

  try {
    db.prepare('INSERT INTO friend_requests (sender_id, receiver_id) VALUES (?, ?)').run(req.user.id, receiverId);
    res.json({ success: true });
  } catch (err: any) {
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(400).json({ error: 'Request already sent' });
    } else {
      res.status(500).json({ error: 'Failed to send request' });
    }
  }
});

app.get('/api/friends/requests', authenticate, (req: any, res) => {
  const requests = db.prepare(`
    SELECT fr.*, u.username as sender_username 
    FROM friend_requests fr
    JOIN users u ON fr.sender_id = u.id
    WHERE fr.receiver_id = ?
  `).all(req.user.id);
  res.json(requests);
});

app.post('/api/friends/accept', authenticate, (req: any, res) => {
  const { senderId } = req.body;
  
  const request = db.prepare('SELECT 1 FROM friend_requests WHERE sender_id = ? AND receiver_id = ?').get(senderId, req.user.id);
  if (!request) return res.status(404).json({ error: 'Request not found' });

  const u1 = Math.min(req.user.id, senderId);
  const u2 = Math.max(req.user.id, senderId);

  const transaction = db.transaction(() => {
    db.prepare('DELETE FROM friend_requests WHERE sender_id = ? AND receiver_id = ?').run(senderId, req.user.id);
    db.prepare('INSERT OR IGNORE INTO friendships (user_id1, user_id2) VALUES (?, ?)').run(u1, u2);
  });

  try {
    transaction();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to accept request' });
  }
});

app.post('/api/friends/reject', authenticate, (req: any, res) => {
  const { senderId } = req.body;
  db.prepare('DELETE FROM friend_requests WHERE sender_id = ? AND receiver_id = ?').run(senderId, req.user.id);
  res.json({ success: true });
});

app.get('/api/friends', authenticate, (req: any, res) => {
  const friends = db.prepare(`
    SELECT u.id, u.username FROM users u
    JOIN friendships f ON (u.id = f.user_id1 OR u.id = f.user_id2)
    WHERE (f.user_id1 = ? OR f.user_id2 = ?) AND u.id != ?
  `).all(req.user.id, req.user.id, req.user.id);
  res.json(friends);
});

app.get('/api/friends/duplicates/:pieceId', authenticate, (req: any, res) => {
  const { pieceId } = req.params;
  
  const friendsWithDuplicate = db.prepare(`
    SELECT u.id, u.username, p.count
    FROM users u
    JOIN friendships f ON (u.id = f.user_id1 OR u.id = f.user_id2)
    JOIN progress p ON u.id = p.user_id
    WHERE (f.user_id1 = ? OR f.user_id2 = ?) 
    AND u.id != ?
    AND p.piece_id = ?
    AND p.count > 1
  `).all(req.user.id, req.user.id, req.user.id, pieceId);
  
  res.json(friendsWithDuplicate);
});

app.get('/api/friends/needs', authenticate, (req: any, res) => {
  const needs = db.prepare(`
    SELECT u.id, u.username, COUNT(ud.piece_id) as needs_count
    FROM users u
    JOIN friendships f ON (u.id = f.user_id1 OR u.id = f.user_id2)
    JOIN progress ud ON ud.user_id = ? AND ud.count > 1
    LEFT JOIN progress p ON u.id = p.user_id AND ud.piece_id = p.piece_id
    WHERE (f.user_id1 = ? OR f.user_id2 = ?) 
    AND u.id != ?
    AND (p.count IS NULL OR p.count = 0)
    GROUP BY u.id, u.username
    HAVING needs_count > 0
  `).all(req.user.id, req.user.id, req.user.id, req.user.id);
  
  res.json(needs);
});

app.get('/api/friends/haves', authenticate, (req: any, res) => {
  const haves = db.prepare(`
    SELECT u.id, u.username, COUNT(fd.piece_id) as haves_count
    FROM users u
    JOIN friendships f ON (u.id = f.user_id1 OR u.id = f.user_id2)
    JOIN progress fd ON fd.user_id = u.id AND fd.count > 1
    LEFT JOIN progress p ON p.user_id = ? AND p.piece_id = fd.piece_id
    WHERE (f.user_id1 = ? OR f.user_id2 = ?) 
    AND u.id != ?
    AND (p.count IS NULL OR p.count = 0)
    GROUP BY u.id, u.username
    HAVING haves_count > 0
  `).all(req.user.id, req.user.id, req.user.id, req.user.id);
  
  res.json(haves);
});

// Progress Routes
app.get('/api/progress', authenticate, (req: any, res) => {
  const progress = db.prepare('SELECT * FROM progress WHERE user_id = ?').all(req.user.id);
  res.json(progress);
});

app.post('/api/progress', authenticate, (req: any, res) => {
  const { album_id, puzzle_id, piece_id, count } = req.body;
  
  const stmt = db.prepare(`
    INSERT INTO progress (user_id, album_id, puzzle_id, piece_id, count)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, album_id, puzzle_id, piece_id) DO UPDATE SET count = excluded.count
  `);
  
  stmt.run(req.user.id, album_id, puzzle_id, piece_id, count);
  res.json({ success: true });
});

// Member Profile Visibility
app.get('/api/users/:username', authenticate, (req: any, res) => {
  const targetUser = db.prepare('SELECT id, username FROM users WHERE username = ?').get(req.params.username) as any;
  if (!targetUser) return res.status(404).json({ error: 'User not found' });

  // Check if they share a community OR are friends
  const sharedCommunity = db.prepare(`
    SELECT 1 FROM community_members cm1
    JOIN community_members cm2 ON cm1.community_id = cm2.community_id
    WHERE cm1.user_id = ? AND cm2.user_id = ?
  `).get(req.user.id, targetUser.id);

  const u1 = Math.min(req.user.id, targetUser.id);
  const u2 = Math.max(req.user.id, targetUser.id);
  const isFriend = db.prepare('SELECT 1 FROM friendships WHERE user_id1 = ? AND user_id2 = ?').get(u1, u2);

  if (!sharedCommunity && !isFriend && req.user.id !== targetUser.id) {
    return res.status(403).json({ error: 'You must be friends or share a community to view this profile' });
  }

  const progress = db.prepare('SELECT * FROM progress WHERE user_id = ?').all(targetUser.id);
  res.json({ user: targetUser, progress });
});

// Messaging Routes
app.get('/api/messages/conversations', authenticate, (req: any, res) => {
  const conversations = db.prepare(`
    SELECT DISTINCT 
      CASE WHEN sender_id = ? THEN receiver_id ELSE sender_id END as other_user_id,
      u.username as other_username,
      (SELECT content FROM messages 
       WHERE (sender_id = ? AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = ?)
       ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT created_at FROM messages 
       WHERE (sender_id = ? AND receiver_id = u.id) OR (sender_id = u.id AND receiver_id = ?)
       ORDER BY created_at DESC LIMIT 1) as last_message_at
    FROM messages m
    JOIN users u ON (u.id = CASE WHEN m.sender_id = ? THEN m.receiver_id ELSE m.sender_id END)
    WHERE m.sender_id = ? OR m.receiver_id = ?
    ORDER BY last_message_at DESC
  `).all(req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id, req.user.id);
  
  res.json(conversations);
});

app.get('/api/messages/recipients', authenticate, (req: any, res) => {
  // Friends
  const friends = db.prepare(`
    SELECT u.id, u.username FROM users u
    JOIN friendships f ON (u.id = f.user_id1 OR u.id = f.user_id2)
    WHERE (f.user_id1 = ? OR f.user_id2 = ?) AND u.id != ?
  `).all(req.user.id, req.user.id, req.user.id);

  // Community members
  const communityMembers = db.prepare(`
    SELECT DISTINCT u.id, u.username FROM users u
    JOIN community_members cm1 ON u.id = cm1.user_id
    JOIN community_members cm2 ON cm1.community_id = cm2.community_id
    WHERE cm2.user_id = ? AND u.id != ?
  `).all(req.user.id, req.user.id);

  // Merge and deduplicate
  const recipientsMap = new Map();
  [...friends, ...communityMembers].forEach(u => recipientsMap.set(u.id, u));
  res.json(Array.from(recipientsMap.values()));
});

app.get('/api/messages/:userId', authenticate, (req: any, res) => {
  const messages = db.prepare(`
    SELECT * FROM messages 
    WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
    ORDER BY created_at ASC
  `).all(req.user.id, req.params.userId, req.params.userId, req.user.id);
  
  res.json(messages);
});

app.post('/api/messages', authenticate, (req: any, res) => {
  const { receiverId, content } = req.body;
  if (!receiverId || !content) return res.status(400).json({ error: 'Missing fields' });

  // Check if they are allowed to message (friends or shared community)
  const isFriend = db.prepare(`
    SELECT 1 FROM friendships 
    WHERE (user_id1 = ? AND user_id2 = ?) OR (user_id1 = ? AND user_id2 = ?)
  `).get(req.user.id, receiverId, receiverId, req.user.id);

  const sharedCommunity = db.prepare(`
    SELECT 1 FROM community_members cm1
    JOIN community_members cm2 ON cm1.community_id = cm2.community_id
    WHERE cm1.user_id = ? AND cm2.user_id = ?
  `).get(req.user.id, receiverId);

  if (!isFriend && !sharedCommunity) {
    return res.status(403).json({ error: 'You can only message friends or community members' });
  }

  try {
    const stmt = db.prepare('INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)');
    const result = stmt.run(req.user.id, receiverId, content);
    res.json({ id: result.lastInsertRowid, sender_id: req.user.id, receiver_id: receiverId, content, created_at: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Failed to send message' });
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
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
