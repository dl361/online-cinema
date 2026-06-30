const express = require("express");
const { Pool } = require("pg");
const cors = require("cors");
const bcrypt = require("bcrypt");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); 


// ПІДКЛЮЧЕННЯ ДО POSTGRESQL
const pool = new Pool({
    host:     "localhost",
    port:     5432,
    database: "online_cinema",
    user:     "postgres",
    password: "СВІЙ ПАРОЛЬ", 
});


pool.connect((err) => {
    if (err) {
        console.error("Помилка підключення до БД:", err.message);
    } else {
        console.log("Підключено до PostgreSQL!");
    }
});


app.get("/api/movies", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                m.id,
                m.title,
                m.description,
                m.poster_url,
                m.base_rating,
                ROUND(AVG(r.score), 1) AS avg_rating,
                COUNT(r.id)::int       AS votes_count
            FROM movies m
            LEFT JOIN ratings r ON r.movie_id = m.id
            GROUP BY m.id
            ORDER BY m.id
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.get("/api/movies/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(`
            SELECT
                m.id,
                m.title,
                m.description,
                m.poster_url,
                m.base_rating,
                ROUND(AVG(r.score), 1) AS avg_rating,
                COUNT(r.id)::int       AS votes_count
            FROM movies m
            LEFT JOIN ratings r ON r.movie_id = m.id
            WHERE m.id = $1
            GROUP BY m.id
        `, [id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Фільм не знайдено" });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});


app.post("/api/register", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: "Введіть логін та пароль" });
        }

        const existing = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        if (existing.rows.length > 0) {
            return res.status(400).json({ error: "Такий користувач вже існує!" });
        }

        const hash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username",
            [username, hash]
        );

        res.json({ success: true, user: result.rows[0] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const result = await pool.query(
            "SELECT * FROM users WHERE username = $1", [username]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: "Невірний логін або пароль!" });
        }

        const user = result.rows[0];
        const match = await bcrypt.compare(password, user.password_hash);

        if (!match) {
            return res.status(401).json({ error: "Невірний логін або пароль!" });
        }

        res.json({ success: true, username: user.username, id: user.id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/ratings", async (req, res) => {
    try {
        const { username, movie_id, score } = req.body;

        const userResult = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Користувача не знайдено" });
        }
        const user_id = userResult.rows[0].id;

        await pool.query(`
            INSERT INTO ratings (user_id, movie_id, score)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, movie_id)
            DO UPDATE SET score = $3, created_at = NOW()
        `, [user_id, movie_id, score]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete("/api/ratings", async (req, res) => {
    try {
        const { username, movie_id } = req.body;

        const userResult = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Користувача не знайдено" });
        }
        const user_id = userResult.rows[0].id;

        await pool.query(
            "DELETE FROM ratings WHERE user_id = $1 AND movie_id = $2",
            [user_id, movie_id]
        );

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/ratings/:movieId/:username", async (req, res) => {
    try {
        const { movieId, username } = req.params;

        const result = await pool.query(`
            SELECT r.score FROM ratings r
            JOIN users u ON u.id = r.user_id
            WHERE u.username = $1 AND r.movie_id = $2
        `, [username, movieId]);

        res.json({ score: result.rows[0]?.score || 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get("/api/reviews/:movieId", async (req, res) => {
    try {
        const { movieId } = req.params;

        const result = await pool.query(`
            SELECT
                rv.id,
                u.username,
                rv.text,
                rv.created_at,
                COUNT(rr.id) FILTER (WHERE rr.is_like = true)  AS likes,
                COUNT(rr.id) FILTER (WHERE rr.is_like = false) AS dislikes
            FROM reviews rv
            JOIN users u ON u.id = rv.user_id
            LEFT JOIN review_reactions rr ON rr.review_id = rv.id
            WHERE rv.movie_id = $1
            GROUP BY rv.id, u.username, rv.text, rv.created_at
            ORDER BY rv.created_at DESC
        `, [movieId]);

        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/reviews", async (req, res) => {
    try {
        const { username, movie_id, text } = req.body;

        if (!text || text.trim() === "") {
            return res.status(400).json({ error: "Введіть текст відгуку!" });
        }

        const userResult = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Увійдіть щоб залишити відгук" });
        }
        const user_id = userResult.rows[0].id;

        const result = await pool.query(
            "INSERT INTO reviews (user_id, movie_id, text) VALUES ($1, $2, $3) RETURNING id",
            [user_id, movie_id, text.trim()]
        );

        res.json({ success: true, id: result.rows[0].id });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete("/api/reviews/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { username } = req.body;

        const userResult = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        const user_id = userResult.rows[0]?.id;

        await pool.query(
            "DELETE FROM reviews WHERE id = $1 AND user_id = $2",
            [id, user_id]
        );

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post("/api/reactions", async (req, res) => {
    try {
        const { username, review_id, is_like } = req.body;

        const userResult = await pool.query(
            "SELECT id FROM users WHERE username = $1", [username]
        );
        if (userResult.rows.length === 0) {
            return res.status(401).json({ error: "Користувача не знайдено" });
        }
        const user_id = userResult.rows[0].id;

        await pool.query(`
            INSERT INTO review_reactions (user_id, review_id, is_like)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, review_id)
            DO UPDATE SET is_like = $3, created_at = NOW()
        `, [user_id, review_id, is_like]);

        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущено: http://localhost:${PORT}`);
});