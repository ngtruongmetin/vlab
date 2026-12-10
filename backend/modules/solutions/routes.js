const crypto = require("crypto")
const express = require("express")
const sanitizeHtml = require("sanitize-html")
const { pool } = require("../../config/database")
const { requireLogin, requireRole } = require("../../middleware/auth")

const router = express.Router()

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
  if (!user) return true
  if (!topic.grade) return true
  if (!user || user.role !== "student") return false
  const { rows } = await pool.query("SELECT c.id, c.grade FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = $1", [user.id])
  if (!rows.some((item) => item.grade === topic.grade)) return false
  const { rows: scopes } = await pool.query("SELECT class_id FROM solution_topic_classes WHERE topic_id = $1", [topic.id])
  return !scopes.length || scopes.some((scope) => rows.some((item) => item.id === scope.class_id))
}

async function entryById(id) {
  const { rows } = await pool.query(
    `SELECT e.*, t.title AS topic_title, t.grade AS topic_grade, t.status AS topic_status,
       COALESCE(a.display_name, e.submitted_by_name) AS submitted_by_name, a.username AS submitted_by_username
     FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id
     LEFT JOIN accounts a ON a.id = e.submitted_by WHERE e.id = $1`, [id]
  )
  return rows[0]
}

async function latestRevision(entryId) {
  const { rows } = await pool.query("SELECT * FROM solution_entry_revisions WHERE entry_id = $1 ORDER BY revision_number DESC LIMIT 1", [entryId])
  return rows[0]
}

async function entryVisibleTo(user, entry) {
  if (!entry) return false
  if (user?.role === "teacher" || entry.submitted_by === user?.id) return true
  if (entry.status !== "approved") return false
  if (!entry.topic_id) return true
  return canAccessTopic(user, { id: entry.topic_id, grade: entry.topic_grade, status: entry.topic_status })
}

function dto(entry, includePrivate = false, revision = null) {
  const content = revision || entry
  const value = {
    id: entry.id, publicCode: entry.public_code, topicId: entry.topic_id, topicTitle: entry.topic_title || null,
    title: entry.topic_title || entry.title, problem: content.problem, evidence: content.evidence,
    solution: content.solution, actionSteps: content.action_steps, followUp: content.follow_up,
    status: content.status || entry.status,
    approvedAt: entry.approved_at, createdAt: entry.created_at, updatedAt: entry.updated_at,
  }
  return includePrivate ? { ...value, submittedBy: entry.submitted_by, submittedByName: entry.submitted_by_name, submittedByUsername: entry.submitted_by_username, teacherNote: content.teacher_note || "", revisionId: content.id, revisionNumber: content.revision_number } : value
}

router.get("/topics", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT * FROM solution_topics WHERE archived_at IS NULL ORDER BY created_at DESC")
    const visible = []
    for (const topic of rows) if (await canAccessTopic(req.session.user, topic)) visible.push({ id: topic.id, title: topic.title, grade: topic.grade })
    res.json({ topics: visible })
  } catch (error) { next(error) }
})

router.get("/entries", async (req, res, next) => {
  try {
    const params = []
    let where = "WHERE e.status = 'approved' AND e.archived_at IS NULL"
    if (req.query.topicId) { params.push(Number(req.query.topicId)); where += ` AND e.topic_id = $${params.length}` }
    const { rows } = await pool.query(`SELECT e.*, t.title AS topic_title, t.grade AS topic_grade, t.status AS topic_status, COALESCE(a.display_name, e.submitted_by_name) AS submitted_by_name, a.username AS submitted_by_username FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id LEFT JOIN accounts a ON a.id = e.submitted_by ${where} ORDER BY e.approved_at DESC LIMIT 100`, params)
    const visible = []
    for (const entry of rows) if (await entryVisibleTo(req.session.user, entry)) visible.push(dto(entry))
    res.json({ entries: visible })
  } catch (error) { next(error) }
})

router.get("/entries/:id", async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id)
    if (!(await entryVisibleTo(req.session.user, entry))) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    res.json({ entry: dto(entry, req.session.user?.role === "teacher" || entry.submitted_by === req.session.user?.id, await latestRevision(entry.id)) })
  } catch (error) { next(error) }
})

router.post("/entries", async (req, res, next) => {
  try {
    const payload = {
      topicId: req.body?.topicId ? Number(req.body.topicId) : null, title: clean(req.body?.title, 220), problem: clean(req.body?.problem), evidence: clean(req.body?.evidence), perspectives: clean(req.body?.perspectives), solution: clean(req.body?.solution), actionSteps: clean(req.body?.actionSteps), followUp: clean(req.body?.followUp, 1000), avoidNote: clean(req.body?.avoidNote, 1000), sourceNote: clean(req.body?.sourceNote, 1000),
    }
    const anonymousName = clean(req.body?.submittedByName, 160)
    if (!payload.topicId || !payload.problem || !payload.evidence || !payload.solution || !payload.actionSteps || (!req.session.user && !anonymousName)) return res.status(400).json({ error: "Tên người gửi, chủ đề và các nội dung bắt buộc không được để trống." })
    if (hasSensitiveData(Object.values(payload).filter((item) => typeof item === "string").join(" "))) return res.status(400).json({ error: "Không đưa số điện thoại, email hoặc đường dẫn nhận diện vào nội dung." })
    if (payload.topicId) { const { rows } = await pool.query("SELECT * FROM solution_topics WHERE id = $1", [payload.topicId]); if (!rows[0] || !(await canAccessTopic(req.session.user, rows[0]))) return res.status(403).json({ error: "Không thể gửi vào chủ đề này." }) }
    const isTeacher = req.session.user?.role === "teacher"
    const code = `HGP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`
    const { rows } = await pool.query(
      `INSERT INTO solution_entries (public_code, topic_id, submitted_by, submitted_by_name, title, problem, evidence, perspectives, solution, action_steps, follow_up, avoid_note, source_note, status, approved_at, approved_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING *`,
      [code, payload.topicId, req.session.user?.id || null, req.session.user ? null : anonymousName, payload.title, payload.problem, payload.evidence, payload.perspectives, payload.solution, payload.actionSteps, payload.followUp, payload.avoidNote, payload.sourceNote, isTeacher ? "approved" : "pending", isTeacher ? new Date() : null, isTeacher ? req.session.user.id : null]
    )
    await pool.query("INSERT INTO solution_entry_revisions (entry_id, revision_number, problem, evidence, solution, action_steps, follow_up, status, reviewed_by, reviewed_at) VALUES ($1,1,$2,$3,$4,$5,$6,$7,$8,$9)", [rows[0].id, payload.problem, payload.evidence, payload.solution, payload.actionSteps, payload.followUp, isTeacher ? "approved" : "pending", isTeacher ? req.session.user.id : null, isTeacher ? new Date() : null])
    res.status(201).json({ entry: dto({ ...rows[0], submitted_by_name: req.session.user?.displayName || anonymousName }, true) })
  } catch (error) { next(error) }
})

router.get("/my-entries", requireRole(["student"]), async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT e.*, t.title AS topic_title FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id WHERE e.submitted_by = $1 AND e.archived_at IS NULL ORDER BY e.updated_at DESC", [req.session.user.id])
    const entries = await Promise.all(rows.map(async (item) => dto(item, true, await latestRevision(item.id))))
    res.json({ entries })
  } catch (error) { next(error) }
})

router.put("/entries/:id", requireRole(["student"]), async (req, res, next) => {
  try {
    const entry = await entryById(req.params.id)
    if (!entry || entry.submitted_by !== req.session.user.id) return res.status(403).json({ error: "Không thể cập nhật nội dung này." })
    const fields = ["title", "problem", "evidence", "perspectives", "solution", "actionSteps", "followUp", "avoidNote", "sourceNote"]
    const values = fields.map((key) => clean(req.body?.[key], key === "title" ? 220 : 4000))
    if (!values[0] || !values[1] || !values[2] || !values[4] || !values[5]) return res.status(400).json({ error: "Hãy hoàn thành quá trình 1 đến 4 trước khi gửi chỉnh sửa." })
    const current = await latestRevision(entry.id)
    const { rows } = await pool.query("INSERT INTO solution_entry_revisions (entry_id, revision_number, problem, evidence, solution, action_steps, follow_up) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *", [entry.id, (current?.revision_number || 0) + 1, values[1], [values[2], values[3]].filter(Boolean).join("\n\n"), values[4], values[5], values[6]])
    res.json({ entry: dto(entry, true, rows[0]) })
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
  try {
    const { rows } = await pool.query("SELECT e.*, t.title AS topic_title, COALESCE(a.display_name, e.submitted_by_name) AS submitted_by_name, a.username AS submitted_by_username FROM solution_entries e LEFT JOIN solution_topics t ON t.id = e.topic_id LEFT JOIN accounts a ON a.id = e.submitted_by WHERE e.archived_at IS NULL ORDER BY CASE e.status WHEN 'pending' THEN 0 WHEN 'changes_requested' THEN 1 ELSE 2 END, e.updated_at DESC")
    const entries = await Promise.all(rows.map(async (item) => dto(item, true, await latestRevision(item.id))))
    res.json({ entries })
  } catch (error) { next(error) }
})

router.get("/teacher/topics", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT * FROM solution_topics WHERE archived_at IS NULL ORDER BY updated_at DESC"); res.json({ topics: rows }) } catch (error) { next(error) }
})

router.post("/teacher/topics", async (req, res, next) => {
  try {
    const title = clean(req.body?.title, 220)
    if (!title) return res.status(400).json({ error: "Tên chủ đề là bắt buộc." })
    const { rows } = await pool.query("INSERT INTO solution_topics (title, prompt, created_by) VALUES ($1,'',$2) RETURNING *", [title, req.session.user.id])
    res.status(201).json({ topic: rows[0] })
  } catch (error) { next(error) }
})

router.put("/teacher/topics/:id", async (req, res, next) => {
  try {
    const title = clean(req.body?.title, 220)
    if (!title) return res.status(400).json({ error: "Tên chủ đề là bắt buộc." })
    const { rows } = await pool.query("UPDATE solution_topics SET title=$1, updated_at=NOW() WHERE id=$2 AND archived_at IS NULL RETURNING *", [title, req.params.id])
    if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy chủ đề." })
    res.json({ topic: rows[0] })
  } catch (error) { next(error) }
})

router.put("/teacher/entries/:id/review", async (req, res, next) => {
  try {
    const status = req.body?.status, teacherNote = clean(req.body?.teacherNote, 1500)
    if (!["approved", "changes_requested", "rejected", "hidden"].includes(status)) return res.status(400).json({ error: "Trạng thái duyệt không hợp lệ." })
    const revision = await latestRevision(req.params.id)
    if (!revision) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    await pool.query("UPDATE solution_entry_revisions SET status = $1, teacher_note = $2, reviewed_by = $3, reviewed_at = NOW(), updated_at = NOW() WHERE id = $4", [status, teacherNote, req.session.user.id, revision.id])
    let rows
    if (status === "approved") {
      ({ rows } = await pool.query("UPDATE solution_entries SET problem=$1, evidence=$2, solution=$3, action_steps=$4, follow_up=$5, status='approved', teacher_note=$6, approved_at=NOW(), approved_by=$7, updated_at=NOW() WHERE id=$8 RETURNING *", [revision.problem, revision.evidence, revision.solution, revision.action_steps, revision.follow_up, teacherNote, req.session.user.id, req.params.id]))
    } else {
      ({ rows } = await pool.query("UPDATE solution_entries SET status = CASE WHEN status = 'approved' THEN 'approved' ELSE $1 END, teacher_note=$2, updated_at=NOW() WHERE id=$3 RETURNING *", [status, teacherNote, req.params.id]))
    }
    if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    res.json({ entry: dto(rows[0], true) })
  } catch (error) { next(error) }
})

router.put("/teacher/entries/:id", async (req, res, next) => {
  const client = await pool.connect()
  try {
    const entry = await entryById(req.params.id)
    if (!entry) return res.status(404).json({ error: "Không tìm thấy nội dung." })
    const title = clean(req.body?.title, 220)
    const problem = clean(req.body?.problem)
    const evidence = clean(req.body?.evidence)
    const perspectives = clean(req.body?.perspectives)
    const solution = clean(req.body?.solution)
    const actionSteps = clean(req.body?.actionSteps)
    const followUp = clean(req.body?.followUp, 1000)
    if (!title || !problem || !evidence || !solution || !actionSteps) return res.status(400).json({ error: "Hãy hoàn thành quá trình 1 đến 4." })
    const status = entry.status === "approved" ? "approved" : "pending"
    const current = await latestRevision(entry.id)
    await client.query("BEGIN")
    const { rows: revisions } = await client.query(
      `INSERT INTO solution_entry_revisions (entry_id, revision_number, problem, evidence, solution, action_steps, follow_up, status, reviewed_by, reviewed_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [entry.id, (current?.revision_number || 0) + 1, problem, [evidence, perspectives].filter(Boolean).join("\n\n"), solution, actionSteps, followUp, status, status === "approved" ? req.session.user.id : null, status === "approved" ? new Date() : null]
    )
    const { rows } = await client.query(
      `UPDATE solution_entries SET title=$1, problem=$2, evidence=$3, perspectives=$4, solution=$5, action_steps=$6,
        follow_up=$7, updated_at=NOW(), approved_at=CASE WHEN $8='approved' THEN NOW() ELSE approved_at END,
        approved_by=CASE WHEN $8='approved' THEN $9 ELSE approved_by END WHERE id=$10 RETURNING *`,
      [title, problem, evidence, perspectives, solution, actionSteps, followUp, status, req.session.user.id, entry.id]
    )
    await client.query("COMMIT")
    res.json({ entry: dto({ ...rows[0], topic_title: entry.topic_title, submitted_by_name: entry.submitted_by_name, submitted_by_username: entry.submitted_by_username }, true, revisions[0]) })
  } catch (error) {
    await client.query("ROLLBACK")
    next(error)
  } finally {
    client.release()
  }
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
