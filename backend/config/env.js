const path = require("path")
const dotenv = require("dotenv")

dotenv.config({ path: path.resolve(__dirname, "../../.env") })

function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required environment variable: ${name}`)
  return value
}

module.exports = {
  port: Number(process.env.PORT || 58742),
  databaseUrl: required("DATABASE_URL"),
  sessionSecret: required("SESSION_SECRET"),
  sessionCookieSecure: process.env.SESSION_COOKIE_SECURE === "true",
  seedTeacher: {
    username: required("SEED_TEACHER_USERNAME"),
    password: required("SEED_TEACHER_PASSWORD"),
    displayName: required("SEED_TEACHER_NAME"),
  },
}
