module.exports = (app, pool) => {
  // ✅ 推しごとのお気に入りリンク一覧
  app.get("/idols/:idolId/favorite_urls", async (req, res) => {
    const { idolId } = req.params;
    try {
      const result = await pool.query(
        "SELECT * FROM favorite_urls WHERE idol_id = $1 ORDER BY created_at DESC",
        [idolId]
      );
      res.json(result.rows);
    } catch (err) {
      console.error("favorite_urls: list failed", err);
      res.status(500).json({ error: "DBエラー" });
    }
  });

  // ✅ 詳細取得
  app.get("/favorite_urls/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const result = await pool.query(
        "SELECT * FROM favorite_urls WHERE id = $1",
        [id]
      );
      if (result.rows.length === 0)
        return res.status(404).json({ error: "Not found" });

      res.json(result.rows[0]);
    } catch (err) {
      console.error("favorite_urls: detail failed", err);
      res.status(500).json({ error: "DBエラー" });
    }
  });

  // ✅ 推しごとのお気に入りリンク登録（POST）
  app.post("/idols/:idolId/favorite_urls", async (req, res) => {
    const { idolId } = req.params;
    const { title, url, memo } = req.body;

    try {
      const result = await pool.query(
        "INSERT INTO favorite_urls (title, url, memo, idol_id) VALUES ($1, $2, $3, $4) RETURNING *",
        [title, url, memo, idolId]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error("favorite_urls: create failed", err);
      res.status(500).json({ error: "登録失敗", detail: err.message });
    }
  });

  // ✅ 更新（PATCH）
  app.patch("/favorite_urls/:id", async (req, res) => {
    const { id } = req.params;
    const { title, url, memo } = req.body;

    try {
      const result = await pool.query(
        "UPDATE favorite_urls SET title=$1, url=$2, memo=$3 WHERE id=$4 RETURNING *",
        [title, url, memo, id]
      );

      if (result.rows.length === 0)
        return res.status(404).json({ error: "Not found" });

      res.json(result.rows[0]);
    } catch (err) {
      console.error("favorite_urls: update failed", err);
      res.status(500).json({ error: "更新失敗" });
    }
  });

  // ✅ 削除（DELETE）
  app.delete("/favorite_urls/:id", async (req, res) => {
    const { id } = req.params;

    try {
      const result = await pool.query(
        "DELETE FROM favorite_urls WHERE id = $1 RETURNING id",
        [id]
      );

      if (result.rows.length === 0)
        return res.status(404).json({ error: "Not found" });

      res.status(204).end();
    } catch (err) {
      console.error("favorite_urls: delete failed", err);
      res.status(500).json({ error: "削除失敗" });
    }
  });
};
