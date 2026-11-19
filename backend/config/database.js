const { Pool } = require("pg")
const env = require("./env")

const pool = new Pool({
  connectionString: env.databaseUrl,
  timezone: "Asia/Ho_Chi_Minh",
})

pool.on("connect", (client) => {
  client.query("SET TIME ZONE 'Asia/Ho_Chi_Minh'")
})

module.exports = { pool }
