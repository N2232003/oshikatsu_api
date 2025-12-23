module.exports = (app, pool) => {
  /**
   * ===========================
   *  全期間一覧（Calendar / Home 用）
   * ===========================
   */
  app.get("/idols/:idolId/todos", async (req, res) => {
    const { idolId } = req.params;
    const { year, month } = req.query;

    try {
      let sql = `
        SELECT *
        FROM todos
        WHERE idol_id = $1
      `;
      const params = [idolId];

      // ✅ クエリで年月絞り込み（統一仕様）
      if (year) {
        params.push(year);
        sql += ` AND EXTRACT(YEAR FROM due_date) = $${params.length}`;
      }
      if (month) {
        params.push(month);
        sql += ` AND EXTRACT(MONTH FROM due_date) = $${params.length}`;
      }

      sql += ` ORDER BY due_date ASC, id DESC`;

      const result = await pool.query(sql, params);
      res.json(result.rows);
    } catch (err) {
      console.error("TODO一覧取得失敗:", err);
      res.status(500).json({ error: "TODO一覧取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  個別取得
   * ===========================
   */
  app.get("/idols/:idolId/todos/:todoId", async (req, res) => {
    const { idolId, todoId } = req.params;

    try {
      const result = await pool.query(
        `
        SELECT *
        FROM todos
        WHERE idol_id = $1 AND id = $2
        `,
        [idolId, todoId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "TODO not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("TODO取得失敗:", err);
      res.status(500).json({ error: "TODO取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  登録
   * ===========================
   */
  app.post("/idols/:idolId/todos", async (req, res) => {
    const { idolId } = req.params;
    const { title, description, due_date } = req.body;

    if (!title) {
      return res.status(400).json({ error: "title は必須です" });
    }

    try {
      const result = await pool.query(
        `
        INSERT INTO todos (idol_id, title, description, due_date)
        VALUES ($1,$2,$3,$4)
        RETURNING *
        `,
        [idolId, title, description || null, due_date || null]
      );

      res.json(result.rows[0]);
    } catch (err) {
      console.error("TODO登録失敗:", err);
      res.status(500).json({ error: "TODO登録に失敗しました" });
    }
  });

  /**
   * ===========================
   *  更新
   * ===========================
   */
  app.patch("/idols/:idolId/todos/:todoId", async (req, res) => {
    const { idolId, todoId } = req.params;
    const { title, description, due_date } = req.body;

    try {
      const result = await pool.query(
        `
        UPDATE todos SET
          title=$1,
          description=$2,
          due_date=$3
        WHERE idol_id=$4 AND id=$5
        RETURNING *
        `,
        [title, description || null, due_date || null, idolId, todoId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "TODO not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("TODO更新失敗:", err);
      res.status(500).json({ error: "TODO更新に失敗しました" });
    }
  });

  /**
   * ===========================
   *  削除
   * ===========================
   */
  app.delete("/idols/:idolId/todos/:todoId", async (req, res) => {
    const { idolId, todoId } = req.params;

    try {
      const result = await pool.query(
        `
        DELETE FROM todos
        WHERE idol_id=$1 AND id=$2
        RETURNING *
        `,
        [idolId, todoId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "TODO not found" });
      }

      res.json({ message: "TODO deleted" });
    } catch (err) {
      console.error("TODO削除失敗:", err);
      res.status(500).json({ error: "TODO削除に失敗しました" });
    }
  });
};
