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
const defaultModuleFeatures = { writingWorkshop: true, playground: true, knowledgeMaps: true }
const moduleFeatureKeys = new Set(Object.keys(defaultModuleFeatures))
fs.mkdirSync(uploadsDir, { recursive: true })

async function getModuleFeatures() {
  const { rows } = await pool.query("SELECT value FROM system_settings WHERE key = 'learning_modules_enabled'")
  const stored = rows[0]?.value
  return Object.fromEntries(Object.entries(defaultModuleFeatures).map(([key, fallback]) => [
    key,
    typeof stored?.[key] === "boolean" ? stored[key] : fallback,
  ]))
}

async function moduleFeatureEnabled(key) {
  const features = await getModuleFeatures()
  return features[key] === true
}

const allowedMimeTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/jpeg",
  "image/png",
  "image/webp",
])

function normalizeOriginalFilename(filename) {
  if (typeof filename !== "string") return ""
  const looksMojibaked = /(?:Ã.|Â.|Ä.|Æ.|áº|á»|â€)/.test(filename)
  let decoded = ""
  if (looksMojibaked) {
    const windows1252 = "€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008DŽ\u008F\u0090‘’“”•–—˜™š›œ\u009DžŸ"
    const bytes = []
    for (const character of filename) {
      const code = character.codePointAt(0)
      const specialIndex = code > 0xff ? windows1252.indexOf(character) : -1
      const mapped = code <= 0xff ? code : specialIndex < 0 ? -1 : specialIndex + 0x80
      if (mapped < 0) { bytes.length = 0; break }
      bytes.push(mapped)
    }
    if (bytes.length) {
      try { decoded = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes)) } catch {}
    }
  }
  const normalized = decoded ? decoded : filename
  return path.basename(normalized.replace(/\\/g, "/")).replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255)
}

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${path.extname(normalizeOriginalFilename(file.originalname)).toLowerCase()}`),
})

const upload = multer({
  storage,
  limits: { fileSize: 512 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, allowedMimeTypes.has(file.mimetype)),
})

const coverExtensions = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" }
const coverUpload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${coverExtensions[file.mimetype] || ".img"}`),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, Object.hasOwn(coverExtensions, file.mimetype)),
})

function parseCoverUpload(req, res, next) {
  coverUpload.single("cover")(req, res, (error) => {
    if (error) return res.status(400).json({ error: "Ảnh bìa phải là JPG, PNG hoặc WebP và không quá 8 MB." })
    return next()
  })
}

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
    allowedTags: ["p", "br", "h2", "h3", "blockquote", "ul", "ol", "li", "strong", "em", "u", "s", "span", "a"],
    allowedAttributes: { a: ["href", "target", "rel"], span: ["style"], p: ["style"], h2: ["style"], h3: ["style"] },
    allowedSchemes: ["http", "https", "mailto"],
  })
}

function lessonDto(row, detail = false) {
  const groups = Array.isArray(row.lesson_groups) ? row.lesson_groups : row.group_name ? [{ id: row.group_id, kind: "group", name: row.group_name }] : []
  const topics = Array.isArray(row.lesson_topics) ? row.lesson_topics : row.topic_name ? [{ id: row.topic_id, kind: "topic", name: row.topic_name }] : []
  const lesson = {
    id: row.id,
    slug: row.slug,
    coverUrl: row.cover_image ? `/api/learning/lessons/${row.slug}/cover` : null,
    title: row.title,
    summary: row.summary,
    objectives: row.objectives,
    grade: row.grade,
    status: row.status,
    visibility: row.visibility,
    groups,
    topics,
    group: groups[0] || null,
    topic: topics[0] || null,
    author: row.author_name,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    resourceCount: Number(row.resource_count || 0),
  }
  if (detail) lesson.contentHtml = row.content_html
  return lesson
}

const lessonCategoryAggregates = `
  (SELECT COALESCE(json_agg(json_build_object('id', c.id, 'kind', c.kind, 'name', c.name) ORDER BY c.name), '[]'::json)
   FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id
   WHERE lc.lesson_id = l.id AND c.kind = 'group') AS lesson_groups,
  (SELECT COALESCE(json_agg(json_build_object('id', c.id, 'kind', c.kind, 'name', c.name) ORDER BY c.name), '[]'::json)
   FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id
   WHERE lc.lesson_id = l.id AND c.kind = 'topic') AS lesson_topics,`

function resourceFilenameDto(resource) {
  return { ...resource, original_filename: normalizeOriginalFilename(resource.original_filename) }
}

function cleanText(value, maxLength = 2000) {
  return sanitizeHtml(typeof value === "string" ? value : "", { allowedTags: [], allowedAttributes: {} }).trim().slice(0, maxLength)
}

function decodeHtmlText(value) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_match, code) => String.fromCodePoint(parseInt(code, 16)))
}

function generateKnowledgeMap(lesson) {
  const nodes = [{ id: "lesson", label: lesson.title, kind: "lesson", parentId: null, x: 40, y: 40 }]
  const edges = []
  const objectives = String(lesson.objectives || "").split(/\n+/).map((item) => item.trim().slice(0, 200)).filter(Boolean).slice(0, 100)
  const objectiveNodes = objectives.map((label, index) => ({
    id: `objective-${index + 1}`, label, kind: "objective", parentId: "lesson", x: 380, y: 30 + index * 120,
  }))
  nodes.push(...objectiveNodes)

  const sections = []
  let currentHeading = null
  const headingPattern = /<(h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let match
  while ((match = headingPattern.exec(lesson.content_html || ""))) {
    if (objectives.length + sections.length >= 199) break
    const label = decodeHtmlText(match[2].replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 200)
    if (!label) continue
    const level = match[1].toLowerCase()
    const item = { label, level, parentId: level === "h3" && currentHeading ? currentHeading : "lesson" }
    sections.push(item)
    if (level === "h2") currentHeading = `section-${sections.length}`
  }

  for (const [index, section] of sections.entries()) {
    const id = `section-${index + 1}`
    const parentId = section.parentId === "lesson" ? "lesson" : section.parentId
    const depth = parentId === "lesson" ? 1 : 2
    nodes.push({ id, label: section.label, kind: "section", parentId, x: depth === 1 ? 380 : 720, y: 30 + (objectives.length + index) * 120 })
  }
  for (const node of nodes.slice(1)) edges.push({ id: `edge-${node.id}`, source: node.parentId, target: node.id })
  return { nodes, edges }
}

async function ensureKnowledgeMap(lesson) {
  const map = generateKnowledgeMap(lesson)
  await pool.query(
    `INSERT INTO lesson_knowledge_maps (lesson_id, nodes, edges)
     VALUES ($1, $2::jsonb, $3::jsonb) ON CONFLICT (lesson_id) DO NOTHING`,
    [lesson.id, JSON.stringify(map.nodes), JSON.stringify(map.edges)]
  )
}

async function ensureMissingKnowledgeMaps({ publishedOnly = false } = {}) {
  const statusFilter = publishedOnly ? "AND l.status = 'published'" : "AND l.status <> 'archived'"
  const { rows } = await pool.query(
    `SELECT l.* FROM lessons l LEFT JOIN lesson_knowledge_maps m ON m.lesson_id = l.id
     WHERE m.lesson_id IS NULL ${statusFilter} ORDER BY l.updated_at DESC LIMIT 500`
  )
  for (const lesson of rows) await ensureKnowledgeMap(lesson)
}

function validateKnowledgeMap(payload) {
  const nodes = payload?.nodes
  const edges = payload?.edges
  if (!Array.isArray(nodes) || !Array.isArray(edges) || nodes.length < 1 || nodes.length > 200 || edges.length > 400) {
    throw new Error("Sơ đồ không hợp lệ hoặc vượt quá giới hạn.")
  }
  const ids = new Set()
  const normalizedNodes = nodes.map((item) => {
    const id = String(item?.id || "")
    const label = cleanText(item?.label, 200)
    const parentId = item?.parentId == null ? null : String(item.parentId)
    if (!id || id.length > 80 || ids.has(id) || !label) throw new Error("Nút sơ đồ không hợp lệ.")
    ids.add(id)
    return { id, label, kind: ["lesson", "objective", "section", "custom"].includes(item?.kind) ? item.kind : "custom", parentId, x: Math.max(0, Math.min(5000, Number(item?.x) || 0)), y: Math.max(0, Math.min(5000, Number(item?.y) || 0)) }
  })
  const nodeIds = new Set(normalizedNodes.map((item) => item.id))
  const roots = normalizedNodes.filter((item) => item.parentId === null)
  if (roots.length !== 1 || roots[0].id !== "lesson") throw new Error("Sơ đồ cần có một nút gốc là bài học.")
  const edgeKeys = new Set()
  const normalizedEdges = edges.map((item, index) => {
    const source = String(item?.source || "")
    const target = String(item?.target || "")
    const key = `${source}:${target}`
    if (!nodeIds.has(source) || !nodeIds.has(target) || source === target || edgeKeys.has(key)) throw new Error("Liên kết sơ đồ không hợp lệ.")
    edgeKeys.add(key)
    return { id: `edge-${index + 1}`, source, target }
  })
  const parents = new Map(normalizedNodes.map((item) => [item.id, item.parentId]))
  for (const node of normalizedNodes) {
    if (node.parentId && !nodeIds.has(node.parentId)) throw new Error("Nút cha không tồn tại.")
    let parent = node.parentId
    const visited = new Set([node.id])
    while (parent) {
      if (visited.has(parent)) throw new Error("Sơ đồ không thể có chu trình phân cấp.")
      visited.add(parent)
      parent = parents.get(parent) || null
    }
  }
  for (const node of normalizedNodes) {
    if (node.parentId && !normalizedEdges.some((edge) => edge.source === node.parentId && edge.target === node.id)) throw new Error("Thiếu liên kết phân cấp của nút.")
  }
  if (normalizedEdges.length !== normalizedNodes.length - 1 || normalizedEdges.some((edge) => parents.get(edge.target) !== edge.source)) throw new Error("Liên kết sơ đồ phải khớp với quan hệ phân cấp.")
  return { nodes: normalizedNodes, edges: normalizedEdges }
}

async function accessibleLesson(req, slug) {
  const lesson = await fetchLesson("l.slug = $1", slug)
  if (!lesson || !(await userCanAccessLesson(learnerViewUser(req.session.user), lesson))) return null
  return lesson
}

function learnerViewUser(user) {
  return user?.role === "teacher" ? { ...user, role: "student" } : user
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
    `SELECT l.*, ${lessonCategoryAggregates} g.name AS group_name, t.name AS topic_name, a.display_name AS author_name,
      (SELECT COUNT(DISTINCT r.id) FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id WHERE (r.lesson_id = l.id OR rl.lesson_id = l.id) AND r.archived_at IS NULL) AS resource_count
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

async function validateLessonCategories(client, groupIds, topicIds) {
  const requested = [...groupIds.map((id) => ({ id, kind: "group" })), ...topicIds.map((id) => ({ id, kind: "topic" }))]
  const ids = [...new Set(requested.map((item) => item.id))]
  if (ids.length !== requested.length) throw new Error("Không thể chọn một danh mục cho cả nhóm kiến thức và chủ đề.")
  if (!ids.length) return
  const { rows } = await client.query("SELECT id, kind FROM learning_categories WHERE id = ANY($1::bigint[])", [ids])
  const found = new Map(rows.map((row) => [Number(row.id), row.kind]))
  if (requested.some((item) => found.get(item.id) !== item.kind)) throw new Error("Một hoặc nhiều nhóm kiến thức/chủ đề không hợp lệ.")
}

async function saveLessonCategories(client, lessonId, groupIds, topicIds) {
  await client.query("DELETE FROM lesson_categories WHERE lesson_id = $1", [lessonId])
  const ids = [...groupIds, ...topicIds]
  if (ids.length) {
    await client.query(
      "INSERT INTO lesson_categories (lesson_id, category_id) SELECT $1, unnest($2::bigint[]) ON CONFLICT DO NOTHING",
      [lessonId, ids]
    )
  }
}

async function saveLesson(client, payload, user, id) {
  const title = typeof payload.title === "string" ? payload.title.trim() : ""
  if (!title) throw new Error("Tiêu đề bài học là bắt buộc.")
  const status = ["draft", "published", "archived"].includes(payload.status) ? payload.status : "draft"
  const visibility = payload.visibility || "public"
  const grade = payload.grade === null || payload.grade === "" ? null : Number(payload.grade)
  const classIds = await validateScope(client, visibility, grade, payload.classIds)
  const groupIds = [...new Set((Array.isArray(payload.groupIds) ? payload.groupIds : payload.groupId ? [payload.groupId] : []).map(Number).filter(Number.isSafeInteger))]
  const topicIds = [...new Set((Array.isArray(payload.topicIds) ? payload.topicIds : payload.topicId ? [payload.topicId] : []).map(Number).filter(Number.isSafeInteger))]
  await validateLessonCategories(client, groupIds, topicIds)
  const slugBase = slugify(payload.slug || title) || "bai-hoc"
  const slug = id ? payload.slug || slugBase : `${slugBase}-${crypto.randomUUID().slice(0, 8)}`
  const objectiveItems = (Array.isArray(payload.objectives) ? payload.objectives : String(payload.objectives || "").split(/\n+/))
    .map((item) => cleanText(item, 500)).filter(Boolean)
  const objectiveText = objectiveItems.join("\n")
  const contentHtml = cleanHtml(payload.contentHtml)
  const previous = id
    ? (await client.query("SELECT title, objectives, content_html FROM lessons WHERE id = $1", [id])).rows[0]
    : null
  const values = [
    slug,
    title,
    typeof payload.summary === "string" ? payload.summary.trim() : "",
    objectiveText,
    contentHtml,
    grade,
    groupIds[0] || null,
    topicIds[0] || null,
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
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::varchar,$10::varchar,$11,$11,CASE WHEN $12::boolean THEN NOW() END) RETURNING *`,
      [...values, status === "published"]
    )
    lesson = rows[0]
  }
  if (!lesson) throw new Error("Không tìm thấy bài học.")
  await saveLessonCategories(client, lesson.id, groupIds, topicIds)
  await client.query("DELETE FROM lesson_class_scopes WHERE lesson_id = $1", [lesson.id])
  for (const classId of classIds) await client.query("INSERT INTO lesson_class_scopes (lesson_id, class_id) VALUES ($1, $2)", [lesson.id, classId])
  await client.query("DELETE FROM lesson_objectives WHERE lesson_id = $1", [lesson.id])
  for (const [sortOrder, body] of objectiveItems.entries()) {
    await client.query("INSERT INTO lesson_objectives (lesson_id, body, sort_order) VALUES ($1,$2,$3)", [lesson.id, body, sortOrder])
  }
  if (!previous || previous.title !== lesson.title || previous.objectives !== lesson.objectives || previous.content_html !== lesson.content_html) {
    const map = generateKnowledgeMap(lesson)
    await client.query(
      `INSERT INTO lesson_knowledge_maps (lesson_id, nodes, edges, updated_by)
       VALUES ($1, $2::jsonb, $3::jsonb, $4)
       ON CONFLICT (lesson_id) DO UPDATE SET nodes = EXCLUDED.nodes, edges = EXCLUDED.edges,
         generated_at = NOW(), updated_at = NOW(), updated_by = EXCLUDED.updated_by`,
      [lesson.id, JSON.stringify(map.nodes), JSON.stringify(map.edges), user.id]
    )
  }
  return lesson
}

router.get("/catalog", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT id, kind, name FROM learning_categories ORDER BY kind, name")
    res.json({ categories: rows })
  } catch (error) { next(error) }
})

router.get("/features", async (_req, res, next) => {
  try { res.json({ features: await getModuleFeatures() }) } catch (error) { next(error) }
})

router.get("/lessons", async (req, res, next) => {
  try {
    const { q = "", grade, groupId, topicId } = req.query
    const params = [`%${String(q).trim()}%`]
    let where = "WHERE (l.title ILIKE $1 OR l.summary ILIKE $1)"
    if (grade) { params.push(Number(grade)); where += ` AND l.grade = $${params.length}` }
    if (groupId) { params.push(Number(groupId)); where += ` AND EXISTS (SELECT 1 FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id WHERE lc.lesson_id = l.id AND c.kind = 'group' AND c.id = $${params.length})` }
    if (topicId) { params.push(Number(topicId)); where += ` AND EXISTS (SELECT 1 FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id WHERE lc.lesson_id = l.id AND c.kind = 'topic' AND c.id = $${params.length})` }
    const { rows } = await pool.query(
      `SELECT l.*, ${lessonCategoryAggregates} g.name AS group_name, t.name AS topic_name, a.display_name AS author_name,
       (SELECT COUNT(DISTINCT r.id) FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id WHERE (r.lesson_id = l.id OR rl.lesson_id = l.id) AND r.archived_at IS NULL) AS resource_count
       FROM lessons l LEFT JOIN learning_categories g ON g.id = l.group_id
       LEFT JOIN learning_categories t ON t.id = l.topic_id LEFT JOIN accounts a ON a.id = l.created_by
       ${where} ORDER BY l.published_at DESC NULLS LAST, l.updated_at DESC LIMIT 100`, params
    )
    const visible = []
    for (const row of rows) if (await userCanAccessLesson(learnerViewUser(req.session.user), row)) visible.push(lessonDto(row))
    res.json({ lessons: visible })
  } catch (error) { next(error) }
})

router.get("/lesson-teasers", async (req, res, next) => {
  if (req.session.user) return res.json({ lessons: [] })
  try {
    const { rows } = await pool.query(
      "SELECT id, slug, title, summary, grade, cover_image, published_at FROM lessons WHERE status = 'published' AND visibility = 'authenticated' ORDER BY published_at DESC NULLS LAST, updated_at DESC LIMIT 100"
    )
    res.json({ lessons: rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      grade: row.grade,
      coverUrl: row.cover_image ? `/api/learning/lessons/${row.slug}/cover` : null,
      publishedAt: row.published_at,
    })) })
  } catch (error) { next(error) }
})

router.get("/lessons/:slug", async (req, res, next) => {
  try {
    const lesson = await fetchLesson("l.slug = $1", req.params.slug)
    if (!lesson || !(await userCanAccessLesson(learnerViewUser(req.session.user), lesson))) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows: resources } = await pool.query(
      "SELECT DISTINCT r.id, r.title, r.description, r.kind, r.original_filename, r.external_url, r.created_at FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id WHERE (r.lesson_id = $1 OR rl.lesson_id = $1) AND r.archived_at IS NULL ORDER BY r.created_at",
      [lesson.id]
    )
    const { rows: objectives } = await pool.query("SELECT id, body, sort_order FROM lesson_objectives WHERE lesson_id = $1 ORDER BY sort_order", [lesson.id])
    const completedObjectiveIds = req.session.user?.role === "student"
      ? (await pool.query("SELECT objective_id FROM lesson_objective_progress WHERE student_id = $1 AND objective_id = ANY($2::bigint[])", [req.session.user.id, objectives.map((item) => item.id)])).rows.map((item) => item.objective_id)
      : []
    const { rows: scopeRows } = await pool.query("SELECT class_id FROM lesson_class_scopes WHERE lesson_id = $1", [lesson.id])
    res.json({ lesson: { ...lessonDto(lesson, true), classIds: scopeRows.map((row) => row.class_id), resources: resources.map(resourceFilenameDto), objectivesList: objectives.map((item) => ({ ...item, completed: completedObjectiveIds.includes(item.id) })) } })
  } catch (error) { next(error) }
})

router.get("/lessons/:slug/cover", async (req, res, next) => {
  try {
    const lesson = await fetchLesson("l.slug = $1", req.params.slug)
    const teaserCoverAllowed = !req.session.user && lesson?.status === "published" && lesson.visibility === "authenticated"
    if (!lesson || !lesson.cover_image || (!teaserCoverAllowed && !(await userCanAccessLesson(learnerViewUser(req.session.user), lesson)))) {
      return res.status(404).end()
    }
    const filename = path.basename(lesson.cover_image)
    const filepath = path.join(uploadsDir, filename)
    if (!fs.existsSync(filepath)) return res.status(404).end()
    res.set("Cache-Control", "private, no-store")
    return res.sendFile(filepath, (error) => { if (error) next(error) })
  } catch (error) { return next(error) }
})

router.get("/knowledge-maps", async (req, res, next) => {
  try {
    if (!(await moduleFeatureEnabled("knowledgeMaps"))) return res.status(404).json({ error: "Phân hệ đang tắt." })
    await ensureMissingKnowledgeMaps({ publishedOnly: true })
    const { rows } = await pool.query(
      `SELECT l.id, l.slug, l.title, l.summary, l.grade, l.status, l.visibility, l.updated_at,
        ${lessonCategoryAggregates}
        g.name AS group_name, m.updated_at AS map_updated_at
       FROM lessons l JOIN lesson_knowledge_maps m ON m.lesson_id = l.id
       LEFT JOIN learning_categories g ON g.id = l.group_id
       ORDER BY l.updated_at DESC LIMIT 200`
    )
    const visible = []
    for (const row of rows) if (await userCanAccessLesson(learnerViewUser(req.session.user), row)) visible.push({
      id: row.id, slug: row.slug, title: row.title, summary: row.summary, grade: row.grade,
      groups: row.lesson_groups, group: row.lesson_groups[0]?.name || row.group_name, updatedAt: row.map_updated_at,
    })
    res.json({ lessons: visible })
  } catch (error) { next(error) }
})

router.get("/lessons/:slug/knowledge-map", async (req, res, next) => {
  try {
    if (!(await moduleFeatureEnabled("knowledgeMaps"))) return res.status(404).json({ error: "Phân hệ đang tắt." })
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    await ensureKnowledgeMap(lesson)
    const { rows } = await pool.query(
      "SELECT nodes, edges, generated_at, updated_at FROM lesson_knowledge_maps WHERE lesson_id = $1",
      [lesson.id]
    )
    if (!rows[0]) return res.status(404).json({ error: "Bài học chưa có sơ đồ tri thức." })
    res.json({ map: rows[0], lesson: { id: lesson.id, slug: lesson.slug, title: lesson.title } })
  } catch (error) { next(error) }
})

router.get("/resources", async (req, res, next) => {
  try {
    const { q = "", grade, groupId, topicId, kind } = req.query
    const params = [`%${String(q).trim()}%`]
    let where = "WHERE (r.title ILIKE $1 OR r.description ILIKE $1 OR l.title ILIKE $1)"
    if (grade) { params.push(Number(grade)); where += ` AND l.grade = $${params.length}` }
    if (groupId) { params.push(Number(groupId)); where += ` AND EXISTS (SELECT 1 FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id WHERE lc.lesson_id = l.id AND c.kind = 'group' AND c.id = $${params.length})` }
    if (topicId) { params.push(Number(topicId)); where += ` AND EXISTS (SELECT 1 FROM lesson_categories lc JOIN learning_categories c ON c.id = lc.category_id WHERE lc.lesson_id = l.id AND c.kind = 'topic' AND c.id = $${params.length})` }
    if (["file", "link"].includes(kind)) { params.push(kind); where += ` AND r.kind = $${params.length}` }
    const { rows } = await pool.query(
      `SELECT r.id, r.title, r.description, r.kind, r.original_filename, r.external_url, r.created_at,
       l.id AS lesson_id, l.slug AS lesson_slug, l.title AS lesson_title, l.grade, l.status, l.visibility,
       g.name AS group_name, t.name AS topic_name
       FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id JOIN lessons l ON l.id = COALESCE(r.lesson_id, rl.lesson_id)
       LEFT JOIN learning_categories g ON g.id = l.group_id LEFT JOIN learning_categories t ON t.id = l.topic_id
       ${where} AND r.archived_at IS NULL ORDER BY r.created_at DESC LIMIT 100`, params
    )
    const visible = []
    for (const row of rows) if (await userCanAccessLesson(learnerViewUser(req.session.user), row)) visible.push({
      id: row.id, title: row.title, description: row.description, kind: row.kind, original_filename: normalizeOriginalFilename(row.original_filename),
      external_url: row.external_url, created_at: row.created_at, lesson: { id: row.lesson_id, slug: row.lesson_slug, title: row.lesson_title, grade: row.grade, group: row.group_name },
    })
    res.json({ resources: visible })
  } catch (error) { next(error) }
})

router.post("/lessons/:slug/objectives/:objectiveId/toggle", requireRole(["student"]), async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows } = await pool.query("SELECT id FROM lesson_objectives WHERE id = $1 AND lesson_id = $2", [req.params.objectiveId, lesson.id])
    if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy mục tiêu." })
    const { rowCount } = await pool.query("DELETE FROM lesson_objective_progress WHERE objective_id = $1 AND student_id = $2", [rows[0].id, req.session.user.id])
    if (!rowCount) await pool.query("INSERT INTO lesson_objective_progress (objective_id, student_id) VALUES ($1,$2)", [rows[0].id, req.session.user.id])
    res.json({ completed: !rowCount })
  } catch (error) { next(error) }
})

router.get("/lessons/:slug/annotations", requireLogin, async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows } = await pool.query("SELECT id, quote, prefix, suffix, note, color, start_offset, end_offset, created_at, updated_at FROM lesson_annotations WHERE lesson_id = $1 AND account_id = $2 ORDER BY created_at DESC", [lesson.id, req.session.user.id])
    res.json({ annotations: rows })
  } catch (error) { next(error) }
})

router.post("/lessons/:slug/annotations", requireLogin, async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    const quote = cleanText(req.body?.quote, 1000), prefix = cleanText(req.body?.prefix, 150), suffix = cleanText(req.body?.suffix, 150), note = cleanText(req.body?.note, 2000), color = "yellow", startOffset = Number.isInteger(req.body?.startOffset) ? Number(req.body.startOffset) : null, endOffset = Number.isInteger(req.body?.endOffset) ? Number(req.body.endOffset) : null
    if (!lesson || !quote) return res.status(400).json({ error: "Đoạn bôi đen không hợp lệ." })
    const plainContent = sanitizeHtml(lesson.content_html, { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ")
    if (!plainContent.includes(quote.replace(/\s+/g, " "))) return res.status(400).json({ error: "Đoạn bôi đen không còn nằm trong bài học." })
    const { rows } = await pool.query(
      "INSERT INTO lesson_annotations (lesson_id, account_id, quote, prefix, suffix, note, color, start_offset, end_offset) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, quote, prefix, suffix, note, color, start_offset, end_offset, created_at, updated_at",
      [lesson.id, req.session.user.id, quote, prefix, suffix, note, color, startOffset, endOffset]
    )
    res.status(201).json({ annotation: rows[0] })
  } catch (error) { next(error) }
})

router.delete("/annotations/:id", requireLogin, async (req, res, next) => {
  try {
    const { rowCount } = await pool.query("DELETE FROM lesson_annotations WHERE id = $1 AND account_id = $2", [req.params.id, req.session.user.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy ghi chú." })
    res.status(204).end()
  } catch (error) { next(error) }
})

router.get("/lessons/:slug/comments", async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const params = [lesson.id]
    const visibility = req.session.user?.role === "teacher" ? "" : " AND c.status <> 'hidden'"
    const { rows } = await pool.query(
      `SELECT c.id, c.parent_id, c.body, c.status, c.account_id, c.created_at, c.updated_at, a.display_name
       FROM lesson_comments c JOIN accounts a ON a.id = c.account_id WHERE c.lesson_id = $1${visibility} ORDER BY c.created_at`, params
    )
    res.json({ comments: rows })
  } catch (error) { next(error) }
})

router.post("/lessons/:slug/comments", requireLogin, async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug), body = cleanText(req.body?.body, 2000), parentId = req.body?.parentId ? Number(req.body.parentId) : null
    if (!lesson || !body) return res.status(400).json({ error: "Nội dung trao đổi là bắt buộc." })
    if (parentId) {
      const { rows } = await pool.query("SELECT id, parent_id FROM lesson_comments WHERE id = $1 AND lesson_id = $2 AND status = 'visible'", [parentId, lesson.id])
      if (!rows[0] || rows[0].parent_id) return res.status(400).json({ error: "Chỉ hỗ trợ một cấp trả lời." })
    }
    const { rows } = await pool.query(
      `INSERT INTO lesson_comments (lesson_id, account_id, parent_id, body) VALUES ($1,$2,$3,$4)
       RETURNING id, parent_id, body, status, account_id, created_at, updated_at`, [lesson.id, req.session.user.id, parentId, body]
    )
    res.status(201).json({ comment: { ...rows[0], display_name: req.session.user.displayName } })
  } catch (error) { next(error) }
})

router.put("/comments/:id", requireLogin, async (req, res, next) => {
  try {
    const body = cleanText(req.body?.body, 2000)
    if (!body) return res.status(400).json({ error: "Nội dung trao đổi là bắt buộc." })
    const { rows } = await pool.query("UPDATE lesson_comments SET body = $1, updated_at = NOW() WHERE id = $2 AND account_id = $3 AND status = 'visible' RETURNING id, body, updated_at", [body, req.params.id, req.session.user.id])
    if (!rows[0]) return res.status(404).json({ error: "Không thể sửa bình luận này." })
    res.json({ comment: rows[0] })
  } catch (error) { next(error) }
})

router.delete("/comments/:id", requireLogin, async (req, res, next) => {
  try {
    const { rowCount } = await pool.query("UPDATE lesson_comments SET body = '', status = 'deleted', updated_at = NOW() WHERE id = $1 AND account_id = $2 AND status = 'visible'", [req.params.id, req.session.user.id])
    if (!rowCount) return res.status(404).json({ error: "Không thể xóa bình luận này." })
    res.status(204).end()
  } catch (error) { next(error) }
})

router.get("/lessons/:slug/writing-activity", requireLogin, async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows: activities } = await pool.query("SELECT * FROM lesson_writing_activities WHERE lesson_id = $1 AND is_active = TRUE", [lesson.id])
    const activity = activities[0]
    if (!activity) return res.status(404).json({ error: "Bài học chưa có hoạt động chỉnh sửa." })
    if (req.session.user.role === "teacher") return res.json({ activity, draft: null, cards: [] })
    const { rows: drafts } = await pool.query("SELECT * FROM lesson_writing_drafts WHERE activity_id = $1 AND student_id = $2", [activity.id, req.session.user.id])
    const draft = drafts[0] || null
    const { rows: cards } = draft ? await pool.query("SELECT * FROM lesson_writing_cards WHERE draft_id = $1 ORDER BY created_at", [draft.id]) : { rows: [] }
    res.json({ activity, draft, cards })
  } catch (error) { next(error) }
})

router.put("/lessons/:slug/writing-activity/draft", requireRole(["student"]), async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows: activities } = await pool.query("SELECT * FROM lesson_writing_activities WHERE lesson_id = $1 AND is_active = TRUE", [lesson.id])
    if (!activities[0]) return res.status(404).json({ error: "Hoạt động không khả dụng." })
    const beforeText = String(req.body?.beforeText || "").slice(0, 20000), afterText = String(req.body?.afterText || "").slice(0, 20000), revisionNote = String(req.body?.revisionNote || "").slice(0, 2000)
    const { rows } = await pool.query("INSERT INTO lesson_writing_drafts (activity_id, student_id, before_text, after_text, revision_note) VALUES ($1,$2,$3,$4,$5) ON CONFLICT (activity_id, student_id) DO UPDATE SET before_text = EXCLUDED.before_text, after_text = EXCLUDED.after_text, revision_note = EXCLUDED.revision_note, updated_at = NOW() RETURNING *", [activities[0].id, req.session.user.id, beforeText, afterText, revisionNote])
    res.json({ draft: rows[0] })
  } catch (error) { next(error) }
})

router.post("/lessons/:slug/writing-activity/cards", requireRole(["student"]), async (req, res, next) => {
  try {
    const lesson = await accessibleLesson(req, req.params.slug), step = req.body?.step, positionNote = String(req.body?.positionNote || "").trim().slice(0, 500), issueNote = String(req.body?.issueNote || "").trim().slice(0, 2000), suggestion = String(req.body?.suggestion || "").trim().slice(0, 2000)
    if (!lesson || !["red", "yellow", "blue", "green"].includes(step) || !positionNote || !issueNote || !suggestion) return res.status(400).json({ error: "Thẻ góp ý cần đủ vị trí, vấn đề và hướng chỉnh sửa." })
    const { rows: activities } = await pool.query("SELECT id FROM lesson_writing_activities WHERE lesson_id = $1 AND is_active = TRUE", [lesson.id])
    const { rows: drafts } = await pool.query("SELECT id FROM lesson_writing_drafts WHERE activity_id = $1 AND student_id = $2", [activities[0]?.id, req.session.user.id])
    if (!drafts[0]) return res.status(400).json({ error: "Hãy lưu bản thảo trước khi tạo thẻ góp ý." })
    const { rows } = await pool.query("INSERT INTO lesson_writing_cards (draft_id, step, position_note, issue_note, suggestion) VALUES ($1,$2,$3,$4,$5) RETURNING *", [drafts[0].id, step, positionNote, issueNote, suggestion])
    res.status(201).json({ card: rows[0] })
  } catch (error) { next(error) }
})

router.put("/writing-cards/:id/accept", requireRole(["student"]), async (req, res, next) => {
  try { const { rows } = await pool.query("UPDATE lesson_writing_cards c SET accepted_at = CASE WHEN accepted_at IS NULL THEN NOW() ELSE NULL END, updated_at = NOW() FROM lesson_writing_drafts d WHERE c.id = $1 AND c.draft_id = d.id AND d.student_id = $2 RETURNING c.*", [req.params.id, req.session.user.id]); if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy thẻ góp ý." }); res.json({ card: rows[0] }) } catch (error) { next(error) }
})

router.get("/resources/:id/download", requireLogin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT r.*, l.status, l.visibility, l.grade FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id JOIN lessons l ON l.id = COALESCE(r.lesson_id, rl.lesson_id) WHERE r.id = $1 AND r.archived_at IS NULL`,
      [req.params.id]
    )
    let resource = null
    for (const candidate of rows) if (candidate.kind === "file" && await userCanAccessLesson(learnerViewUser(req.session.user), candidate)) { resource = candidate; break }
    if (!resource || resource.kind !== "file" || !(await userCanAccessLesson(learnerViewUser(req.session.user), resource))) return res.status(404).json({ error: "Không tìm thấy học liệu." })
    const filepath = path.join(uploadsDir, resource.storage_filename)
    try {
      await fs.promises.access(filepath, fs.constants.R_OK)
    } catch (error) {
      if (error.code === "ENOENT") return res.status(404).json({ error: "Tệp học liệu không còn trên máy chủ." })
      throw error
    }
    return res.download(filepath, normalizeOriginalFilename(resource.original_filename))
  } catch (error) { return next(error) }
})

router.use("/teacher", requireRole(["teacher"]))

router.get("/teacher/knowledge-maps", async (_req, res, next) => {
  try {
    if (!(await moduleFeatureEnabled("knowledgeMaps"))) return res.status(404).json({ error: "Phân hệ đang tắt." })
    await ensureMissingKnowledgeMaps()
    const { rows } = await pool.query(
      `SELECT l.id, l.slug, l.title, l.summary, l.grade, l.status,
        ${lessonCategoryAggregates}
        (m.lesson_id IS NOT NULL) AS has_map
       FROM lessons l LEFT JOIN lesson_knowledge_maps m ON m.lesson_id = l.id
       WHERE l.status <> 'archived' ORDER BY l.updated_at DESC`
    )
    res.json({ lessons: rows })
  } catch (error) { next(error) }
})

router.get("/teacher/lessons/:slug/knowledge-map", async (req, res, next) => {
  try {
    if (!(await moduleFeatureEnabled("knowledgeMaps"))) return res.status(404).json({ error: "Phân hệ đang tắt." })
    const lesson = await fetchLesson("l.slug = $1", req.params.slug)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    await ensureKnowledgeMap(lesson)
    const { rows } = await pool.query(
      "SELECT nodes, edges, generated_at, updated_at FROM lesson_knowledge_maps WHERE lesson_id = $1",
      [lesson.id]
    )
    res.json({ map: rows[0], lesson: { id: lesson.id, slug: lesson.slug, title: lesson.title } })
  } catch (error) { next(error) }
})

router.put("/teacher/lessons/:id/knowledge-map", async (req, res, next) => {
  try {
    if (!(await moduleFeatureEnabled("knowledgeMaps"))) return res.status(404).json({ error: "Phân hệ đang tắt." })
    const lesson = await fetchLesson("l.id = $1", req.params.id)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const map = validateKnowledgeMap(req.body)
    const { rows } = await pool.query(
      `INSERT INTO lesson_knowledge_maps (lesson_id, nodes, edges, updated_by)
       VALUES ($1, $2::jsonb, $3::jsonb, $4)
       ON CONFLICT (lesson_id) DO UPDATE SET nodes = EXCLUDED.nodes, edges = EXCLUDED.edges,
         updated_at = NOW(), updated_by = EXCLUDED.updated_by
       RETURNING nodes, edges, generated_at, updated_at`,
      [lesson.id, JSON.stringify(map.nodes), JSON.stringify(map.edges), req.session.user.id]
    )
    res.json({ map: rows[0] })
  } catch (error) {
    if (error.message?.includes("Sơ đồ") || error.message?.includes("Nút") || error.message?.includes("Liên kết")) return res.status(400).json({ error: error.message })
    next(error)
  }
})

router.put("/teacher/lessons/:id/writing-activity", async (req, res, next) => {
  try {
    const instructions = String(req.body?.instructions || "").slice(0, 4000), isActive = req.body?.isActive !== false
    const { rows } = await pool.query("INSERT INTO lesson_writing_activities (lesson_id, instructions, is_active, created_by) VALUES ($1,$2,$3,$4) ON CONFLICT (lesson_id) DO UPDATE SET instructions = EXCLUDED.instructions, is_active = EXCLUDED.is_active, updated_at = NOW() RETURNING *", [req.params.id, instructions, isActive, req.session.user.id])
    res.json({ activity: rows[0] })
  } catch (error) { next(error) }
})

router.get("/teacher/lessons/:id/writing-drafts", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT d.*, a.display_name FROM lesson_writing_drafts d JOIN accounts a ON a.id = d.student_id JOIN lesson_writing_activities w ON w.id = d.activity_id WHERE w.lesson_id = $1 ORDER BY d.updated_at DESC", [req.params.id])
    res.json({ drafts: rows })
  } catch (error) { next(error) }
})

router.get("/teacher/lessons/:id/progress", async (req, res, next) => {
  try {
    const { rows: objectives } = await pool.query(
      `SELECT o.id, o.body, o.sort_order, COUNT(p.student_id)::int AS completed_count
       FROM lesson_objectives o LEFT JOIN lesson_objective_progress p ON p.objective_id = o.id
       WHERE o.lesson_id = $1 GROUP BY o.id ORDER BY o.sort_order`, [req.params.id]
    )
    const { rows: learners } = await pool.query(
      `SELECT COUNT(DISTINCT p.student_id)::int AS started_count,
       COUNT(DISTINCT CASE WHEN completed.objective_count = total.objective_count AND total.objective_count > 0 THEN completed.student_id END)::int AS completed_count
       FROM lesson_objective_progress p
       CROSS JOIN (SELECT COUNT(*)::int AS objective_count FROM lesson_objectives WHERE lesson_id = $1) total
       LEFT JOIN LATERAL (SELECT student_id, COUNT(*)::int AS objective_count FROM lesson_objective_progress WHERE objective_id IN (SELECT id FROM lesson_objectives WHERE lesson_id = $1) GROUP BY student_id) completed ON completed.student_id = p.student_id`, [req.params.id]
    )
    res.json({ objectives, summary: learners[0] || { started_count: 0, completed_count: 0 } })
  } catch (error) { next(error) }
})

router.put("/teacher/comments/:id/status", async (req, res, next) => {
  try {
    const status = req.body?.status
    if (!["visible", "hidden"].includes(status)) return res.status(400).json({ error: "Trạng thái không hợp lệ." })
    const { rowCount } = await pool.query("UPDATE lesson_comments SET status = $1, updated_at = NOW() WHERE id = $2 AND status <> 'deleted'", [status, req.params.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy bình luận." })
    res.status(204).end()
  } catch (error) { next(error) }
})

router.get("/teacher/lessons", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
       `SELECT l.*, ${lessonCategoryAggregates} g.name AS group_name, t.name AS topic_name, a.display_name AS author_name,
        (SELECT COUNT(DISTINCT r.id) FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id WHERE (r.lesson_id = l.id OR rl.lesson_id = l.id) AND r.archived_at IS NULL) AS resource_count
       FROM lessons l LEFT JOIN learning_categories g ON g.id = l.group_id LEFT JOIN learning_categories t ON t.id = l.topic_id
       LEFT JOIN accounts a ON a.id = l.created_by ORDER BY l.updated_at DESC`
    )
    res.json({ lessons: rows.map((row) => lessonDto(row)) })
  } catch (error) { next(error) }
})

router.get("/teacher/lessons/:id", async (req, res, next) => {
  try {
    const lesson = await fetchLesson("l.id = $1", req.params.id)
    if (!lesson) return res.status(404).json({ error: "Không tìm thấy bài học." })
    const { rows: resources } = await pool.query("SELECT DISTINCT r.id, r.title, r.description, r.kind, r.original_filename, r.external_url, r.created_at FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id WHERE (r.lesson_id = $1 OR rl.lesson_id = $1) AND r.archived_at IS NULL ORDER BY r.created_at", [lesson.id])
    const { rows: scopes } = await pool.query("SELECT class_id FROM lesson_class_scopes WHERE lesson_id = $1", [lesson.id])
    res.json({ lesson: { ...lessonDto(lesson, true), classIds: scopes.map((item) => item.class_id), resources: resources.map(resourceFilenameDto) } })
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

router.post("/teacher/lessons/:id/cover", parseCoverUpload, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ error: "Chọn ảnh JPG, PNG hoặc WebP dung lượng tối đa 8 MB." })
  try {
    const previous = await pool.query("SELECT cover_image FROM lessons WHERE id = $1", [req.params.id])
    if (!previous.rows[0]) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: "Không tìm thấy bài học." }) }
    const { rows } = await pool.query("UPDATE lessons SET cover_image = $1, updated_by = $2, updated_at = NOW() WHERE id = $3 RETURNING cover_image, slug", [req.file.filename, req.session.user.id, req.params.id])
    if (!rows[0]) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: "Không tìm thấy bài học." }) }
    if (previous.rows[0].cover_image) {
      const previousPath = path.join(uploadsDir, path.basename(previous.rows[0].cover_image))
      if (fs.existsSync(previousPath)) fs.unlinkSync(previousPath)
    }
    return res.json({ coverUrl: `/api/learning/lessons/${rows[0].slug}/cover` })
  } catch (error) {
    if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path)
    return next(error)
  }
})

router.delete("/teacher/lessons/:id/cover", async (req, res, next) => {
  try {
    const previous = await pool.query("SELECT cover_image FROM lessons WHERE id = $1", [req.params.id])
    if (!previous.rows[0]) return res.status(404).json({ error: "Không tìm thấy bài học." })
    await pool.query("UPDATE lessons SET cover_image = NULL, updated_by = $1, updated_at = NOW() WHERE id = $2", [req.session.user.id, req.params.id])
    if (previous.rows[0].cover_image) {
      const filepath = path.join(uploadsDir, path.basename(previous.rows[0].cover_image))
      if (fs.existsSync(filepath)) fs.unlinkSync(filepath)
    }
    return res.status(204).end()
  } catch (error) { return next(error) }
})

router.post("/teacher/lessons/:id/archive", async (req, res, next) => {
  try {
    const { rowCount } = await pool.query("UPDATE lessons SET status = 'archived', updated_by = $1, updated_at = NOW() WHERE id = $2", [req.session.user.id, req.params.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy bài học." })
    return res.status(204).end()
  } catch (error) { return next(error) }
})

router.post("/teacher/lessons/:id/restore", async (req, res, next) => {
  try { const { rowCount } = await pool.query("UPDATE lessons SET status = 'draft', updated_by = $1, updated_at = NOW() WHERE id = $2 AND status = 'archived'", [req.session.user.id, req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy bài học đã lưu trữ." }); res.status(204).end() } catch (error) { next(error) }
})

router.delete("/teacher/lessons/:id", async (req, res, next) => {
  try { const { rowCount } = await pool.query("DELETE FROM lessons WHERE id = $1", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy bài học." }); res.status(204).end() } catch (error) { next(error) }
})

router.post("/teacher/lessons/:id/resources/file", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: "Chỉ chấp nhận PDF, DOCX, PPTX hoặc ảnh dưới 512 MB." })
    const { rowCount } = await pool.query("SELECT 1 FROM lessons WHERE id = $1", [req.params.id])
    if (!rowCount) { fs.unlinkSync(req.file.path); return res.status(404).json({ error: "Không tìm thấy bài học." }) }
    const originalFilename = normalizeOriginalFilename(req.file.originalname)
    const title = String(req.body.title || originalFilename).trim()
    const { rows } = await pool.query(
      `INSERT INTO resources (lesson_id, title, description, kind, original_filename, storage_filename, mime_type, size_bytes, created_by)
       VALUES ($1,$2,$3,'file',$4,$5,$6,$7,$8) RETURNING id, title, original_filename`,
      [req.params.id, title, String(req.body.description || ""), originalFilename, req.file.filename, req.file.mimetype, req.file.size, req.session.user.id]
    )
    await pool.query("INSERT INTO resource_lessons (resource_id, lesson_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [rows[0].id, req.params.id])
    return res.status(201).json({ resource: resourceFilenameDto(rows[0]) })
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
    await pool.query("INSERT INTO resource_lessons (resource_id, lesson_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [rows[0].id, req.params.id])
    return res.status(201).json({ resource: rows[0] })
  } catch (error) { return next(error) }
})

router.get("/teacher/resources", async (req, res, next) => {
  try {
    const archived = req.query.archived === "true"
    const { rows } = await pool.query(`SELECT r.*, COALESCE(json_agg(json_build_object('id', l.id, 'slug', l.slug, 'title', l.title, 'grade', l.grade, 'group', g.name)) FILTER (WHERE l.id IS NOT NULL), '[]') AS lessons FROM resources r LEFT JOIN resource_lessons rl ON rl.resource_id = r.id LEFT JOIN lessons l ON l.id = rl.lesson_id LEFT JOIN learning_categories g ON g.id = l.group_id WHERE r.archived_at IS ${archived ? "NOT NULL" : "NULL"} GROUP BY r.id ORDER BY r.created_at DESC`)
    res.json({ resources: rows.map((resource) => ({ ...resourceFilenameDto(resource), lessons: resource.lessons.map((lesson) => ({ ...lesson, group: lesson.group })) })) })
  } catch (error) { next(error) }
})

router.post("/teacher/resources/link", async (req, res, next) => {
  try { const { title, description = "", url } = req.body || {}; if (!String(title || "").trim() || !/^https?:\/\//.test(url || "")) return res.status(400).json({ error: "Tên và đường dẫn hợp lệ là bắt buộc." }); const { rows } = await pool.query("INSERT INTO resources (lesson_id, title, description, kind, external_url, created_by) VALUES (NULL,$1,$2,'link',$3,$4) RETURNING *", [title.trim(), description, url, req.session.user.id]); res.status(201).json({ resource: rows[0] }) } catch (error) { next(error) }
})

router.post("/teacher/resources/file", upload.single("file"), async (req, res, next) => {
  try { if (!req.file) return res.status(400).json({ error: "Cần chọn file học liệu." }); const originalFilename = normalizeOriginalFilename(req.file.originalname); const { rows } = await pool.query("INSERT INTO resources (lesson_id, title, description, kind, original_filename, storage_filename, mime_type, size_bytes, created_by) VALUES (NULL,$1,$2,'file',$3,$4,$5,$6,$7) RETURNING *", [String(req.body.title || originalFilename).trim(), String(req.body.description || ""), originalFilename, req.file.filename, req.file.mimetype, req.file.size, req.session.user.id]); res.status(201).json({ resource: resourceFilenameDto(rows[0]) }) } catch (error) { if (req.file?.path) fs.unlink(req.file.path, () => {}); next(error) }
})

router.delete("/teacher/resources/:id", async (req, res, next) => {
  try { const { rows } = await pool.query("DELETE FROM resources WHERE id = $1 RETURNING storage_filename", [req.params.id]); if (!rows[0]) return res.status(404).json({ error: "Không tìm thấy học liệu." }); if (rows[0].storage_filename) fs.unlink(path.join(uploadsDir, rows[0].storage_filename), () => {}); res.status(204).end() } catch (error) { next(error) }
})

router.post("/teacher/resources/:id/archive", async (req, res, next) => {
  try { const { rowCount } = await pool.query("UPDATE resources SET archived_at = NOW() WHERE id = $1 AND archived_at IS NULL", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy học liệu đang hoạt động." }); res.status(204).end() } catch (error) { next(error) }
})
router.post("/teacher/resources/:id/restore", async (req, res, next) => {
  try { const { rowCount } = await pool.query("UPDATE resources SET archived_at = NULL WHERE id = $1 AND archived_at IS NOT NULL", [req.params.id]); if (!rowCount) return res.status(404).json({ error: "Không tìm thấy học liệu đã lưu trữ." }); res.status(204).end() } catch (error) { next(error) }
})
router.delete("/teacher/resources/:id/hard", async (req, res, next) => {
  try { const { rows } = await pool.query("DELETE FROM resources WHERE id = $1 AND archived_at IS NOT NULL RETURNING storage_filename", [req.params.id]); if (!rows[0]) return res.status(409).json({ error: "Chỉ có thể xóa vĩnh viễn học liệu đã lưu trữ." }); if (rows[0].storage_filename) fs.unlink(path.join(uploadsDir, rows[0].storage_filename), () => {}); res.status(204).end() } catch (error) { next(error) }
})
router.post("/teacher/resources/:id/lessons", async (req, res, next) => {
  try { await pool.query("INSERT INTO resource_lessons (resource_id, lesson_id) VALUES ($1,$2) ON CONFLICT DO NOTHING", [req.params.id, req.body?.lessonId]); res.status(204).end() } catch (error) { next(error) }
})
router.delete("/teacher/resources/:id/lessons/:lessonId", async (req, res, next) => {
  try { await pool.query("DELETE FROM resource_lessons WHERE resource_id = $1 AND lesson_id = $2", [req.params.id, req.params.lessonId]); res.status(204).end() } catch (error) { next(error) }
})

router.get("/teacher/categories", async (req, res, next) => {
  try { const archived = req.query.archived === "true"; const { rows } = await pool.query(`SELECT id, kind, name, archived_at FROM learning_categories WHERE archived_at IS ${archived ? "NOT NULL" : "NULL"} ORDER BY kind, name`); res.json({ categories: rows }) } catch (error) { next(error) }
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
router.post("/teacher/categories/:id/archive", async (req, res, next) => { try { await pool.query("UPDATE learning_categories SET archived_at = NOW(), updated_at = NOW() WHERE id = $1", [req.params.id]); res.status(204).end() } catch (error) { next(error) } })
router.post("/teacher/categories/:id/restore", async (req, res, next) => { try { await pool.query("UPDATE learning_categories SET archived_at = NULL, updated_at = NOW() WHERE id = $1", [req.params.id]); res.status(204).end() } catch (error) { next(error) } })
router.delete("/teacher/categories/:id/hard", async (req, res, next) => { try { const { rowCount } = await pool.query("DELETE FROM learning_categories WHERE id = $1 AND archived_at IS NOT NULL", [req.params.id]); if (!rowCount) return res.status(409).json({ error: "Chỉ có thể xóa vĩnh viễn danh mục đã lưu trữ." }); res.status(204).end() } catch (error) { next(error) } })

router.get("/teacher/classes", async (_req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT c.*, COUNT(e.student_id)::int AS student_count FROM classes c LEFT JOIN enrollments e ON e.class_id = c.id GROUP BY c.id ORDER BY c.grade, c.name")
    res.json({ classes: rows })
  } catch (error) { next(error) }
})

function classInput(body) {
  const name = typeof body?.name === "string" ? body.name.trim() : ""
  const grade = Number(body?.grade)
  if (!name || name.length > 100 || !Number.isInteger(grade) || grade < 6 || grade > 9) return null
  return { name, grade }
}

router.post("/teacher/classes", async (req, res, next) => {
  try {
    const input = classInput(req.body)
    if (!input) return res.status(400).json({ error: "Cần tên lớp tối đa 100 ký tự và khối từ 6 đến 9." })
    const { rows } = await pool.query("INSERT INTO classes (name, grade, created_by) VALUES ($1,$2,$3) RETURNING *", [input.name, input.grade, req.session.user.id])
    res.status(201).json({ class: rows[0] })
  } catch (error) { if (error.code === "23505") return res.status(409).json({ error: "Tên lớp đã tồn tại." }); next(error) }
})

router.put("/teacher/classes/:id", async (req, res, next) => {
  try {
    const input = classInput(req.body)
    const classId = Number(req.params.id)
    if (!input || !Number.isSafeInteger(classId) || classId < 1) return res.status(400).json({ error: "Thông tin lớp không hợp lệ." })
    const { rows } = await pool.query(
      `UPDATE classes c SET name = $1, grade = $2, updated_at = NOW()
       WHERE c.id = $3 AND (c.grade = $2 OR (
         NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id)
         AND NOT EXISTS (SELECT 1 FROM lesson_class_scopes s WHERE s.class_id = c.id)
         AND NOT EXISTS (SELECT 1 FROM solution_topic_classes s WHERE s.class_id = c.id)
       )) RETURNING c.*`,
      [input.name, input.grade, classId]
    )
    if (rows[0]) return res.json({ class: rows[0] })
    const { rowCount } = await pool.query("SELECT 1 FROM classes WHERE id = $1", [classId])
    return res.status(rowCount ? 409 : 404).json({ error: rowCount ? "Không thể đổi khối của lớp đang có học sinh hoặc đang giới hạn nội dung." : "Không tìm thấy lớp." })
  } catch (error) { if (error.code === "23505") return res.status(409).json({ error: "Tên lớp đã tồn tại." }); next(error) }
})

router.delete("/teacher/classes/:id", async (req, res, next) => {
  try {
    const classId = Number(req.params.id)
    if (!Number.isSafeInteger(classId) || classId < 1) return res.status(400).json({ error: "Lớp không hợp lệ." })
    const { rowCount } = await pool.query(
      `DELETE FROM classes c WHERE c.id = $1
       AND NOT EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM lesson_class_scopes s WHERE s.class_id = c.id)
       AND NOT EXISTS (SELECT 1 FROM solution_topic_classes s WHERE s.class_id = c.id)`,
      [classId]
    )
    if (rowCount) return res.status(204).end()
    const existing = await pool.query("SELECT 1 FROM classes WHERE id = $1", [classId])
    return res.status(existing.rowCount ? 409 : 404).json({ error: existing.rowCount ? "Chỉ có thể xóa lớp trống và không được dùng để giới hạn nội dung." : "Không tìm thấy lớp." })
  } catch (error) { next(error) }
})

router.get("/teacher/accounts", async (req, res, next) => {
  try {
    const { status, q = "" } = req.query
    const params = []
    let where = "WHERE role = 'student'"
    if (status) { params.push(status); where += " AND status = $1" }
    if (String(q).trim()) { params.push(`%${String(q).trim()}%`); where += ` AND (username ILIKE $${params.length} OR display_name ILIKE $${params.length})` }
    const { rows } = await pool.query(`SELECT a.id, a.username, a.display_name, a.status, a.is_active, a.created_at, c.id AS class_id, c.name AS class_name FROM accounts a LEFT JOIN enrollments e ON e.student_id = a.id LEFT JOIN classes c ON c.id = e.class_id ${where.replace("WHERE role", "WHERE a.role")} ORDER BY a.created_at DESC`, params)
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

function studentInput(body, passwordRequired) {
  const displayName = String(body?.displayName || "").trim()
  const username = String(body?.username || "").trim()
  const password = String(body?.password || "")
  const classId = Number(body?.classId)
  const status = String(body?.status || "approved")
  if (!displayName || !/^[a-zA-Z0-9._-]{3,64}$/.test(username) || !Number.isInteger(classId) || !["pending", "approved", "rejected"].includes(status) || (passwordRequired && password.length < 8) || (!passwordRequired && password && password.length < 8)) {
    throw new Error("Thông tin học sinh không hợp lệ.")
  }
  return { displayName, username, password, classId, status }
}

async function studentDto(client, id) {
  const { rows } = await client.query(
    `SELECT a.id, a.username, a.display_name, a.status, a.is_active, a.created_at,
      c.id AS class_id, c.name AS class_name
     FROM accounts a LEFT JOIN enrollments e ON e.student_id = a.id
     LEFT JOIN classes c ON c.id = e.class_id WHERE a.id = $1`,
    [id]
  )
  return rows[0]
}

router.post("/teacher/students", async (req, res, next) => {
  const client = await pool.connect()
  try {
    const input = studentInput(req.body, true)
    const { rows: classRows } = await client.query("SELECT id FROM classes WHERE id = $1", [input.classId])
    if (!classRows[0]) return res.status(400).json({ error: "Không tìm thấy lớp học." })
    await client.query("BEGIN")
    const hash = await bcrypt.hash(input.password, 12)
    const { rows } = await client.query("INSERT INTO accounts (username, password_hash, display_name, role, status) VALUES ($1,$2,$3,'student',$4) RETURNING id", [input.username, hash, input.displayName, input.status])
    await client.query("INSERT INTO enrollments (student_id, class_id) VALUES ($1,$2)", [rows[0].id, input.classId])
    const account = await studentDto(client, rows[0].id)
    await client.query("COMMIT")
    res.status(201).json({ account })
  } catch (error) {
    await client.query("ROLLBACK")
    if (error.code === "23505") return res.status(409).json({ error: "Tên đăng nhập đã tồn tại." })
    res.status(400).json({ error: error.message || "Không thể tạo học sinh." })
  } finally { client.release() }
})

router.put("/teacher/students/:id", async (req, res, next) => {
  const client = await pool.connect()
  try {
    const input = studentInput(req.body, false)
    const studentId = Number(req.params.id)
    const { rows: classRows } = await client.query("SELECT id FROM classes WHERE id = $1", [input.classId])
    if (!classRows[0]) return res.status(400).json({ error: "Không tìm thấy lớp học." })
    await client.query("BEGIN")
    const fields = input.password ? ", password_hash = $5" : ""
    const values = input.password
      ? [input.username, input.displayName, input.status, studentId, await bcrypt.hash(input.password, 12)]
      : [input.username, input.displayName, input.status, studentId]
    const { rowCount } = await client.query(`UPDATE accounts SET username = $1, display_name = $2, status = $3, updated_at = NOW()${fields} WHERE id = $4 AND role = 'student'`, values)
    if (!rowCount) throw new Error("Không tìm thấy học sinh.")
    await client.query("DELETE FROM enrollments WHERE student_id = $1", [studentId])
    await client.query("INSERT INTO enrollments (student_id, class_id) VALUES ($1,$2)", [studentId, input.classId])
    const account = await studentDto(client, studentId)
    await client.query("COMMIT")
    res.json({ account })
  } catch (error) {
    await client.query("ROLLBACK")
    if (error.code === "23505") return res.status(409).json({ error: "Tên đăng nhập đã tồn tại." })
    res.status(400).json({ error: error.message || "Không thể cập nhật học sinh." })
  } finally { client.release() }
})

router.delete("/teacher/students/:id", async (req, res, next) => {
  try {
    const { rowCount } = await pool.query("DELETE FROM accounts WHERE id = $1 AND role = 'student'", [req.params.id])
    if (!rowCount) return res.status(404).json({ error: "Không tìm thấy học sinh." })
    res.status(204).end()
  } catch (error) { next(error) }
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

router.get("/teacher/settings/features", async (_req, res, next) => {
  try { res.json({ features: await getModuleFeatures() }) } catch (error) { next(error) }
})

router.put("/teacher/settings/features", async (req, res, next) => {
  try {
    const key = String(req.body?.key || "")
    const enabled = req.body?.enabled
    if (!moduleFeatureKeys.has(key) || typeof enabled !== "boolean") return res.status(400).json({ error: "Cấu hình phân hệ không hợp lệ." })
    const features = await getModuleFeatures()
    features[key] = enabled
    await pool.query(
      `INSERT INTO system_settings (key, value, updated_by)
       VALUES ('learning_modules_enabled', $1::jsonb, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW(), updated_by = EXCLUDED.updated_by`,
      [JSON.stringify(features), req.session.user.id]
    )
    res.json({ features })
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
  if (error instanceof multer.MulterError) return res.status(400).json({ error: "Tệp không hợp lệ hoặc vượt quá 512 MB." })
  return res.status(400).json({ error: "Không thể xử lý tệp đã tải lên." })
})

module.exports = router
