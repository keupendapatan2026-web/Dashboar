import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';

type UserRole =
  | 'manajemen'
  | 'kabid_pendapatan'
  | 'operator_aplikasi'
  | 'operator_claim'
  | 'operator_pendapatan';

interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  passwordSalt: string;
  active: boolean;
  createdAt: string;
  updatedAt?: string;
}

interface StoredShareLink {
  token: string;
  label: string;
  createdById: string;
  createdByName: string;
  createdAt: string;
  expiresAt: string;
  active: boolean;
}

interface AuthStoreData {
  users: StoredUser[];
  shareLinks: StoredShareLink[];
}

interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
}

const VALID_ROLES: UserRole[] = [
  'manajemen',
  'kabid_pendapatan',
  'operator_aplikasi',
  'operator_claim',
  'operator_pendapatan',
];

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'auth_store.json');

const SESSION_SECRET =
  (process.env.AUTH_SESSION_SECRET || '').trim() ||
  crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_SECONDS = 12 * 60 * 60; // 12 hours
const SHARE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): AuthStoreData {
  ensureDataDir();
  if (!fs.existsSync(STORE_PATH)) {
    return { users: [], shareLinks: [] };
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AuthStoreData>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      shareLinks: Array.isArray(parsed.shareLinks) ? parsed.shareLinks : [],
    };
  } catch {
    return { users: [], shareLinks: [] };
  }
}

function writeStore(data: AuthStoreData): void {
  ensureDataDir();
  const tmpPath = path.resolve(DATA_DIR, `auth_store.${process.pid}.tmp`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): { hash: string; salt: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  try {
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHash, 'hex');
    if (derivedBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derivedBuf, expectedBuf);
  } catch {
    return false;
  }
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(user: StoredUser): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    iat: nowSec,
    exp: nowSec + TOKEN_TTL_SECONDS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!decoded || !decoded.sub || !decoded.exp || decoded.exp < nowSec) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidRole(role: unknown): role is UserRole {
  return typeof role === 'string' && VALID_ROLES.includes(role as UserRole);
}

function getEnvBootstrapConfig() {
  const passcode = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
  const email = (
    process.env.ADMIN_BOOTSTRAP_EMAIL || 'operator@rsudjusufsk.go.id'
  )
    .trim()
    .toLowerCase();
  return { passcode, email };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Sesi login diperlukan.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi login tidak valid atau telah kedaluwarsa.' });
    return;
  }

  const store = readStore();
  const user = store.users.find((u) => u.id === payload.sub);
  if (!user || !user.active) {
    res.status(401).json({ error: 'Akun user tidak ditemukan atau sedang dinonaktifkan.' });
    return;
  }

  req.authUser = user;
  next();
}

function requireRoles(allowed: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Autentikasi diperlukan.' });
      return;
    }
    if (!allowed.includes(req.authUser.role)) {
      res.status(403).json({
        error: 'Anda tidak memiliki hak akses untuk melakukan tindakan ini.',
      });
      return;
    }
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  // 1. Auth Status (public, returns booleans only)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const store = readStore();
    const { passcode } = getEnvBootstrapConfig();
    const hasEnvAdmin = passcode.length > 0;
    const hasUsers = store.users.length > 0;
    const needsSetup = !hasUsers && !hasEnvAdmin;
    res.json({ needsSetup, hasEnvAdmin, hasUsers });
  });

  // 2. First-Run Operator Aplikasi Setup (atomically locks once any user exists or env passcode is configured)
  app.post('/api/auth/bootstrap', (req: Request, res: Response) => {
    const store = readStore();
    const { passcode } = getEnvBootstrapConfig();
    if (passcode.length > 0 || store.users.length > 0) {
      res.status(403).json({
        error: 'Aktivasi awal sudah dikunci karena akun Operator Aplikasi telah tersedia.',
      });
      return;
    }

    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!name || !isValidEmail(email) || password.length < 6) {
      res.status(400).json({
        error: 'Nama, email yang valid, dan password minimal 6 karakter wajib diisi.',
      });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    const newAdmin: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      role: 'operator_aplikasi',
      passwordHash: hash,
      passwordSalt: salt,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    writeStore({ ...store, users: [newAdmin] });
    const token = signToken(newAdmin);
    res.status(201).json({ token, user: sanitizeUser(newAdmin) });
  });

  // 3. Login with registered email + password
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Masukkan email dan password yang valid.' });
      return;
    }

    const store = readStore();
    const { passcode: envPasscode, email: envEmail } = getEnvBootstrapConfig();

    // If ADMIN_BOOTSTRAP_PASSCODE is configured in env, it overrides / provisions that admin account
    if (envPasscode.length > 0 && email === envEmail) {
      if (!timingSafeTextEqual(password, envPasscode)) {
        res.status(401).json({ error: 'Email atau password tidak sesuai.' });
        return;
      }
      let adminUser = store.users.find((u) => u.email.toLowerCase() === envEmail);
      const now = new Date().toISOString();
      if (!adminUser) {
        const { hash, salt } = hashPassword(envPasscode);
        adminUser = {
          id: `usr_${crypto.randomUUID()}`,
          name: 'Operator Aplikasi',
          email: envEmail,
          role: 'operator_aplikasi',
          passwordHash: hash,
          passwordSalt: salt,
          active: true,
          createdAt: now,
          updatedAt: now,
        };
        store.users.push(adminUser);
        writeStore(store);
      } else if (!adminUser.active) {
        res.status(403).json({ error: 'Akun ini sedang dinonaktifkan oleh Operator Aplikasi.' });
        return;
      }
      const token = signToken(adminUser);
      res.json({ token, user: sanitizeUser(adminUser) });
      return;
    }

    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Email atau password tidak sesuai.' });
      return;
    }

    if (!user.active) {
      res.status(403).json({
        error: 'Akun Anda dinonaktifkan. Hubungi Operator Aplikasi atau Kabid Pendapatan.',
      });
      return;
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  });

  // 4. Current Authenticated User Info
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // 5. User Management (Kabid Pendapatan & Operator Aplikasi only)
  app.get(
    '/api/users',
    requireAuth,
    requireRoles(['operator_aplikasi', 'kabid_pendapatan']),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      res.json({ users: store.users.map(sanitizeUser) });
    }
  );

  app.post(
    '/api/users',
    requireAuth,
    requireRoles(['operator_aplikasi', 'kabid_pendapatan']),
    (req: AuthenticatedRequest, res: Response) => {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim().toLowerCase();
      const role = req.body?.role;
      const password = String(req.body?.password || '');

      if (!name) {
        res.status(400).json({ error: 'Nama lengkap user wajib diisi.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Format email tidak valid.' });
        return;
      }
      if (!isValidRole(role)) {
        res.status(400).json({ error: 'Role akses yang dipilih tidak valid.' });
        return;
      }
      if (password.length < 6) {
        res.status(400).json({ error: 'Password minimal harus 6 karakter.' });
        return;
      }

      const store = readStore();
      const exists = store.users.some((u) => u.email.toLowerCase() === email);
      if (exists) {
        res.status(409).json({ error: 'Email tersebut sudah terdaftar dalam sistem.' });
        return;
      }

      const { hash, salt } = hashPassword(password);
      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        role,
        passwordHash: hash,
        passwordSalt: salt,
        active: true,
        createdAt: now,
        updatedAt: now,
      };

      store.users.push(newUser);
      writeStore(store);
      res.status(201).json({ user: sanitizeUser(newUser) });
    }
  );

  app.patch(
    '/api/users/:id',
    requireAuth,
    requireRoles(['operator_aplikasi', 'kabid_pendapatan']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = String(req.params.id || '');
      const store = readStore();
      const idx = store.users.findIndex((u) => u.id === targetId);
      if (idx === -1) {
        res.status(404).json({ error: 'User tidak ditemukan.' });
        return;
      }

      const target = store.users[idx];
      const nextName =
        req.body?.name !== undefined ? String(req.body.name).trim() : target.name;
      const nextRole = req.body?.role !== undefined ? req.body.role : target.role;
      const nextActive =
        req.body?.active !== undefined ? Boolean(req.body.active) : target.active;
      const nextPassword =
        req.body?.password !== undefined ? String(req.body.password) : '';

      if (!nextName) {
        res.status(400).json({ error: 'Nama user tidak boleh kosong.' });
        return;
      }
      if (!isValidRole(nextRole)) {
        res.status(400).json({ error: 'Role akses tidak valid.' });
        return;
      }
      if (nextPassword && nextPassword.length < 6) {
        res.status(400).json({ error: 'Password baru minimal harus 6 karakter.' });
        return;
      }

      // Prevent locking out the last active full-access admin
      const isTargetFullAdmin =
        target.role === 'operator_aplikasi' || target.role === 'kabid_pendapatan';
      const willStillBeFullAdmin =
        nextActive && (nextRole === 'operator_aplikasi' || nextRole === 'kabid_pendapatan');
      if (isTargetFullAdmin && !willStillBeFullAdmin) {
        const otherActiveAdmins = store.users.filter(
          (u) =>
            u.id !== target.id &&
            u.active &&
            (u.role === 'operator_aplikasi' || u.role === 'kabid_pendapatan')
        );
        if (otherActiveAdmins.length === 0) {
          res.status(400).json({
            error:
              'Minimal harus ada satu akun aktif Operator Aplikasi atau Kabid Pendapatan.',
          });
          return;
        }
      }

      if (target.id === req.authUser!.id && !nextActive) {
        res.status(400).json({
          error: 'Anda tidak dapat menonaktifkan akun Anda sendiri yang sedang login.',
        });
        return;
      }

      let passwordHash = target.passwordHash;
      let passwordSalt = target.passwordSalt;
      if (nextPassword) {
        const hashed = hashPassword(nextPassword);
        passwordHash = hashed.hash;
        passwordSalt = hashed.salt;
      }

      const updated: StoredUser = {
        ...target,
        name: nextName,
        role: nextRole,
        active: nextActive,
        passwordHash,
        passwordSalt,
        updatedAt: new Date().toISOString(),
      };
      store.users[idx] = updated;
      writeStore(store);
      res.json({ user: sanitizeUser(updated) });
    }
  );

  app.delete(
    '/api/users/:id',
    requireAuth,
    requireRoles(['operator_aplikasi', 'kabid_pendapatan']),
    (req: AuthenticatedRequest, res: Response) => {
      const targetId = String(req.params.id || '');
      if (targetId === req.authUser!.id) {
        res.status(400).json({
          error: 'Tidak dapat menghapus akun Anda sendiri yang sedang digunakan.',
        });
        return;
      }

      const store = readStore();
      const target = store.users.find((u) => u.id === targetId);
      if (!target) {
        res.status(404).json({ error: 'User tidak ditemukan.' });
        return;
      }

      const isTargetFullAdmin =
        target.role === 'operator_aplikasi' || target.role === 'kabid_pendapatan';
      if (isTargetFullAdmin && target.active) {
        const otherActiveAdmins = store.users.filter(
          (u) =>
            u.id !== target.id &&
            u.active &&
            (u.role === 'operator_aplikasi' || u.role === 'kabid_pendapatan')
        );
        if (otherActiveAdmins.length === 0) {
          res.status(400).json({
            error:
              'Minimal harus ada satu akun aktif Operator Aplikasi atau Kabid Pendapatan.',
          });
          return;
        }
      }

      store.users = store.users.filter((u) => u.id !== targetId);
      writeStore(store);
      res.json({ status: 'deleted' });
    }
  );

  // 6. Dashboard Share Links (Manajemen, Kabid Pendapatan, Operator Aplikasi)
  app.get(
    '/api/share/list',
    requireAuth,
    requireRoles(['manajemen', 'kabid_pendapatan', 'operator_aplikasi']),
    (_req: AuthenticatedRequest, res: Response) => {
      const store = readStore();
      const nowMs = Date.now();
      const activeLinks = store.shareLinks
        .filter((l) => l.active && new Date(l.expiresAt).getTime() > nowMs)
        .map(({ token, label, createdByName, createdAt, expiresAt }) => ({
          token,
          label,
          createdByName,
          createdAt,
          expiresAt,
        }));
      res.json({ links: activeLinks });
    }
  );

  app.post(
    '/api/share/create',
    requireAuth,
    requireRoles(['manajemen', 'kabid_pendapatan', 'operator_aplikasi']),
    (req: AuthenticatedRequest, res: Response) => {
      const rawLabel = String(req.body?.label || '').trim();
      const label = rawLabel || 'Link Dashboard Monitoring Klaim';
      const now = new Date();
      const expires = new Date(now.getTime() + SHARE_TTL_MS);
      const token = crypto.randomBytes(18).toString('base64url');

      const newLink: StoredShareLink = {
        token,
        label: label.slice(0, 120),
        createdById: req.authUser!.id,
        createdByName: req.authUser!.name,
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
        active: true,
      };

      const store = readStore();
      store.shareLinks.unshift(newLink);
      // Keep recent 50 links
      store.shareLinks = store.shareLinks.slice(0, 50);
      writeStore(store);

      res.status(201).json({
        link: {
          token: newLink.token,
          label: newLink.label,
          createdByName: newLink.createdByName,
          createdAt: newLink.createdAt,
          expiresAt: newLink.expiresAt,
        },
      });
    }
  );

  app.delete(
    '/api/share/:token',
    requireAuth,
    requireRoles(['manajemen', 'kabid_pendapatan', 'operator_aplikasi']),
    (req: AuthenticatedRequest, res: Response) => {
      const token = String(req.params.token || '');
      const store = readStore();
      const idx = store.shareLinks.findIndex((l) => l.token === token);
      if (idx === -1) {
        res.status(404).json({ error: 'Link bagikan tidak ditemukan.' });
        return;
      }
      store.shareLinks[idx].active = false;
      writeStore(store);
      res.json({ status: 'revoked' });
    }
  );

  // Public verification endpoint for shared dashboard links
  app.get('/api/share/verify', (req: Request, res: Response) => {
    const token = String(req.query.token || '').trim();
    if (!token) {
      res.status(400).json({ valid: false, error: 'Token tidak tersedia.' });
      return;
    }
    const store = readStore();
    const link = store.shareLinks.find((l) => l.token === token && l.active);
    if (!link) {
      res.status(404).json({ valid: false, error: 'Link dashboard tidak valid atau telah dicabut.' });
      return;
    }
    if (new Date(link.expiresAt).getTime() <= Date.now()) {
      res.status(410).json({ valid: false, error: 'Masa berlaku link dashboard telah berakhir.' });
      return;
    }
    res.json({
      valid: true,
      label: link.label,
      createdByName: link.createdByName,
      createdAt: link.createdAt,
      expiresAt: link.expiresAt,
    });
  });

  // Ensure unmatched or errored /api/* routes always return JSON instead of SPA HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const message =
        err instanceof Error && err.message ? err.message : 'Terjadi kesalahan pada server.';
      res.status(500).json({ error: message });
      return;
    }
    next(err);
  });

  const port = Number(process.env.PORT) || 3000;
  const httpServer = http.createServer(app);

  // Mount Vite middleware in dev or serve built dist/ in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(hmrDisabled
          ? { hmr: false, ws: false }
          : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });

    if (hmrDisabled) {
      // Vite injects /@vite/client even when HMR/WS are disabled in middlewareMode,
      // which otherwise attempts ws://...:24678 and throws an unhandled WebSocket rejection.
      app.get('/@vite/client', async (req: Request, res: Response, next: NextFunction) => {
        try {
          const result = await vite.transformRequest(req.originalUrl);
          if (!result) {
            next();
            return;
          }
          const patchedCode = result.code.replace(
            /transport\.connect\(createHMRHandler\(handleMessage\)\);?/,
            '/* HMR disabled: WebSocket connection skipped */'
          );
          res.status(200);
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          res.send(patchedCode);
        } catch (err) {
          next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
