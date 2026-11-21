const path = require("path")
const express = require("express")
const session = require("express-session")
const connectPgSimple = require("connect-pg-simple")
const env = require("./config/env")
const { pool } = require("./config/database")
const { initializeDatabase } = require("./utils/init")
const authRoutes = require("./modules/auth/routes")
const learningRoutes = require("./modules/learning/routes")
const solutionRoutes = require("./modules/solutions/routes")

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

async function initializeWithRetry() {
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    try {
      await initializeDatabase()
      return
    } catch (error) {
      if (attempt === 12) throw error
      console.warn(`Database is not ready (attempt ${attempt}/12); retrying...`)
      await wait(Math.min(1000 * attempt, 5000))
    }
  }
}

async function start() {
  await initializeWithRetry()
  const app = express()
  app.set("trust proxy", 1)
  app.use(express.json({ limit: "1mb" }))
  app.use(
    session({
      store: new (connectPgSimple(session))({ pool, tableName: "session" }),
      name: "vlab.sid",
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      rolling: true,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: env.sessionCookieSecure,
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    })
  )
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }))
  app.use("/api/auth", authRoutes)
  app.use("/api/learning", learningRoutes)
  app.use("/api/solutions", solutionRoutes)
  app.use((req, res) => res.status(404).json({ error: `Không tìm thấy ${req.method} ${req.path}.` }))
  app.use((error, _req, res, _next) => {
    console.error(error)
    res.status(500).json({ error: "Máy chủ đang gặp sự cố." })
  })
  app.listen(env.port, () => console.log(`VLab API listening on port ${env.port}`))
}

start().catch((error) => {
  console.error("Unable to start VLab API", error)
  process.exit(1)
})
