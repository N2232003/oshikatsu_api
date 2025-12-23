module.exports = (app, pool, table, requiredFields = []) => {
  // 一覧取得
  app.get(`/${table}`, async (req, res) => {
    try {
      const result = await pool.query(`SELECT * FROM ${table} ORDER BY id ASC`);
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({ error: `${table}一覧の取得に失敗しました` });
    }
  });

  // 登録
  app.post(`/${table}`, async (req, res) => {
    try {
      for (const field of requiredFields) {
        if (!req.body[field]) {
          return res
            .status(400)
            .json({ error: `必須項目「${field}」が不足しています` });
        }
      }
      const keys = Object.keys(req.body).map((k) => `"${k}"`);
      const values = Object.values(req.body);
      const placeholders = values.map((_, i) => `$${i + 1}`).join(",");
      const result = await pool.query(
        `INSERT INTO ${table} (${keys.join(
          ","
        )}) VALUES (${placeholders}) RETURNING *`,
        values
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: `${table}登録に失敗しました` });
    }
  });

  // 詳細取得
  app.get(`/${table}/:id`, async (req, res) => {
    try {
      const result = await pool.query(`SELECT * FROM ${table} WHERE id = $1`, [
        req.params.id,
      ]);
      if (result.rows.length === 0)
        return res.status(404).json({ error: `${table}が見つかりません` });
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: `${table}詳細の取得に失敗しました` });
    }
  });

  // 更新
  app.patch(`/${table}/:id`, async (req, res) => {
    try {
      const keys = Object.keys(req.body);
      if (keys.length === 0)
        return res.status(400).json({ error: "更新対象が指定されていません" });
      const values = Object.values(req.body);
      const setClause = keys.map((k, i) => `"${k}" = $${i + 1}`).join(",");
      const result = await pool.query(
        `UPDATE ${table} SET ${setClause} WHERE id = $${
          keys.length + 1
        } RETURNING *`,
        [...values, req.params.id]
      );
      if (result.rows.length === 0)
        return res.status(404).json({ error: `${table}が見つかりません` });
      res.json(result.rows[0]);
    } catch (err) {
      res.status(500).json({ error: `${table}更新に失敗しました` });
    }
  });

  // 削除
  app.delete(`/${table}/:id`, async (req, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM ${table} WHERE id = $1 RETURNING *`,
        [req.params.id]
      );
      if (result.rows.length === 0)
        return res.status(404).json({ error: `${table}が見つかりません` });
      res.status(204).send();
    } catch (err) {
      res.status(500).json({ error: `${table}削除に失敗しました` });
    }
  });
};
