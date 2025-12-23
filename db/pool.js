const { Pool } = require("pg");

const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "oshikatsu",
  password: "dodp88wy", // 環境に合わせて変更
  port: 5432,
});

module.exports = pool;