const path = require("path");
const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { createHash } = require("crypto");
const config = require("./config");
const { requireAuth } = require("./middleware/auth");
const storage = require("./services/storage");
const { compareCart } = require("./services/pricingEngine");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

function tokenHash(token) {
  return createHash("sha256").update(token).digest("hex");
}

function issueTokens(user) {
  const claims = { sub: user.id, email: user.email, name: user.name };

  const accessToken = jwt.sign(claims, config.accessSecret, { expiresIn: config.accessTtl });
  const refreshToken = jwt.sign(claims, config.refreshSecret, { expiresIn: config.refreshTtl });

  const decoded = jwt.decode(refreshToken);
  const expiresAt = new Date(decoded.exp * 1000).toISOString();

  storage.createSession({
    userId: user.id,
    tokenHash: tokenHash(refreshToken),
    expiresAt
  });

  return { accessToken, refreshToken, expiresAt };
}

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

app.get("/api/health", (_req, res) => {
  storage.cleanupExpiredSessions();
  res.json({ ok: true, time: new Date().toISOString() });
});

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }

    if (String(password).length < 8) {
      return res.status(400).json({ error: "password must be at least 8 characters" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = storage.createUser({ name: String(name).trim(), email: String(email).trim(), passwordHash });
    const tokens = issueTokens(user);

    return res.status(201).json({ user: safeUser(user), ...tokens });
  } catch (error) {
    return res.status(error.status || 500).json({ error: error.message || "Could not register user" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const user = storage.findUserByEmail(String(email).trim());
    if (!user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const tokens = issueTokens(user);
    return res.json({ user: safeUser(user), ...tokens });
  } catch (error) {
    return res.status(500).json({ error: "Could not login" });
  }
});

app.post("/api/auth/refresh", (req, res) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) {
      return res.status(400).json({ error: "refreshToken is required" });
    }

    const payload = jwt.verify(refreshToken, config.refreshSecret);
    const existing = storage.findSessionByHash(tokenHash(refreshToken));
    if (!existing) {
      return res.status(401).json({ error: "Session not found" });
    }

    if (new Date(existing.expiresAt).getTime() <= Date.now()) {
      storage.removeSessionByHash(tokenHash(refreshToken));
      return res.status(401).json({ error: "Session expired" });
    }

    storage.removeSessionByHash(tokenHash(refreshToken));
    const user = storage.findUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: "User no longer exists" });
    }

    const tokens = issueTokens(user);
    return res.json({ user: safeUser(user), ...tokens });
  } catch (_error) {
    return res.status(401).json({ error: "Invalid refresh token" });
  }
});

app.post("/api/auth/logout", (req, res) => {
  const { refreshToken } = req.body || {};
  if (refreshToken) {
    storage.removeSessionByHash(tokenHash(refreshToken));
  }
  return res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  const user = storage.findUserById(req.auth.sub);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  return res.json({ user: safeUser(user) });
});

app.post("/api/compare", async (req, res) => {
  try {
    const { itemsText, splitEnabled = true, location = null } = req.body || {};
    if (!itemsText || !String(itemsText).trim()) {
      return res.status(400).json({ error: "itemsText is required" });
    }

    const result = await compareCart({ itemsText, splitEnabled, location });
    return res.json(result);
  } catch (error) {
    return res.status(500).json({ error: "Failed to compare cart", detail: error.message });
  }
});

app.get("/api/carts", requireAuth, (req, res) => {
  const carts = storage.listCarts(req.auth.sub);
  res.json({ carts });
});

app.post("/api/carts", requireAuth, (req, res) => {
  try {
    const { name, itemsText, splitEnabled, comparisonSnapshot } = req.body || {};
    if (!itemsText || !String(itemsText).trim()) {
      return res.status(400).json({ error: "itemsText is required" });
    }

    const cart = storage.saveCart({
      userId: req.auth.sub,
      name: String(name || "Untitled Cart").trim(),
      itemsText: String(itemsText),
      splitEnabled: !!splitEnabled,
      comparisonSnapshot: comparisonSnapshot || null
    });

    return res.status(201).json({ cart });
  } catch (error) {
    return res.status(500).json({ error: "Could not save cart" });
  }
});

app.get("/api/carts/:id", requireAuth, (req, res) => {
  const cart = storage.getCart(req.auth.sub, req.params.id);
  if (!cart) {
    return res.status(404).json({ error: "Cart not found" });
  }
  return res.json({ cart });
});

app.delete("/api/carts/:id", requireAuth, (req, res) => {
  const ok = storage.deleteCart(req.auth.sub, req.params.id);
  if (!ok) {
    return res.status(404).json({ error: "Cart not found" });
  }
  return res.json({ ok: true });
});

app.use(express.static(path.resolve(process.cwd())));

app.get("*", (_req, res) => {
  res.sendFile(path.resolve(process.cwd(), "index.html"));
});

function startServer(initialPort) {
  const server = app.listen(initialPort, () => {
    const addr = server.address();
    const activePort = typeof addr === "object" && addr ? addr.port : initialPort;
    console.log(`BasketIQ server running on http://localhost:${activePort}`);
  });

  server.on("error", (error) => {
    if (error && error.code === "EADDRINUSE") {
      const nextPort = Number(initialPort) + 1;
      console.warn(`Port ${initialPort} is busy, retrying on ${nextPort}...`);
      startServer(nextPort);
      return;
    }
    throw error;
  });
}

startServer(config.port);
