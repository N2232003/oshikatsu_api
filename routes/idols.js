const multer = require("multer");
const path = require("path");
const express = require("express");

// multer設定
const storage = multer.diskStorage({
  destination: "./uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});
const upload = multer({ storage });

module.exports = (app, pool) => {
  // ✅ 最推し切り替え
  app.patch("/idols/:id/main", async (req, res) => {
    try {
      const { id } = req.params;

      await pool.query("UPDATE idols SET is_main = false");
      const result = await pool.query(
        "UPDATE idols SET is_main = true WHERE id = $1 RETURNING *",
        [id]
      );

      if (result.rows.length === 0)
        return res
          .status(404)
          .json({ error: "対象のアイドルが見つかりません" });

      res.json({ message: "最推しを切り替えました", idol: result.rows[0] });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "最推し切り替えに失敗しました" });
    }
  });

  // ✅ ホームAPI
  app.get("/home", async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM idols WHERE is_main = true LIMIT 1"
      );

      if (result.rows.length === 0)
        return res.json({ message: "最推しがまだ設定されていません" });

      const idol = result.rows[0];
      let diffDays = null;

      if (idol.start_date) {
        const startDate = new Date(idol.start_date);
        const today = new Date();
        diffDays = Math.floor((today - startDate) / (1000 * 60 * 60 * 24));
      }

      res.json({
        idol_name: idol.name,
        group_name: idol.group_name,
        start_date: idol.start_date || null,
        days_oshi: diffDays,
        photo_url: idol.image_url || null,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "ホーム情報の取得に失敗しました" });
    }
  });

  // ✅ 画像アップロード
  app.post("/idols/:id/photo", upload.single("photo"), async (req, res) => {
    try {
      const { id } = req.params;
      const fileUrl = `http://localhost:3000/uploads/${req.file.filename}`;

      const result = await pool.query(
        "UPDATE idols SET image_url = $1 WHERE id = $2 RETURNING *",
        [fileUrl, id]
      );

      if (result.rows.length === 0)
        return res
          .status(404)
          .json({ error: "対象のアイドルが見つかりません" });

      res.json({ message: "画像を更新しました", image_url: fileUrl });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "画像アップロードに失敗しました" });
    }
  });

  // ✅ 静的ファイル配信
  app.use("/uploads", express.static("uploads"));

  // ✅ 推し一覧（GET）
  app.get("/idols", async (req, res) => {
    try {
      const result = await pool.query("SELECT * FROM idols ORDER BY name");
      res.json(result.rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "推し一覧の取得に失敗しました" });
    }
  });

  // ✅ 推し詳細（GET）
  app.get("/idols/:id", async (req, res) => {
    try {
      const { id } = req.params;

      const result = await pool.query("SELECT * FROM idols WHERE id = $1", [
        id,
      ]);

      if (result.rows.length === 0)
        return res
          .status(404)
          .json({ error: "対象のアイドルが見つかりません" });

      res.json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "推しの取得に失敗しました" });
    }
  });

  // ✅ 推し登録（POST）
  app.post("/idols", async (req, res) => {
    try {
      const {
        name,
        group_name,
        color_base_hex,
        color_accent_hex,
        start_date,
        image_url,
        count_from_start_date, // ✅ 追加
      } = req.body;

      const result = await pool.query(
        `INSERT INTO idols (name, group_name, color_base_hex, color_accent_hex, start_date, image_url, count_from_start_date)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *`,
        [
          name,
          group_name,
          color_base_hex,
          color_accent_hex,
          start_date,
          image_url,
          count_from_start_date, // ✅ 追加
        ]
      );

      res.json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "推しの登録に失敗しました" });
    }
  });

  // ✅ 推し更新（PATCH）
  app.patch("/idols/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const {
        name,
        group_name,
        color_base_hex,
        color_accent_hex,
        start_date,
        image_url,
        count_from_start_date,   // ✅ 追加
      } = req.body;

      const result = await pool.query(
        `UPDATE idols
        SET name = $1,
            group_name = $2,
            color_base_hex = $3,
            color_accent_hex = $4,
            start_date = $5,
            image_url = $6,
            count_from_start_date = $7
        WHERE id = $8
        RETURNING *`,
        [
          name,
          group_name,
          color_base_hex,
          color_accent_hex,
          start_date,
          image_url,
          count_from_start_date, // ✅ 追加
          id,
        ]
      );

      if (result.rows.length === 0)
        return res
          .status(404)
          .json({ error: "対象のアイドルが見つかりません" });

      res.json(result.rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "推しの更新に失敗しました" });
    }
  });

  // ✅ 推し削除（DELETE）
  app.delete("/idols/:id", async (req, res) => {
    try {
      const { id } = req.params;

      const result = await pool.query(
        "DELETE FROM idols WHERE id = $1 RETURNING *",
        [id]
      );

      if (result.rows.length === 0)
        return res
          .status(404)
          .json({ error: "対象のアイドルが見つかりません" });

      res.json({ message: "削除しました" });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "削除に失敗しました" });
    }
  });
};
