module.exports = (app, pool) => {
  /**
   * ===========================
   *  全期間一覧（Calendar / Home 用）
   * ===========================
   */
  app.get("/idols/:idolId/memories", async (req, res) => {
    const { idolId } = req.params;
    const { year, month } = req.query;

    try {
      let sql = `
        SELECT *
        FROM memories
        WHERE idol_id = $1
      `;
      const params = [idolId];

      // ✅ クエリで年月絞り込み（統一仕様）
      if (year) {
        params.push(year);
        sql += ` AND EXTRACT(YEAR FROM date) = $${params.length}`;
      }
      if (month) {
        params.push(month);
        sql += ` AND EXTRACT(MONTH FROM date) = $${params.length}`;
      }

      sql += ` ORDER BY date DESC, id DESC`;

      const result = await pool.query(sql, params);
      res.json(result.rows);
    } catch (err) {
      console.error("思い出一覧取得失敗:", err);
      res.status(500).json({ error: "思い出一覧取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  個別取得
   * ===========================
   */
  app.get("/idols/:idolId/memories/:memoryId", async (req, res) => {
    const { idolId, memoryId } = req.params;

    try {
      const result = await pool.query(
        `
        SELECT *
        FROM memories
        WHERE idol_id = $1 AND id = $2
        `,
        [idolId, memoryId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Memory not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("思い出取得失敗:", err);
      res.status(500).json({ error: "思い出取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  登録
   * ===========================
   */
  app.post("/idols/:idolId/memories", async (req, res) => {
    const { idolId } = req.params;
    const { title, date, content, description, image_urls, satisfaction } =
      req.body;

    try {
      const result = await pool.query(
        `
        INSERT INTO memories (idol_id, title, date, content, description, image_urls, satisfaction)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING *
        `,
        [idolId, title, date, content, description, image_urls, satisfaction]
      );

      res.json(result.rows[0]);
    } catch (err) {
      console.error("思い出登録失敗:", err);
      res.status(500).json({ error: "思い出登録に失敗しました" });
    }
  });

  /**
   * ===========================
   *  更新
   * ===========================
   */
  app.patch("/idols/:idolId/memories/:memoryId", async (req, res) => {
    const { idolId, memoryId } = req.params;
    const { title, date, content, description, image_urls, satisfaction } =
      req.body;

    try {
      const result = await pool.query(
        `
        UPDATE memories SET
          title=$1,
          date=$2,
          content=$3,
          description=$4,
          image_urls=$5,
          satisfaction=$6
        WHERE idol_id=$7 AND id=$8
        RETURNING *
        `,
        [
          title,
          date,
          content,
          description,
          image_urls,
          satisfaction,
          idolId,
          memoryId,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Memory not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("思い出更新失敗:", err);
      res.status(500).json({ error: "思い出更新に失敗しました" });
    }
  });

  /**
   * ===========================
   *  画像削除（1枚）
   * ===========================
   */
  app.delete("/idols/:idolId/memories/:memoryId/images", async (req, res) => {
    const { idolId, memoryId } = req.params;
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: "画像URLが必要です" });
    }

    try {
      const result = await pool.query(
        `SELECT image_urls FROM memories WHERE idol_id=$1 AND id=$2`,
        [idolId, memoryId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Memory not found" });
      }

      const updated = (result.rows[0].image_urls || []).filter(
        (img) => img !== url
      );

      const update = await pool.query(
        `
        UPDATE memories SET image_urls=$1
        WHERE idol_id=$2 AND id=$3
        RETURNING *
        `,
        [updated, idolId, memoryId]
      );

      res.json(update.rows[0]);
    } catch (err) {
      console.error("画像削除失敗:", err);
      res.status(500).json({ error: "画像削除に失敗しました" });
    }
  });

  /**
   * ===========================
   *  画像アップロード
   * ===========================
   */
  const multer = require("multer");
  const path = require("path");
  const fs = require("fs");

  const uploadDir = path.join(__dirname, "../uploads/memories");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, unique + path.extname(file.originalname));
    },
  });

  const upload = multer({ storage });

  app.post(
    "/idols/:idolId/memories/:memoryId/images",
    upload.array("images", 10),
    async (req, res) => {
      const { idolId, memoryId } = req.params;
      const files = req.files;

      try {
        const urls = files.map((f) => `/uploads/memories/${f.filename}`);

        const result = await pool.query(
          `
          UPDATE memories SET image_urls = COALESCE(image_urls, '{}') || $1::text[]
          WHERE idol_id=$2 AND id=$3
          RETURNING *
          `,
          [urls, idolId, memoryId]
        );

        if (result.rows.length === 0) {
          return res.status(404).json({ error: "Memory not found" });
        }

        res.json(result.rows[0]);
      } catch (err) {
        console.error("画像アップロード失敗:", err);
        res.status(500).json({ error: "画像アップロードに失敗しました" });
      }
    }
  );
};
