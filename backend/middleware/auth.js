function requireLogin(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "Bạn cần đăng nhập." })
  return next()
}

function requireRole(roles) {
  return (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: "Bạn cần đăng nhập." })
    if (!roles.includes(req.session.user.role)) {
      return res.status(403).json({ error: "Bạn không có quyền thực hiện thao tác này." })
    }
    return next()
  }
}

module.exports = { requireLogin, requireRole }
