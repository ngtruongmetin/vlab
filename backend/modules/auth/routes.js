const express = require("express")
const bcrypt = require("bcrypt")
const { pool } = require("../../config/database")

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
      `SELECT id, username, password_hash, display_name, role
       FROM accounts WHERE username = $1 AND is_active = TRUE`,
      [username.trim()]
    )
    const account = rows[0]
    if (!account || !(await bcrypt.compare(password, account.password_hash))) {
      return res.status(401).json({ error: "Tên đăng nhập hoặc mật khẩu không đúng." })
    }
    req.session.user = publicUser(account)
    return res.json({ user: req.session.user })
  } catch (error) {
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

module.exports = router
