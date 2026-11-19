const { Pool } = require("pg")
const env = require("./env")

const pool = new Pool({
  connectionString: env.databaseUrl,
  options: "-c timezone=Asia/Ho_Chi_Minh",
})

module.exports = { pool }
