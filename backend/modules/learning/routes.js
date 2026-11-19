const crypto = require("crypto")
const fs = require("fs")
const path = require("path")
const express = require("express")
const multer = require("multer")
const sanitizeHtml = require("sanitize-html")
const XLSX = require("xlsx")
const { pool } = require("../../config/database")
const { requireLogin, requireRole } = require("../../middleware/auth")
const bcrypt = require("bcrypt")

const router = express.Router()
const uploadsDir = path.join(__dirname, "../../assets/learning")
fs.mkdirSync(uploadsDir, { recursive: true })

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
])

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
})

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, allowedMimeTypes.has(file.mimetype)),
})

const excelUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel",
  ].includes(file.mimetype)),
})

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 150)
}

function cleanHtml(value) {
  return sanitizeHtml(typeof value === "string" ? value : "", {
    allowedTags: ["p", "br", "h2", "h3", "blockquote", "ul", "ol", "li", "strong", "em", "u", "a"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto"],
  })
}

function lessonDto(row, detail = false) {
  const lesson = {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    objectives: row.objectives,
    grade: row.grade,
    status: row.status,
    visibility: row.visibility,
    group: row.group_name ? { id: row.group_id, name: row.group_name } : null,
    topic: row.topic_name ? { id: row.topic_id, name: row.topic_name } : null,
    author: row.author_name,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  }
  if (detail) lesson.contentHtml = row.content_html
  return lesson
}

async function userCanAccessLesson(user, lesson) {
  if (user?.role === "teacher") return true
  if (lesson.status !== "published") return false
  if (lesson.visibility === "public") return true
  if (!user) return false
  if (lesson.visibility === "authenticated") return true
  if (lesson.visibility !== "grade_or_class" || user.role !== "student") return false
  const { rows: enrollments } = await pool.query(
    `SELECT c.id, c.grade FROM enrollments e JOIN classes c ON c.id = e.class_id
     WHERE e.student_id = $1`,
    [user.id]
  )
  if (!enrollments.some((item) => item.grade === lesson.grade)) return false
  const { rows: scopes } = await pool.query(
    "SELECT class_id FROM lesson_class_scopes WHERE lesson_id = $1",
    [lesson.id]
  )
  return scopes.length === 0 || scopes.some((scope) => enrollments.some((item) => item.id === scope.class_id))
}

async function fetchLesson(where, value) {
  const { rows } = await pool.query(
    `SELECT l.*, g.name AS group_name, t.name AS topic_name, a.display_name AS author_name
     FROM lessons l
     LEFT JOIN learning_categories g ON g.id = l.group_id
     LEFT JOIN learning_categories t ON t.id = l.topic_id
     LEFT JOIN accounts a ON a.id = l.created_by
     WHERE ${where}`,
    [value]
  )
  return rows[0]
}

async function validateScope(client, visibility, grade, classIds) {
  if (!['public', 'authenticated', 'grade_or_class', 'teacher_only'].includes(visibility)) {
    throw new Error("Phạm vi truy cập không hợp lệ.")
  }
  if (visibility !== "grade_or_class") return []
  if (![6, 7, 8, 9].includes(Number(grade))) throw new Error("Nội dung theo khối cần chọn khối 6 đến 9.")
  const ids = [...new Set((Array.isArray(classIds) ? classIds : []).map(Number).filter(Number.isInteger))]
  if (!ids.length) return []
  const { rows } = await client.query("SELECT id FROM classes WHERE grade = $1 AND id = ANY($2::bigint[])", [grade, ids])
  if (rows.length !== ids.length) throw new Error("Lớp được chọn không thuộc khối đã chọn.")
  return ids
}

async function saveLesson(client, payload, user, id) {
  const title = typeof payload.title === "string" ? payload.title.trim() : ""
  if (!title) throw new Error("Tiêu đề bài học là bắt buộc.")
  const status = ["draft", "published", "archived"].includes(payload.status) ? payload.status : "draft"
  const visibility = payload.visibility || "public"
  const grade = payload.grade === null || payload.grade === "" ? null : Number(payload.grade)
  const classIds = await validateScope(client, visibility, grade, payload.classIds)
  const slugBase = slugify(payload.slug || title) || "bai-hoc"
  const slug = id ? payload.slug || slugBase : `${slugBase}-${crypto.randomUUID().slice(0, 8)}`
  const values = [
    slug,
    title,
    typeof payload.summary === "string" ? payload.summary.trim() : "",
    typeof payload.objectives === "string" ? payload.objectives.trim() : "",
    cleanHtml(payload.contentHtml),
    grade,
    payload.groupId || null,
    payload.topicId || null,
    status,
    visibility,
    user.id,
  ]
  let lesson
  if (id) {
    const { rows } = await client.query(
      `UPDATE lessons SET slug = $1, title = $2, summary = $3, objectives = $4, content_html = $5,
       grade = $6, group_id = $7, topic_id = $8, status = $9, visibility = $10,
       updated_by = $11, updated_at = NOW(), published_at = CASE WHEN $12::boolean THEN COALESCE(published_at, NOW()) ELSE published_at END
       WHERE id = $13 RETURNING *`,
      [...values, status === "published", id]
    )
    lesson = rows[0]
  } else {
    const { rows } = await client.query(
      `INSERT INTO lessons (slug, title, summary, objectives, content_html, grade, group_id, topic_id, status, visibility, created_by, updated_by, published_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$11,CASE WHEN $12::boolean THEN NOW() END) RETURNING *`,
      [...values, status === "published"]
    )
    lesson = rows[0]
  }
  if (!lesson) throw new Error("Không tìm thấy bài học.")
  await client.query("DELETE FROM lesson_class_scopes WHERE lesson_id = $1", [lesson.id])
  for (const classId of classIds) await client.query("INSERT INTO lesson_class_scopes (lesson_id, class_id) VALUES ($1, $2)", [lesson.id, classId])
  return lesson
}

router.get("/catalog", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT id, kind, name FROM learning_categories ORDER BY kind, name")
    res.json({ categories: rows })
  } catch (error) { next(error) }
})

router.get("/lessons", async (req, res, next) => {
  try {
    const { q = "", grade, groupId, topicId } = req.query
    const params = [`%${String(q).trim()}%`]
    let where = "WHERE (l.title ILIKE $1 OR l.summary ILIKE $1)"
    if (grade) { params.push(Number(grade)); where += ` AND l.grade = $${params.length}` }
    if (groupId) { params.push(Number(groupId)); where += ` AND l.group_id = $${params.length}` }
    if (topicId) { params.push(Number(topicId)); where += ` AND l.topic_id = $${params.length}` }
    const { rows } = await pool.query(
      `SELECT l.*, g.name AS group_name, t.name AS topic_name, a.display_name AS author_name
       FROM lessons l LEFT JOIN learning_categories g ON g.id = l.group_id
       LEFT JOIN learning_categories t ON t.id = l.topic_id LEFT JOIN accounts a ON a.id = l.created_by
       ${where} ORDER BY l.published_at DESC NULLS LAST, l.updated_at DESC LIMIT 100`, params
    )
    const visible = []
    for (const row of rows) if (await userCanAccessLesson(req.session.user, row)) visible.push(lessonDto(row))
    res.json({ lessons: visible })
  } catch (error) { next(error) }
})

router.get("/lessons/:slug", async (req, res, next) => {
  try {
    const lesson = await fetchLesson("l.slug = $1", req.params.slug)
    if (!lesson || !(await userCanAccessLesson(req.session.user, lesson))) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows: resources } = await pool.query(
      "SELECT id, title, description, kind, original_filename, external_url, created_at FROM resources WHERE lesson_id = $1 ORDER BY created_at",
      [lesson.id]
    )
    const { rows: scopeRows } = await pool.query("SELECT class_id FROM lesson_class_scopes WHERE lesson_id = $1", [lesson.id])
    res.json({ lesson: { ...lessonDto(lesson, true), classIds: scopeRows.map((row) => row.class_id), resources } })
  } catch (error) { next(error) }
})

router.get("/resources/:id/download", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.*, l.status, l.visibility, l.grade FROM resources r JOIN lessons l ON l.id = r.lesson_id WHERE r.id = $1`,
      [req.params.id]
    )
    const resource = rows[0]
    if (!resource || resource.kind !== "file" || !(await userCanAccessLesson(req.session.user, resource))) return res.status(404).json({ error: "Không tìm thấy học liệu." })
    return res.download(path.join(uploadsDir, resource.storage_filename), resource.original_filename)
  } catch (error) { return next(error) }
})

router.use("/teacher", requireRole(["teacher"]))

router.get("/teacher/lessons", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT l.*, g.name AS group_name, t.name AS topic_name, a.display_name AS author_name
       FROM lessons l LEFT JOIN learning_categories g ON g.id = l.group_id LEFT JOIN learning_categories t ON t.id = l.topic_id
       LEFT JOIN accounts a ON a.id = l.created_by ORDER BY l.updated_at DESC`
    )
    res.json({ lessons: rows.map((row) => lessonDto(row)) })
  } catch (error) { next(error) }
})

router.post("/teacher/lessons", async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const lesson = await saveLesson(client, req.body || {}, req.session.user)
    await client.query("COMMIT")
    res.status(201).json({ lesson: { id: lesson.id, slug: lesson.slug } })
  } catch (error) { await client.query("ROLLBACK"); res.status(400).json({ error: error.message || "Không thể tạo bài học." }) } finally { client.release() }
})

router.put("/teacher/lessons/:id", async (req, res, next) => {
  const client = await pool.connect()
  try {
    await client.query("BEGIN")
    const lesson = await saveLesson(client, req.body || {}, req.session.user, Number(req.params.id))
    await client.query("COMMIT")
    res.json({ lesson: { id: lesson.id, slug: lesson.slug } })
  } catch (error) { await client.query("ROLLBACK"); res.status(400).json({ error: error.message || "Không thể cập nhật bài học." }) } finally { client.release() }
})

router.post("/teacher/lessons/:id/archive", async (req, res, next) => {
  try {
    const { rowCount } = await pool.query("UPDATE lessons SET status = 'archived', updated_by = $1, updated_at = NOW() WHERE id = $2", [req.session.user.id, req.params.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy bài học." })
    return res.status(204).end()
  } catch (error) { return next(error) }
})

router.post("/teacher/lessons/:id/resources/file", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Chỉ chấp nhận PDF, DOCX, PPTX hoặc ảnh dưới 20 MB." })
    const { rowCount } = await pool.query("SELECT 1 FROM lessons WHERE id = $1", [req.params.id])
    if (!rowCount) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: "Không tìm thấy bài học." }) }
    const title = String(req.body.title || req.file.originalname).trim()
    const { rows } = await pool.query(
      `INSERT INTO resources (lesson_id, title, description, kind, original_filename, storage_filename, mime_type, size_bytes, created_by)
       VALUES ($1,$2,$3,'file',$4,$5,$6,$7,$8) RETURNING id, title`,
      [req.params.id, title, String(req.body.description || ""), req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, req.session.user.id]
    )
    return res.status(201).json({ resource: rows[0] })
  } catch (error) { return next(error) }
})

router.post("/teacher/lessons/:id/resources/link", async (req, res, next) => {
  try {
    const { title, description = "", url } = req.body || {}
    if (!title || !/^https?:\/\//.test(url || "")) return res.status(400).json({ error: "Tên và đường dẫn https/http là bắt buộc." })
    const { rows } = await pool.query(
      `INSERT INTO resources (lesson_id, title, description, kind, external_url, created_by)
       VALUES ($1,$2,$3,'link',$4,$5) RETURNING id, title`, [req.params.id, title.trim(), description, url, req.session.user.id]
    )
    return res.status(201).json({ resource: rows[0] })
  } catch (error) { return next(error) }
})

router.delete("/teacher/resources/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query("DELETE FROM resources WHERE id = $1 RETURNING storage_filename", [req.params.id])
    if (rows[0]?.storage_filename) fs.unlink(path.join(uploadsDir, rows[0].storage_filename), () => {})
    res.status(204).end()
  } catch (error) { next(error) }
})

router.get("/teacher/categories", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT id, kind, name FROM learning_categories ORDER BY kind, name"); res.json({ categories: rows }) } catch (error) { next(error) }
})

router.post("/teacher/categories", async (req, res, next) => {
  try {
    const { kind, name } = req.body || {}
    if (!["group", "topic"].includes(kind) || !String(name || "").trim()) return res.status(400).json({ error: "Loại và tên danh mục là bắt buộc." })
    const { rows } = await pool.query("INSERT INTO learning_categories (kind, name, created_by) VALUES ($1,$2,$3) RETURNING id, kind, name", [kind, name.trim(), req.session.user.id])
    res.status(201).json({ category: rows[0] })
  } catch (error) { if (error.code === "23505") return res.status(409).json({ error: "Danh mục đã tồn tại." }); next(error) }
})

router.delete("/teacher/categories/:id", async (req, res, next) => {
  try { await pool.query("DELETE FROM learning_categories WHERE id = $1", [req.params.id]); res.status(204).end() } catch (error) { next(error) }
})

router.get("/teacher/classes", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT c.*, COUNT(e.student_id)::int AS student_count FROM classes c LEFT JOIN enrollments e ON e.class_id = c.id GROUP BY c.id ORDER BY c.grade, c.name")
    res.json({ classes: rows })
  } catch (error) { next(error) }
})

router.post("/teacher/classes", async (req, res, next) => {
  try {
    const { name, grade } = req.body || {}
    if (!String(name || "").trim() || ![6, 7, 8, 9].includes(Number(grade))) return res.status(400).json({ error: "Tên lớp và khối 6 đến 9 là bắt buộc." })
    const { rows } = await pool.query("INSERT INTO classes (name, grade, created_by) VALUES ($1,$2,$3) RETURNING *", [name.trim(), grade, req.session.user.id])
    res.status(201).json({ class: rows[0] })
  } catch (error) { if (error.code === "23505") return res.status(409).json({ error: "Tên lớp đã tồn tại." }); next(error) }
})

router.get("/teacher/accounts", async (req, res, next) => {
  try {
    const { status } = req.query
    const params = []
    let where = "WHERE role = 'student'"
    if (status) { params.push(status); where += " AND status = $1" }
    const { rows } = await pool.query(`SELECT id, username, display_name, status, is_active, created_at FROM accounts ${where} ORDER BY created_at DESC`, params)
    res.json({ accounts: rows })
  } catch (error) { next(error) }
})

router.post("/teacher/accounts/:id/decision", async (req, res, next) => {
  try {
    const status = req.body?.status
    if (!["approved", "rejected"].includes(status)) return res.status(400).json({ error: "Quyết định không hợp lệ." })
    const { rowCount } = await pool.query("UPDATE accounts SET status = $1 WHERE id = $2 AND role = 'student'", [status, req.params.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy học sinh." })
    return res.status(204).end()
  } catch (error) { return next(error) }
})

router.get("/teacher/settings/registration", async (_req, res, next) => {
  try { const { rows } = await pool.query("SELECT value FROM system_settings WHERE key = 'student_registration_requires_approval'"); res.json({ requiresApproval: rows[0]?.value !== false }) } catch (error) { next(error) }
})

router.put("/teacher/settings/registration", async (req, res, next) => {
  try {
    const requiresApproval = Boolean(req.body?.requiresApproval)
    await pool.query("UPDATE system_settings SET value = $1::jsonb, updated_at = NOW(), updated_by = $2 WHERE key = 'student_registration_requires_approval'", [JSON.stringify(requiresApproval), req.session.user.id])
    res.json({ requiresApproval })
  } catch (error) { next(error) }
})

router.post("/teacher/students/import", excelUpload.single("file"), async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: "Cần chọn file Excel." })
  const client = await pool.connect()
  try {
    const workbook = XLSX.readFile(req.file.path)
    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const entries = XLSX.utils.sheet_to_json(sheet, { defval: "" })
    const errors = []
    const prepared = []
    for (const [index, entry] of entries.entries()) {
      const displayName = String(entry.display_name || "").trim(), username = String(entry.username || "").trim(), password = String(entry.password || ""), className = String(entry.class_name || "").trim()
      if (!displayName || !/^[a-zA-Z0-9._-]{3,64}$/.test(username) || password.length < 8 || !className) { errors.push({ row: index + 2, error: "Cần display_name, username hợp lệ, password từ 8 ký tự và class_name." }); continue }
      prepared.push({ displayName, username, password, className })
    }
    const duplicateInFile = prepared.filter((item, index) => prepared.findIndex((other) => other.username === item.username) !== index)
    for (const item of duplicateInFile) errors.push({ row: prepared.indexOf(item) + 2, error: "Username lặp trong file." })
    if (errors.length) return res.status(400).json({ errors })
    await client.query("BEGIN")
    for (const item of prepared) {
      const { rows: classRows } = await client.query("SELECT id FROM classes WHERE name = $1", [item.className])
      if (!classRows[0]) throw new Error(`Không tìm thấy lớp ${item.className}.`)
      const hash = await bcrypt.hash(item.password, 12)
      const { rows } = await client.query(`INSERT INTO accounts (username, password_hash, display_name, role, status) VALUES ($1,$2,$3,'student','approved') RETURNING id`, [item.username, hash, item.displayName])
      await client.query("INSERT INTO enrollments (student_id, class_id) VALUES ($1,$2)", [rows[0].id, classRows[0].id])
    }
    await client.query("COMMIT")
    res.status(201).json({ imported: prepared.length })
  } catch (error) {
    await client.query("ROLLBACK")
    if (error.code === "23505") return res.status(409).json({ error: "Có username đã tồn tại." })
    return res.status(400).json({ error: error.message || "Không thể import file." })
  } finally {
    client.release()
    fs.unlink(req.file.path, () => {})
  }
})

router.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) return res.status(400).json({ error: "Tệp không hợp lệ hoặc vượt quá 20 MB." })
  return res.status(400).json({ error: "Không thể xử lý tệp đã tải lên." })
})

module.exports = router
