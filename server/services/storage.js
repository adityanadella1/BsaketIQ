const fs = require("fs");
const { randomUUID } = require("crypto");
const config = require("../config");

function ensureDb() {
  if (!fs.existsSync(config.dbFile)) {
    fs.mkdirSync(require("path").dirname(config.dbFile), { recursive: true });
    fs.writeFileSync(config.dbFile, JSON.stringify({ users: [], sessions: [], carts: [] }, null, 2));
  }
}

function readDb() {
  ensureDb();
  const raw = fs.readFileSync(config.dbFile, "utf8");
  const sanitized = raw.replace(/^\uFEFF/, "");
  try {
    const data = JSON.parse(sanitized);
    return {
      users: Array.isArray(data.users) ? data.users : [],
      sessions: Array.isArray(data.sessions) ? data.sessions : [],
      carts: Array.isArray(data.carts) ? data.carts : []
    };
  } catch (_error) {
    const fallback = { users: [], sessions: [], carts: [] };
    writeDb(fallback);
    return fallback;
  }
}

function writeDb(data) {
  fs.writeFileSync(config.dbFile, JSON.stringify(data, null, 2));
}

function createUser({ name, email, passwordHash }) {
  const db = readDb();
  const exists = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    const err = new Error("Email already registered");
    err.status = 409;
    throw err;
  }

  const user = {
    id: randomUUID(),
    name,
    email,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  db.users.push(user);
  writeDb(db);
  return user;
}

function findUserByEmail(email) {
  const db = readDb();
  return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
}

function findUserById(id) {
  const db = readDb();
  return db.users.find((u) => u.id === id) || null;
}

function createSession({ userId, tokenHash, expiresAt }) {
  const db = readDb();
  const session = {
    id: randomUUID(),
    userId,
    tokenHash,
    expiresAt,
    createdAt: new Date().toISOString()
  };
  db.sessions.push(session);
  writeDb(db);
  return session;
}

function findSessionByHash(tokenHash) {
  const db = readDb();
  return db.sessions.find((s) => s.tokenHash === tokenHash) || null;
}

function removeSessionByHash(tokenHash) {
  const db = readDb();
  db.sessions = db.sessions.filter((s) => s.tokenHash !== tokenHash);
  writeDb(db);
}

function removeUserSessions(userId) {
  const db = readDb();
  db.sessions = db.sessions.filter((s) => s.userId !== userId);
  writeDb(db);
}

function saveCart({ userId, name, itemsText, splitEnabled, comparisonSnapshot }) {
  const db = readDb();
  const cart = {
    id: randomUUID(),
    userId,
    name,
    itemsText,
    splitEnabled: !!splitEnabled,
    comparisonSnapshot: comparisonSnapshot || null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  db.carts.push(cart);
  writeDb(db);
  return cart;
}

function listCarts(userId) {
  const db = readDb();
  return db.carts
    .filter((cart) => cart.userId === userId)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

function getCart(userId, cartId) {
  const db = readDb();
  return db.carts.find((cart) => cart.userId === userId && cart.id === cartId) || null;
}

function deleteCart(userId, cartId) {
  const db = readDb();
  const before = db.carts.length;
  db.carts = db.carts.filter((cart) => !(cart.userId === userId && cart.id === cartId));
  writeDb(db);
  return db.carts.length < before;
}

function cleanupExpiredSessions() {
  const now = Date.now();
  const db = readDb();
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
  writeDb(db);
}

module.exports = {
  createUser,
  findUserByEmail,
  findUserById,
  createSession,
  findSessionByHash,
  removeSessionByHash,
  removeUserSessions,
  saveCart,
  listCarts,
  getCart,
  deleteCart,
  cleanupExpiredSessions
};
