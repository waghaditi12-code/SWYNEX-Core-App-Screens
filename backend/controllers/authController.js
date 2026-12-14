const crypto = require("crypto");
const mongoose = require("mongoose");
const User = require("../models/User");

const memoryUsers = new Map();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHex] = String(storedHash || "").split(":");
  if (!salt || !originalHex) return false;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHex, "hex");
  if (derivedBuf.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, originalBuf);
}

function makeToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const secret = process.env.JWT_SECRET || "studysphere-dev-secret";
  const sig = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

function isDbReady() {
  return mongoose.connection.readyState === 1;
}

function formatUser(u) {
  return {
    id: String(u._id || u.id),
    name: u.name,
    email: u.email,
    semester: u.semester || "Sem 5",
    dailyGoalMinutes: u.dailyGoalMinutes || 180,
  };
}

exports.register = async (req, res, next) => {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    const semester = String(req.body?.semester || "Sem 5").trim();
    const dailyGoalMinutes = Number(req.body?.dailyGoalMinutes) || 180;

    if (!name || !email || password.length < 4) {
      return res.status(400).json({
        success: false,
        message: "Name, valid email, and password (min 4 chars) are required.",
      });
    }

    const passwordHash = hashPassword(password);

    if (isDbReady()) {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "Account with this email already exists. Please login.",
        });
      }
      const created = await User.create({
        name,
        email,
        passwordHash,
        semester,
        dailyGoalMinutes,
      });
      const userObj = formatUser(created);
      return res.status(201).json({
        success: true,
        user: userObj,
        token: makeToken({ id: userObj.id, email: userObj.email }),
      });
    }

    if (memoryUsers.has(email)) {
      return res.status(409).json({
        success: false,
        message: "Account already exists in local session.",
      });
    }

    const localUser = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash,
      semester,
      dailyGoalMinutes,
    };
    memoryUsers.set(email, localUser);
    const userObj = formatUser(localUser);

    return res.status(201).json({
      success: true,
      mode: "memory-fallback",
      user: userObj,
      token: makeToken({ id: userObj.id, email: userObj.email }),
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    if (isDbReady()) {
      const found = await User.findOne({ email });
      if (!found || !verifyPassword(password, found.passwordHash)) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }
      found.lastLoginAt = new Date();
      await found.save();
      const userObj = formatUser(found);
      return res.json({
        success: true,
        user: userObj,
        token: makeToken({ id: userObj.id, email: userObj.email }),
      });
    }

    const found = memoryUsers.get(email);
    if (!found || !verifyPassword(password, found.passwordHash)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }
    const userObj = formatUser(found);
    return res.json({
      success: true,
      mode: "memory-fallback",
      user: userObj,
      token: makeToken({ id: userObj.id, email: userObj.email }),
    });
  } catch (err) {
    next(err);
  }
};