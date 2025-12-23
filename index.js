const express = require("express");
const cors = require("cors");
const fs = require("fs");
const yaml = require("js-yaml");
const swaggerUi = require("swagger-ui-express");
const pool = require("./db/pool");

const app = express();
app.use(cors());
app.use(express.json());

// Swagger
const swaggerDocument = yaml.load(fs.readFileSync("./swagger.yaml", "utf8"));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ルート読み込み
require("./routes/idols")(app, pool);
require("./routes/events")(app, pool);
require("./routes/expenses")(app, pool);
require("./routes/memories")(app, pool);
require("./routes/todos")(app, pool);
require("./routes/favorite_urls")(app, pool);

// サーバー起動
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`サーバー起動: http://localhost:${PORT}`);
});
