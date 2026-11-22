const express = require("express")
const bcrypt = require("bcrypt")
const { pool } = require("../../config/database")
const { requireLogin, requireRole } = require("../../middleware/auth")

const router = express.Router()

function publicUser(account) {
  return {
    id: account.id,
    username: account.username,
    displayName: account.display_name,
    role: account.role,
  }
}

router.post("/login", async (req, res, next) => {
  try {
    const { username, password } = req.body || {}
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Tên đăng nhập và mật khẩu là bắt buộc." })
    }
    const { rows } = await pool.query(
      `SELECT id, username, password_hash, display_name, role, status
       FROM accounts WHERE username = $1 AND is_active = TRUE`,
      [username.trim()]
    )
    const account = rows[0]
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return res.status(401).json({ error: "Tên đăng nhập hoặc mật khẩu không đúng." })
    }
    if (account.status !== "approved") {
      return res.status(403).json({ error: "Tài khoản đang chờ giáo viên phê duyệt." })
    }
    req.session.user = publicUser(account)
    return res.json({ user: req.session.user })
  } catch (error) {
    return next(error)
  }
})

router.post("/register", async (req, res, next) => {
  try {
    const { displayName, username, password } = req.body || {}
    if (![displayName, username, password].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ error: "Họ tên, tên đăng nhập và mật khẩu là bắt buộc." })
    }
    if (!/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim()) || password.length < 8) {
      return res.status(400).json({ error: "Tên đăng nhập hoặc mật khẩu chưa hợp lệ." })
    }
    const { rows } = await pool.query(
      `SELECT value FROM system_settings WHERE key = 'student_registration_requires_approval'`
    )
    const needsApproval = rows[0]?.value !== false
    const passwordHash = await bcrypt.hash(password, 12)
    await pool.query(
      `INSERT INTO accounts (username, password_hash, display_name, role, status)
       VALUES ($1, $2, $3, 'student', $4)`,
      [username.trim(), passwordHash, displayName.trim(), needsApproval ? "pending" : "approved"]
    )
    return res.status(201).json({ pending: needsApproval })
  } catch (error) {
    if (error.code === "23505") return res.status(409).json({ error: "Tên đăng nhập đã được sử dụng." })
    return next(error)
  }
})

router.post("/logout", (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error)
    res.clearCookie("vlab.sid")
    return res.status(204).end()
  })
})

router.get("/me", (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: "Chưa đăng nhập." })
  return res.json({ user: req.session.user })
})

router.get("/profile", requireLogin, requireRole(["teacher"]), async (req, res, next) => {
  try { const { rows } = await pool.query("SELECT id, username, display_name, role FROM accounts WHERE id = $1", [req.session.user.id]); if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy tài khoản." }); res.json({ profile: publicUser(rows[0]) }) } catch (error) { next(error) }
})

router.put("/profile", requireLogin, requireRole(["teacher"]), async (req, res, next) => {
  try { const displayName = String(req.body?.displayName || "").trim(); if (displayName.length < 2 || displayName.length > 160) return res.status(400).json({ error: "Tên hiển thị phải từ 2 đến 160 ký tự." }); const { rows } = await pool.query("UPDATE accounts SET display_name = $1 WHERE id = $2 RETURNING id, username, display_name, role", [displayName, req.session.user.id]); req.session.user = publicUser(rows[0]); res.json({ profile: req.session.user }) } catch (error) { next(error) }
})

module.exports = router
