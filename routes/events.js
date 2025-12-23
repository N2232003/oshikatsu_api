module.exports = (app, pool) => {
  // 全期間一覧（Calendar / Home 用）
  app.get("/idols/:idolId/events", async (req, res) => {
    const { idolId } = req.params;
    const { q } = req.query;

    try {
      let sql = `
        SELECT id, idol_id, title, is_all_day,
          CASE 
            WHEN is_all_day THEN to_char(date, 'YYYY-MM-DD')
            ELSE to_char(start_datetime, 'YYYY-MM-DD')
          END AS date,
          start_datetime, end_datetime,
          reminder_offset, description, content, location, event_url
        FROM events
        WHERE idol_id = $1
      `;
      const params = [idolId];

      if (q) {
        sql += ` AND title ILIKE $2`;
        params.push(`%${q}%`);
      }

      sql += ` ORDER BY COALESCE(start_datetime, date) ASC`;

      const result = await pool.query(sql, params);
      res.json(result.rows);
    } catch (err) {
      console.error("イベント一覧取得失敗:", err);
      res.status(500).json({ error: "イベント一覧取得に失敗しました" });
    }
  });

  // 個別取得
  app.get("/idols/:idolId/events/:eventId", async (req, res) => {
    const { idolId, eventId } = req.params;

    try {
      const result = await pool.query(
        `
        SELECT id, idol_id, title, is_all_day,
          CASE 
            WHEN is_all_day THEN to_char(date, 'YYYY-MM-DD')
            ELSE to_char(start_datetime, 'YYYY-MM-DD')
          END AS date,
          start_datetime, end_datetime,
          reminder_offset, description, content, location, event_url
        FROM events
        WHERE idol_id = $1 AND id = $2
        `,
        [idolId, eventId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("イベント取得失敗:", err);
      res.status(500).json({ error: "イベント取得に失敗しました" });
    }
  });

  // 登録
  app.post("/idols/:idolId/events", async (req, res) => {
    const { idolId } = req.params;
    const {
      title,
      is_all_day,
      date,
      start_datetime,
      end_datetime,
      reminder_offset,
      description,
      content,
      location,
      event_url,
    } = req.body;

    try {
      let result;

      if (is_all_day) {
        result = await pool.query(
          `
          INSERT INTO events 
            (idol_id, title, is_all_day, date, reminder_offset, description, content, location, event_url)
          VALUES ($1,$2,true,$3,$4,$5,$6,$7,$8)
          RETURNING *
          `,
          [
            idolId,
            title,
            date,
            reminder_offset,
            description,
            content,
            location,
            event_url,
          ]
        );
      } else {
        result = await pool.query(
          `
          INSERT INTO events 
            (idol_id, title, is_all_day, start_datetime, end_datetime, reminder_offset, description, content, location, event_url)
          VALUES ($1,$2,false,$3,$4,$5,$6,$7,$8,$9)
          RETURNING *
          `,
          [
            idolId,
            title,
            start_datetime,
            end_datetime,
            reminder_offset,
            description,
            content,
            location,
            event_url,
          ]
        );
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("イベント登録失敗:", err);
      res.status(500).json({ error: "イベント登録に失敗しました" });
    }
  });

  // 更新
  app.patch("/idols/:idolId/events/:eventId", async (req, res) => {
    const { idolId, eventId } = req.params;
    const {
      title,
      is_all_day,
      date,
      start_datetime,
      end_datetime,
      reminder_offset,
      description,
      content,
      location,
      event_url,
    } = req.body;

    try {
      let result;

      if (is_all_day) {
        result = await pool.query(
          `
          UPDATE events SET
            title=$1, is_all_day=true, date=$2,
            start_datetime=NULL, end_datetime=NULL,
            reminder_offset=$3, description=$4, content=$5, location=$6, event_url=$7
          WHERE idol_id=$8 AND id=$9
          RETURNING *
          `,
          [
            title,
            date,
            reminder_offset,
            description,
            content,
            location,
            event_url,
            idolId,
            eventId,
          ]
        );
      } else {
        result = await pool.query(
          `
          UPDATE events SET
            title=$1, is_all_day=false, date=NULL,
            start_datetime=$2, end_datetime=$3,
            reminder_offset=$4, description=$5, content=$6, location=$7, event_url=$8
          WHERE idol_id=$9 AND id=$10
          RETURNING *
          `,
          [
            title,
            start_datetime,
            end_datetime,
            reminder_offset,
            description,
            content,
            location,
            event_url,
            idolId,
            eventId,
          ]
        );
      }

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json(result.rows[0]);
    } catch (err) {
      console.error("イベント更新失敗:", err);
      res.status(500).json({ error: "イベント更新に失敗しました" });
    }
  });

  // 削除
  app.delete("/idols/:idolId/events/:eventId", async (req, res) => {
    const { idolId, eventId } = req.params;

    try {
      const result = await pool.query(
        `DELETE FROM events WHERE idol_id=$1 AND id=$2 RETURNING *`,
        [idolId, eventId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json({ message: "Event deleted" });
    } catch (err) {
      console.error("イベント削除失敗:", err);
      res.status(500).json({ error: "イベント削除に失敗しました" });
    }
  });
};
