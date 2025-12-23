module.exports = (app, pool) => {
  /**
   * ===========================
   *  年範囲取得（ExpensesScreen 用）
   * ===========================
   */
  app.get("/idols/:idolId/expenses/years", async (req, res) => {
    const { idolId } = req.params;

    try {
      const result = await pool.query(
        `SELECT MIN(EXTRACT(YEAR FROM date)) AS "minYear", MAX(EXTRACT(YEAR FROM date)) AS "maxYear"
         FROM expenses
         WHERE idol_id = $1`,
        [idolId]
      );

      res.json(result.rows[0]);
    } catch (err) {
      console.error("年範囲取得失敗:", err);
      res.status(500).json({ error: "年範囲取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  月別合計（ExpensesScreen 用）
   * ===========================
   */
  app.get("/idols/:idolId/expenses/summary/month", async (req, res) => {
    const { idolId } = req.params;
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({ error: "year と month は必須です" });
    }

    try {
      const result = await pool.query(
        `
        SELECT SUM(amount) AS total
        FROM expenses
        WHERE idol_id = $1
          AND EXTRACT(YEAR FROM date) = $2
          AND EXTRACT(MONTH FROM date) = $3
        `,
        [idolId, year, month]
      );

      res.json({ total: result.rows[0].total || 0 });
    } catch (err) {
      console.error("月別合計取得失敗:", err);
      res.status(500).json({ error: "月別合計取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  年別合計（ExpensesScreen 用）
   * ===========================
   */
  app.get("/idols/:idolId/expenses/summary/year", async (req, res) => {
    const { idolId } = req.params;
    const { year } = req.query;

    if (!year) {
      return res.status(400).json({ error: "year は必須です" });
    }

    try {
      const result = await pool.query(
        `
        SELECT SUM(amount) AS total
        FROM expenses
        WHERE idol_id = $1
          AND EXTRACT(YEAR FROM date) = $2
        `,
        [idolId, year]
      );

      res.json({ total: result.rows[0].total || 0 });
    } catch (err) {
      console.error("年別合計取得失敗:", err);
      res.status(500).json({ error: "年別合計取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  累計合計（ExpensesScreen 用）
   * ===========================
   */
  app.get("/idols/:idolId/expenses/summary/total", async (req, res) => {
    const { idolId } = req.params;

    try {
      const result = await pool.query(
        `SELECT SUM(amount) AS total FROM expenses WHERE idol_id = $1`,
        [idolId]
      );

      res.json({ total: result.rows[0].total || 0 });
    } catch (err) {
      console.error("累計合計取得失敗:", err);
      res.status(500).json({ error: "累計合計取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  全期間一覧（Calendar / Home / ExpensesScreen 用）
   * ===========================
   */
  app.get("/idols/:idolId/expenses", async (req, res) => {
    const { idolId } = req.params;
    const { year, month } = req.query;

    try {
      let sql = `
        SELECT *
        FROM expenses
        WHERE idol_id = $1
      `;
      const params = [idolId];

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
      console.error("出費一覧取得失敗:", err);
      res.status(500).json({ error: "出費一覧取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  個別取得
   * ===========================
   */
  app.get("/idols/:idolId/expenses/:expenseId", async (req, res) => {
    const { idolId, expenseId } = req.params;

    try {
      const result = await pool.query(
        `SELECT * FROM expenses WHERE idol_id = $1 AND id = $2`,
        [idolId, expenseId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Expense not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("出費取得失敗:", err);
      res.status(500).json({ error: "出費取得に失敗しました" });
    }
  });

  /**
   * ===========================
   *  登録
   * ===========================
   */
  app.post("/idols/:idolId/expenses", async (req, res) => {
    const { idolId } = req.params;
    const { amount, category, content, date, arrival_date, event_id } =
      req.body;

    if (amount == null || !date) {
      return res.status(400).json({ error: "amount と date は必須です" });
    }

    try {
      const result = await pool.query(
        `
        INSERT INTO expenses (idol_id, amount, category, content, date, arrival_date, event_id)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
        RETURNING *
        `,
        [
          idolId,
          amount,
          category || null,
          content || null,
          date,
          arrival_date || null,
          event_id || null,
        ]
      );

      res.status(201).json(result.rows[0]);
    } catch (err) {
      console.error("出費登録失敗:", err);
      res.status(500).json({ error: "出費登録に失敗しました" });
    }
  });

  /**
   * ===========================
   *  更新
   * ===========================
   */
  app.patch("/idols/:idolId/expenses/:expenseId", async (req, res) => {
    const { idolId, expenseId } = req.params;
    const { amount, category, content, date, arrival_date, event_id } =
      req.body;

    if (amount == null || !date) {
      return res.status(400).json({ error: "amount と date は必須です" });
    }

    try {
      const result = await pool.query(
        `
        UPDATE expenses SET
          amount=$1,
          category=$2,
          content=$3,
          date=$4,
          arrival_date=$5,
          event_id=$6
        WHERE idol_id=$7 AND id=$8
        RETURNING *
        `,
        [
          amount,
          category || null,
          content || null,
          date,
          arrival_date || null,
          event_id || null,
          idolId,
          expenseId,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Expense not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("出費更新失敗:", err);
      res.status(500).json({ error: "出費更新に失敗しました" });
    }
  });

  /**
   * ===========================
   *  削除
   * ===========================
   */
  app.delete("/idols/:idolId/expenses/:expenseId", async (req, res) => {
    const { idolId, expenseId } = req.params;

    try {
      const result = await pool.query(
        `
        DELETE FROM expenses
        WHERE idol_id = $1 AND id = $2
        RETURNING *
        `,
        [idolId, expenseId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Expense not found" });
      }

      res.json({ message: "Expense deleted" });
    } catch (err) {
      console.error("出費削除失敗:", err);
      res.status(500).json({ error: "出費削除に失敗しました" });
    }
  });
};
