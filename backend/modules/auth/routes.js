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
    const { displayName, username, password, className } = req.body || {}
    const normalizedClass = typeof className === "string" ? className.trim().toUpperCase() : ""
    if (![displayName, username, password, normalizedClass].every((value) => typeof value === "string" && value.trim())) {
      return res.status(400).json({ error: "Họ tên, tên đăng nhập và mật khẩu là bắt buộc." })
    }
    if (!/^[a-zA-Z0-9._-]{3,64}$/.test(username.trim()) || password.length < 8 || !/^[6-9][A-Z][A-Z0-9-]{0,18}$/.test(normalizedClass)) {
      return res.status(400).json({ error: "Tên đăng nhập hoặc mật khẩu chưa hợp lệ." })
    }
    const { rows } = await pool.query(
      `SELECT value FROM system_settings WHERE key = 'student_registration_requires_approval'`
    )
    const needsApproval = rows[0]?.value !== false
    const passwordHash = await bcrypt.hash(password, 12)
    const client = await pool.connect()
    let account
    try {
      await client.query("BEGIN")
      const { rows: classRows } = await client.query("INSERT INTO classes (name, grade) VALUES ($1,$2) ON CONFLICT (name) DO UPDATE SET grade = EXCLUDED.grade RETURNING id", [normalizedClass, Number(normalizedClass[0])])
      const { rows: accounts } = await client.query("INSERT INTO accounts (username, password_hash, display_name, role, status, requested_class) VALUES ($1,$2,$3,'student',$4,$5) RETURNING id, username, display_name, role", [username.trim(), passwordHash, displayName.trim(), needsApproval ? "pending" : "approved", normalizedClass])
      account = accounts[0]
      await client.query("INSERT INTO enrollments (student_id, class_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [account.id, classRows[0].id])
      await client.query("COMMIT")
    } catch (error) { await client.query("ROLLBACK"); throw error } finally { client.release() }
    if (!needsApproval) req.session.user = publicUser(account)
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

router.post("/change-password", requireLogin, async (req, res, next) => {
  try {
    const currentPassword = req.body?.currentPassword
    const newPassword = req.body?.newPassword
    if (typeof currentPassword !== "string" || typeof newPassword !== "string") {
      return res.status(400).json({ error: "Cần nhập mật khẩu hiện tại và mật khẩu mới." })
    }
    const newPasswordBytes = Buffer.byteLength(newPassword, "utf8")
    if (newPassword.length < 8 || newPasswordBytes > 72) {
      return res.status(400).json({ error: "Mật khẩu mới cần ít nhất 8 ký tự và không vượt quá 72 byte UTF-8." })
    }

    const { rows } = await pool.query(
      "SELECT password_hash FROM accounts WHERE id = $1 AND is_active = TRUE",
      [req.session.user.id]
    )
    if (!rows[0] || !(await bcrypt.compare(currentPassword, rows[0].password_hash))) {
      return res.status(401).json({ error: "Mật khẩu hiện tại không chính xác." })
    }

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await pool.query(
      "UPDATE accounts SET password_hash = $1, updated_at = NOW() WHERE id = $2",
      [passwordHash, req.session.user.id]
    )
    return res.json({ message: "Đã đổi mật khẩu." })
  } catch (error) {
    return next(error)
  }
})

router.get("/profile", requireLogin, requireRole(["teacher"]), async (req, res, next) => {
  try { const { rows } = await pool.query("SELECT id, username, display_name, role FROM accounts WHERE id = $1", [req.session.user.id]); if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy tài khoản." }); res.json({ profile: publicUser(rows[0]) }) } catch (error) { next(error) }
})

router.put("/profile", requireLogin, requireRole(["teacher"]), async (req, res, next) => {
  try { const displayName = String(req.body?.displayName || "").trim(); if (displayName.length < 2 || displayName.length > 160) return res.status(400).json({ error: "Tên hiển thị phải từ 2 đến 160 ký tự." }); const { rows } = await pool.query("UPDATE accounts SET display_name = $1 WHERE id = $2 RETURNING id, username, display_name, role", [displayName, req.session.user.id]); req.session.user = publicUser(rows[0]); res.json({ profile: req.session.user }) } catch (error) { next(error) }
})

module.exports = router
