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
     VALUES ($1, $2, $3, 'teacher')
     ON CONFLICT (username) DO NOTHING`,
    [env.seedTeacher.username, passwordHash, env.seedTeacher.displayName]
  )
}

module.exports = { initializeDatabase }
