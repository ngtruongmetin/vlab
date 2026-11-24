const fs = require("fs/promises")
const path = require("path")
const bcrypt = require("bcrypt")
const { pool } = require("../config/database")
const env = require("../config/env")

async function initializeDatabase() {
  const schemaPath = path.join(__dirname, "../sql/schema.postgresql.sql")
  await pool.query(await fs.readFile(schemaPath, "utf8"))

  const passwordHash = await bcrypt.hash(env.seedTeacher.password, 12)
  await pool.query(
    `INSERT INTO accounts (username, password_hash, display_name, role)
     SELECT $1, $2, $3, 'teacher'
     WHERE NOT EXISTS (SELECT 1 FROM accounts)
     ON CONFLICT (username) DO NOTHING`,
    [env.seedTeacher.username, passwordHash, env.seedTeacher.displayName]
  )

  await pool.query(
    `INSERT INTO system_settings (key, value)
     VALUES ('student_registration_requires_approval', 'true'::jsonb)
     ON CONFLICT (key) DO NOTHING`
  )

  await pool.query(
    `INSERT INTO system_settings (key, value)
     VALUES ('learning_modules_enabled', '{"writingWorkshop":true,"playground":true,"knowledgeMaps":true}'::jsonb)
     ON CONFLICT (key) DO NOTHING`
  )

  const groups = [
    "Đọc hiểu văn bản",
    "Tiếng Việt",
    "Viết",
    "Nghị luận xã hội",
    "Nghị luận văn học",
    "Kiến thức văn học",
  ]
  for (const name of groups) {
    await pool.query(
      `INSERT INTO learning_categories (kind, name) VALUES ('group', $1)
       ON CONFLICT (kind, name) DO NOTHING`,
      [name]
    )
  }

  const { rows: teacherRows } = await pool.query("SELECT id FROM accounts WHERE username = $1", [env.seedTeacher.username])
  const teacherId = teacherRows[0]?.id
  if (!teacherId) return
  const samples = [
    { code: "HGP-MAU-01", title: "Tạo khoảng yên trong giờ tự học", problem: "Trong giờ tự học, một số bạn dễ mất tập trung vì trò chuyện hoặc dùng thiết bị không đúng mục đích.", evidence: "Quan sát trong các giờ tự học cho thấy khi lớp có quy ước rõ, thời gian làm bài tập trung hơn.", perspectives: "Thiết bị vẫn hữu ích khi tra cứu học liệu. Điều cần thống nhất là thời điểm và mục đích sử dụng.", solution: "Cùng xây dựng quy ước ba tín hiệu: thời gian tự học, thời gian hỏi bạn và thời gian tra cứu có nhiệm vụ.", steps: "1. Lớp thảo luận quy ước.\n2. Thử nghiệm trong một tuần.\n3. Ghi nhận điều cần điều chỉnh.", followUp: "So sánh mức độ hoàn thành bài tập sau một tuần.", avoid: "Không nêu tên hoặc phê bình cá nhân.", source: "Gợi ý sinh hoạt lớp", categories: ["listen", "idea"] },
    { code: "HGP-MAU-02", title: "Ứng xử khi có ý kiến trái chiều trong nhóm", problem: "Khi làm việc nhóm, ý kiến khác nhau đôi khi bị xem là phản đối cá nhân.", evidence: "Nhiều mâu thuẫn xuất phát từ việc ngắt lời hoặc kết luận khi chưa nghe hết ý.", perspectives: "Có bạn muốn nhanh để kịp thời gian; có bạn cần thêm thời gian giải thích lí do.", solution: "Dùng lượt nói ngắn, nhắc lại ý bạn trước khi phản hồi và thống nhất tiêu chí chọn phương án.", steps: "1. Mỗi bạn nêu ý trong một phút.\n2. Thư kí ghi tiêu chí.\n3. Chọn phương án theo tiêu chí chung.", followUp: "Nhóm tự đánh giá sau mỗi hoạt động.", avoid: "Không gán nhãn hoặc công kích bạn.", source: "Kĩ năng làm việc nhóm", categories: ["perspective", "idea"] },
    { code: "HGP-MAU-03", title: "Giảm rác nhựa sau giờ ra chơi", problem: "Một số khu vực sân trường còn nhiều chai nhựa và bao bì sau giờ ra chơi.", evidence: "Quan sát theo tuần cho thấy thùng phân loại chưa được dùng thống nhất.", perspectives: "Học sinh cần tiện lợi; nhà trường cần giữ không gian sạch và giảm rác khó phân hủy.", solution: "Thử nghiệm điểm đổi chai nhựa lấy hạt giống hoặc lượt mượn sách, kèm biển hướng dẫn phân loại.", steps: "1. Khảo sát vị trí rác.\n2. Đặt điểm phân loại thử nghiệm.\n3. Tổng kết số lượng sau hai tuần.", followUp: "Ghi nhận số chai được phân loại đúng.", avoid: "Không đổ lỗi cho cá nhân hoặc lớp.", source: "Hoạt động môi trường học đường", categories: ["listen", "journal"] },
    { code: "HGP-MAU-04", title: "Dành thời gian đọc sách ngoài màn hình", problem: "Nhiều bạn muốn đọc thêm nhưng khó duy trì thói quen khi có quá nhiều nội dung trên màn hình.", evidence: "Việc đặt mục tiêu đọc nhỏ thường dễ duy trì hơn mục tiêu quá lớn.", perspectives: "Nội dung số tiện tra cứu; sách in tạo không gian tập trung khác.", solution: "Tổ chức mười lăm phút đọc yên lặng mỗi tuần và chia sẻ một ý đáng nhớ, không chấm điểm số trang.", steps: "1. Mỗi bạn chọn sách phù hợp.\n2. Đọc 15 phút.\n3. Chia sẻ một câu hoặc ý.", followUp: "Theo dõi số bạn tham gia tự nguyện.", avoid: "Không ép buộc sở thích đọc.", source: "Góc đọc lớp học", categories: ["featured", "idea"] },
    { code: "HGP-MAU-05", title: "Lắng nghe khi bạn đang căng thẳng vì học tập", problem: "Khi một bạn mệt mỏi vì bài vở, lời khuyên vội vàng có thể làm bạn ấy thấy không được lắng nghe.", evidence: "Một cuộc trò chuyện tôn trọng bắt đầu từ câu hỏi mở và không suy đoán thay cho người khác.", perspectives: "Bạn bè muốn giúp ngay; người đang căng thẳng đôi khi chỉ cần được lắng nghe.", solution: "Dùng ba bước: hỏi bạn muốn được lắng nghe hay cần cùng nghĩ cách; không hứa điều vượt khả năng; tìm người lớn khi cần.", steps: "1. Lắng nghe không ngắt lời.\n2. Hỏi nhu cầu hỗ trợ.\n3. Báo giáo viên hoặc người giám hộ khi có nguy cơ mất an toàn.", followUp: "Nhắc lại quy tắc trong giờ sinh hoạt.", avoid: "Không tự xử lí tình huống khẩn cấp qua website.", source: "Quy tắc hỗ trợ bạn bè an toàn", categories: ["journal", "perspective"] },
  ]
  for (const item of samples) {
    await pool.query(
      `INSERT INTO solution_entries (public_code, submitted_by, title, problem, evidence, perspectives, solution, action_steps, follow_up, avoid_note, source_note, categories, status, featured, approved_at, approved_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'approved',$13,NOW(),$2)
       ON CONFLICT (public_code) DO NOTHING`,
      [item.code, teacherId, item.title, item.problem, item.evidence, item.perspectives, item.solution, item.steps, item.followUp, item.avoid, item.source, item.categories, item.categories.includes("featured")]
    )
  }
}

module.exports = { initializeDatabase }
