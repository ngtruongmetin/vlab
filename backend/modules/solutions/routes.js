const crypto = require("crypto")
const express = require("express")
const sanitizeHtml = require("sanitize-html")
const { pool } = require("../../config/database")
const { requireLogin, requireRole } = require("../../middleware/auth")

const router = express.Router()
const categories = new Set(["listen", "perspective", "idea", "featured", "journal"])

function clean(value, max = 4000) {
  return sanitizeHtml(typeof value === "string" ? value : "", { allowedTags: [], allowedAttributes: {} }).trim().slice(0, max)
     }

function hasSensitiveData(value) {
  return /(?:\b\d{9,11}\b|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b|https?:\/\/)/i.test(value)
}

async function canAccessTopic(user, topic) {
  if (user?.role === "teacher") return true
  if (topic.archived_at) return false
  if (topic.status !== "published") return false
  if (!topic.grade) return true
  if (!user || user.role !== "student") return false
  const { rows } = await pool.query("SELECT c.id, c.grade FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = $1", [user.id])
  if (!rows.some((item) => item.grade === topic.grade)) return false
  const { rows: scopes } = await pool.query("SELECT class_id FROM solution_topic_classes WHERE topic_id = $1", [topic.id])
  return !scopes.length || scopes.some((scope) => rows.some((item) => item.id === scope.class_id))
}

async function entryById(id) {
  const { rows } = await pool.query(
    `SELECT e.*, t.title AS topic_title, t.grade AS topic_grade, t.status AS topic_status
     FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id WHERE e.id = $1`, [id]
  )
  return rows[0]
}

async function entryVisibleTo(user, entry) {
  if (!entry) return false
  if (user?.role === "teacher" || entry.submitted_by === user?.id) return true
  if (entry.status !== "approved") return false
  if (!entry.topic_id) return true
  return canAccessTopic(user, { id: entry.topic_id, grade: entry.topic_grade, status: entry.topic_status })
}

function dto(entry, includePrivate = false) {
  const value = {
    id: entry.id, publicCode: entry.public_code, topicId: entry.topic_id, topicTitle: entry.topic_title || null,
    title: entry.title, problem: entry.problem, evidence: entry.evidence, perspectives: entry.perspectives,
    solution: entry.solution, actionSteps: entry.action_steps, followUp: entry.follow_up, avoidNote: entry.avoid_note,
    sourceNote: entry.source_note, categories: entry.categories || [], status: entry.status, featured: entry.featured,
    approvedAt: entry.approved_at, createdAt: entry.created_at, updatedAt: entry.updated_at,
  }
  return includePrivate ? { ...value, submittedBy: entry.submitted_by, teacherNote: entry.teacher_note } : value
}

router.get("/topics", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM solution_topics WHERE archived_at IS NULL ORDER BY created_at DESC")
    const visible = []
    for (const topic of rows) if (await canAccessTopic(req.session.user, topic)) visible.push({ id: topic.id, title: topic.title, prompt: topic.prompt, grade: topic.grade })
    res.json({ topics: visible })
  } catch (error) { next(error) }
})

router.get("/entries", async (req, res, next) => {
  try {
    const category = String(req.query.category || "")
    const featured = req.query.featured === "true"
    const params = []
    let where = "WHERE e.status = 'approved' AND e.archived_at IS NULL"
    if (categories.has(category)) { params.push(category); where += ` AND $${params.length} = ANY(e.categories)` }
    if (featured) where += " AND e.featured = TRUE"
    const { rows } = await pool.query(`SELECT e.*, t.title AS topic_title, t.grade AS topic_grade, t.status AS topic_status FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id ${where} ORDER BY e.approved_at DESC LIMIT 100`, params)
    const visible = []
    for (const entry of rows) if (await entryVisibleTo(req.session.user, entry)) visible.push(dto(entry))
    res.json({ entries: visible })
  } catch (error) { next(error) }
})

router.get("/entries/:id", async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id)
    if (!(await entryVisibleTo(req.session.user, entry))) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    res.json({ entry: dto(entry, req.session.user?.role === "teacher" || entry.submitted_by === req.session.user?.id) })
  } catch (error) { next(error) }
})

router.post("/entries", requireRole(["student"]), async (req, res, next) => {
  try {
    const payload = {
      topicId: req.body?.topicId ? Number(req.body.topicId) : null, title: clean(req.body?.title, 220), problem: clean(req.body?.problem), evidence: clean(req.body?.evidence), perspectives: clean(req.body?.perspectives), solution: clean(req.body?.solution), actionSteps: clean(req.body?.actionSteps), followUp: clean(req.body?.followUp, 1000), avoidNote: clean(req.body?.avoidNote, 1000), sourceNote: clean(req.body?.sourceNote, 1000), safetyChecked: req.body?.safetyChecked === true,
    }
    if (!payload.topicId || !payload.problem || !payload.solution || !payload.actionSteps || !payload.safetyChecked) return res.status(400).json({ error: "Hãy chọn chủ đề và hoàn thành các mục bắt buộc." })
    if (hasSensitiveData(Object.values(payload).filter((item) => typeof item === "string").join(" "))) return res.status(400).json({ error: "Không đưa số điện thoại, email hoặc đường dẫn nhận diện vào nội dung." })
    if (payload.topicId) { const { rows } = await pool.query("SELECT * FROM solution_topics WHERE id = $1", [payload.topicId]); if (!rows[0] || !(await canAccessTopic(req.session.user, rows[0]))) return res.status(403).json({ error: "Không thể gửi vào chủ đề này." }) }
    const code = `HGP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    const { rows } = await pool.query(
      `INSERT INTO solution_entries (public_code, topic_id, submitted_by, title, problem, evidence, perspectives, solution, action_steps, follow_up, avoid_note, source_note, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending') RETURNING *`,
      [code, payload.topicId, req.session.user.id, payload.title, payload.problem, payload.evidence, payload.perspectives, payload.solution, payload.actionSteps, payload.followUp, payload.avoidNote, payload.sourceNote]
    )
    res.status(201).json({ entry: dto(rows[0], true) })
  } catch (error) { next(error) }
})

router.get("/my-entries", requireRole(["student"]), async (req, res, next) => {
  try { const { rows } = await pool.query("SELECT e.*, t.title AS topic_title FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id WHERE e.submitted_by = $1 AND e.archived_at IS NULL ORDER BY e.updated_at DESC", [req.session.user.id]); res.json({ entries: rows.map((item) => dto(item, true)) }) } catch (error) { next(error) }
})

router.put("/entries/:id", requireRole(["student"]), async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id)
    if (!entry || entry.submitted_by !== req.session.user.id || !["draft", "changes_requested"].includes(entry.status)) return res.status(403).json({ error: "Chỉ có thể sửa bản nháp hoặc nội dung được yêu cầu chỉnh sửa." })
    const fields = ["title", "problem", "evidence", "perspectives", "solution", "actionSteps", "followUp", "avoidNote", "sourceNote"]
    const values = fields.map((key) => clean(req.body?.[key], key === "title" ? 220 : 4000))
    if (!values[0] || !values[1] || !values[4] || !values[5] || req.body?.safetyChecked !== true) return res.status(400).json({ error: "Hãy hoàn thành các mục bắt buộc và tự rà soát an toàn." })
    const { rows } = await pool.query("UPDATE solution_entries SET title=$1, problem=$2, evidence=$3, perspectives=$4, solution=$5, action_steps=$6, follow_up=$7, avoid_note=$8, source_note=$9, status='pending', teacher_note='', updated_at=NOW() WHERE id=$10 RETURNING *", [...values, entry.id])
    res.json({ entry: dto(rows[0], true) })
  } catch (error) { next(error) }
})

router.post("/entries/:id/reports", requireLogin, async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id), reason = clean(req.body?.reason, 500)
    if (!(await entryVisibleTo(req.session.user, entry)) || !reason) return res.status(400).json({ error: "Không thể gửi báo cáo này." })
    await pool.query("INSERT INTO solution_reports (entry_id, reported_by, reason) VALUES ($1,$2,$3) ON CONFLICT (entry_id, reported_by) DO UPDATE SET reason = EXCLUDED.reason, status = 'open', created_at = NOW()", [entry.id, req.session.user.id, reason])
    res.status(201).json({ ok: true })
  } catch (error) { next(error) }
})

router.get("/entries/:id/comments", async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id)
    if (!(await entryVisibleTo(req.session.user, entry))) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    const filter = req.session.user?.role === "teacher" ? "" : " AND c.status <> 'hidden'"
    const { rows } = await pool.query(`SELECT c.id, c.parent_id, c.body, c.status, c.account_id, c.created_at, c.updated_at, a.display_name FROM solution_comments c JOIN accounts a ON a.id = c.account_id WHERE c.entry_id = $1${filter} ORDER BY c.created_at`, [entry.id])
    res.json({ comments: rows })
  } catch (error) { next(error) }
})

router.post("/entries/:id/comments", requireLogin, async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id), body = clean(req.body?.body, 2000), parentId = req.body?.parentId ? Number(req.body.parentId) : null
    if (!(await entryVisibleTo(req.session.user, entry)) || entry.status !== "approved" || !body) return res.status(400).json({ error: "Không thể gửi trao đổi." })
    if (parentId) { const { rows } = await pool.query("SELECT parent_id FROM solution_comments WHERE id = $1 AND entry_id = $2 AND status = 'visible'", [parentId, entry.id]); if (!rows[0] || rows[0].parent_id) return res.status(400).json({ error: "Chỉ hỗ trợ một cấp trả lời." }) }
    const { rows } = await pool.query("INSERT INTO solution_comments (entry_id, account_id, parent_id, body) VALUES ($1,$2,$3,$4) RETURNING *", [entry.id, req.session.user.id, parentId, body])
    res.status(201).json({ comment: { ...rows[0], display_name: req.session.user.displayName } })
  } catch (error) { next(error) }
})

router.put("/comments/:id", requireLogin, async (req, res, next) => {
  try { const body = clean(req.body?.body, 2000); const { rows } = await pool.query("UPDATE solution_comments SET body = $1, updated_at = NOW() WHERE id = $2 AND account_id = $3 AND status = 'visible' RETURNING *", [body, req.params.id, req.session.user.id]); if (!rows[0]) return res.status(404).json({ error: "Không thể sửa trao đổi này." }); res.json({ comment: rows[0] }) } catch (error) { next(error) }
})

router.delete("/comments/:id", requireLogin, async (req, res, next) => {
  try { const { rowCount } = await pool.query("UPDATE solution_comments SET body = '', status = 'deleted', updated_at = NOW() WHERE id = $1 AND account_id = $2 AND status = 'visible'", [req.params.id, req.session.user.id]); if (!rowCount) return res.status(404).json({ error: "Không thể xóa trao đổi này." }); res.status(204).end() } catch (error) { next(error) }
})

router.use("/teacher", requireRole(["teacher"]))

router.put("/teacher/comments/:id/status", async (req, res, next) => {
  try { const status = req.body?.status; if (!["visible", "hidden"].includes(status)) return res.status(400).json({ error: "Trạng thái không hợp lệ." }); const { rowCount } = await pool.query("UPDATE solution_comments SET status = $1, updated_at = NOW() WHERE id = $2 AND status <> 'deleted'", [status, req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy trao đổi." }); res.status(204).end() } catch (error) { next(error) }
})

router.get("/teacher/entries", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT e.*, t.title AS topic_title FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id WHERE e.archived_at IS NULL ORDER BY CASE e.status WHEN 'pending' THEN 0 WHEN 'changes_requested' THEN 1 ELSE 2 END, e.updated_at DESC"); res.json({ entries: rows.map((item) => dto(item, true)) }) } catch (error) { next(error) }
})

router.get("/teacher/topics", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT * FROM solution_topics WHERE archived_at IS NULL ORDER BY updated_at DESC"); res.json({ topics: rows }) } catch (error) { next(error) }
})

router.post("/teacher/topics", async (req, res, next) => {
  try {
    const title = clean(req.body?.title, 220), prompt = clean(req.body?.prompt), grade = req.body?.grade ? Number(req.body.grade) : null, classIds = Array.isArray(req.body?.classIds) ? req.body.classIds.map(Number) : []
    if (!title || (grade && ![6, 7, 8, 9].includes(grade))) return res.status(400).json({ error: "Chủ đề và khối (nếu có) chưa hợp lệ." })
    const { rows } = await pool.query("INSERT INTO solution_topics (title, prompt, grade, created_by) VALUES ($1,$2,$3,$4) RETURNING *", [title, prompt, grade, req.session.user.id])
    for (const classId of classIds) await pool.query("INSERT INTO solution_topic_classes (topic_id, class_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [rows[0].id, classId])
    res.status(201).json({ topic: rows[0] })
  } catch (error) { next(error) }
})

router.put("/teacher/entries/:id/review", async (req, res, next) => {
  try {
    const status = req.body?.status, teacherNote = clean(req.body?.teacherNote, 1500), requestedCategories = Array.isArray(req.body?.categories) ? req.body.categories.filter((item) => categories.has(item)) : [], featured = Boolean(req.body?.featured)
    if (!["approved", "changes_requested", "rejected", "hidden"].includes(status)) return res.status(400).json({ error: "Trạng thái duyệt không hợp lệ." })
    if (status === "approved" && !requestedCategories.length) return res.status(400).json({ error: "Chọn ít nhất một chuyên mục trước khi duyệt." })
    const { rows } = await pool.query("UPDATE solution_entries SET status = $1, teacher_note = $2, categories = $3, featured = $4, approved_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE approved_at END, approved_by = $5, updated_at = NOW() WHERE id = $6 RETURNING *", [status, teacherNote, requestedCategories, featured && status === "approved", req.session.user.id, req.params.id])
    if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    res.json({ entry: dto(rows[0], true) })
  } catch (error) { next(error) }
})

router.put("/teacher/entries/:id/archive", async (req, res, next) => {
  try { const { rowCount } = await pool.query("DELETE FROM solution_entries WHERE id = $1", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy nội dung." }); res.status(204).end() } catch (error) { next(error) }
})
router.delete("/teacher/entries/:id", async (req, res, next) => {
  try { const { rowCount } = await pool.query("DELETE FROM solution_entries WHERE id = $1", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy nội dung." }); res.status(204).end() } catch (error) { next(error) }
})

router.put("/teacher/topics/:id/archive", async (req, res, next) => {
  try { const { rowCount } = await pool.query("DELETE FROM solution_topics WHERE id = $1", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy chủ đề." }); res.status(204).end() } catch (error) { next(error) }
})
router.delete("/teacher/topics/:id", async (req, res, next) => {
  try { const { rowCount } = await pool.query("DELETE FROM solution_topics WHERE id = $1", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy chủ đề." }); res.status(204).end() } catch (error) { next(error) }
})

router.get("/teacher/reports", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT r.*, e.public_code, e.title FROM solution_reports r JOIN solution_entries e ON e.id = r.entry_id WHERE r.status = 'open' ORDER BY r.created_at DESC"); res.json({ reports: rows }) } catch (error) { next(error) }
})

router.put("/teacher/reports/:id", async (req, res, next) => {
  try { const status = req.body?.status; if (!["resolved", "dismissed"].includes(status)) return res.status(400).json({ error: "Trạng thái không hợp lệ." }); await pool.query("UPDATE solution_reports SET status = $1, reviewed_by = $2, reviewed_at = NOW() WHERE id = $3", [status, req.session.user.id, req.params.id]); res.status(204).end() } catch (error) { next(error) }
})

module.exports = router
