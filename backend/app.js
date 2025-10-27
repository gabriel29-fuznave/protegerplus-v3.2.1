import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jwt from "jsonwebtoken";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pkg from "pg";
import bcrypt from "bcrypt";
const { Pool } = pkg;

dotenv.config();

const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: "Muitas requisições, tente novamente mais tarde."
});
app.use(limiter);

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const createTable = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(20) DEFAULT 'user',
        school_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS schools (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) UNIQUE NOT NULL,
        address TEXT,
        phone VARCHAR(20),
        neighborhood VARCHAR(50),
        email VARCHAR(100),
        inep_code VARCHAR(20),
        education_level TEXT,
        total_students_per_year JSONB,
        teachers INT,
        assistants INT,
        admins INT,
        support_staff INT,
        doorman INT,
        watchman INT,
        caretaker INT,
        general_services INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS cases (
        id SERIAL PRIMARY KEY,
        school_id INT REFERENCES schools(id),
        student_id INT REFERENCES students(id),
        description TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'ongoing',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id SERIAL PRIMARY KEY,
        school_id INT REFERENCES schools(id),
        name VARCHAR(100) NOT NULL,
        address TEXT,
        phone VARCHAR(20),
        responsible_name VARCHAR(100),
        grade VARCHAR(10),
        class VARCHAR(10),
        age INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS student_actions (
        id SERIAL PRIMARY KEY,
        student_id INT REFERENCES students(id),
        action_description TEXT NOT NULL,
        action_date DATE DEFAULT CURRENT_DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS attendance (
        id SERIAL PRIMARY KEY,
        student_id INT REFERENCES students(id),
        school_id INT REFERENCES schools(id),
        date DATE NOT NULL,
        present BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log("✅ Tabelas criadas ou já existem.");
  } catch (err) {
    console.error("Erro ao criar tabelas:", err);
  }
};
createTable();

const authenticateToken = (req, res, next) => {
  const token = req.header("Authorization")?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Acesso negado" });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Token inválido" });
    req.user = user;
    next();
  });
};

const checkRole = (requiredRole) => (req, res, next) => {
  if (req.user.role !== requiredRole && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso negado' });
  }
  next();
};

app.get("/", (req, res) => {
  res.json({ message: "API Proteger está online 🚀" });
});

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({ error: "Username e senha obrigatórios" });

  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO users (username, password_hash) VALUES ($1, $2)", [username, hashedPassword]);
    res.status(201).json({ message: "Usuário registrado com sucesso" });
  } catch (err) {
    if (err.code === "23505") {
      res.status(409).json({ error: "Username já existe" });
    } else {
      res.status(500).json({ error: "Erro ao registrar usuário" });
    }
  }
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pool.query("SELECT * FROM users WHERE username = $1", [username]);
    if (result.rows.length === 0) return res.status(401).json({ error: "Credenciais inválidas" });

    const user = result.rows[0];
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) return res.status(401).json({ error: "Credenciais inválidas" });

    const token = jwt.sign({ username: user.username, role: user.role, school_id: user.school_id }, process.env.JWT_SECRET, { expiresIn: "1h" });
    res.json({ token });
  } catch (err) {
    res.status(500).json({ error: "Erro no login" });
  }
});

app.post("/users", authenticateToken, checkRole('admin'), async (req, res) => {
  const { username, password, role, school_id } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    await pool.query("INSERT INTO users (username, password_hash, role, school_id) VALUES ($1, $2, $3, $4)", [username, hashedPassword, role, school_id]);
    res.status(201).json({ message: "Usuário registrado" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar usuário" });
  }
});

app.get("/schools", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM schools");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar escolas" });
  }
});

app.post("/schools", authenticateToken, checkRole('director'), async (req, res) => {
  const { name, address, phone, neighborhood, email, inep_code, education_level, total_students_per_year, teachers, assistants, admins, support_staff, doorman, watchman, caretaker, general_services } = req.body;
  try {
    await pool.query("INSERT INTO schools (name, address, phone, neighborhood, email, inep_code, education_level, total_students_per_year, teachers, assistants, admins, support_staff, doorman, watchman, caretaker, general_services) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)", [name, address, phone, neighborhood, email, inep_code, education_level, JSON.stringify(total_students_per_year), teachers, assistants, admins, support_staff, doorman, watchman, caretaker, general_services]);
    res.status(201).json({ message: "Escola registrada com sucesso" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar escola" });
  }
});

app.get("/cases", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT c.*, s.name AS school_name FROM cases c
      JOIN schools s ON c.school_id = s.id
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar casos" });
  }
});

app.post("/cases", authenticateToken, checkRole('director'), async (req, res) => {
  const { school_id, student_id, description } = req.body;
  try {
    await pool.query("INSERT INTO cases (school_id, student_id, description) VALUES ($1, $2, $3)", [school_id, student_id, description]);
    res.status(201).json({ message: "Caso registrado com sucesso" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar caso" });
  }
});

app.get("/cases/stats", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT s.name AS school_name, COUNT(c.id) AS case_count
      FROM schools s
      LEFT JOIN cases c ON s.id = c.school_id
      GROUP BY s.id, s.name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar estatísticas de casos" });
  }
});

app.get("/students", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT st.*, s.name AS school_name FROM students st
      JOIN schools s ON st.school_id = s.id
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar alunos" });
  }
});

app.post("/students", authenticateToken, checkRole('director'), async (req, res) => {
  const { school_id, name, address, phone, responsible_name, grade, class: className, age } = req.body;
  try {
    await pool.query("INSERT INTO students (school_id, name, address, phone, responsible_name, grade, class, age) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)", [school_id, name, address, phone, responsible_name, grade, className, age]);
    res.status(201).json({ message: "Aluno registrado com sucesso" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar aluno" });
  }
});

app.post("/students/:id/actions", authenticateToken, checkRole('director'), async (req, res) => {
  const { id } = req.params;
  const { action_description } = req.body;
  try {
    await pool.query("INSERT INTO student_actions (student_id, action_description) VALUES ($1, $2)", [id, action_description]);
    res.status(201).json({ message: "Ação registrada" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar ação" });
  }
});

app.get("/students/:id/actions", authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query("SELECT * FROM student_actions WHERE student_id = $1 ORDER BY created_at DESC", [id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar ações" });
  }
});

app.get("/attendance", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT a.*, st.name AS student_name, s.name AS school_name
      FROM attendance a
      JOIN students st ON a.student_id = st.id
      JOIN schools s ON a.school_id = s.id
      ORDER BY a.date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar frequência" });
  }
});

app.post("/attendance", authenticateToken, checkRole('director'), async (req, res) => {
  const { student_id, school_id, date, present } = req.body;
  try {
    await pool.query("INSERT INTO attendance (student_id, school_id, date, present) VALUES ($1, $2, $3, $4)", [student_id, school_id, date, present]);
    res.status(201).json({ message: "Frequência registrada com sucesso" });
  } catch (err) {
    res.status(500).json({ error: "Erro ao registrar frequência" });
  }
});

app.get("/stats", authenticateToken, async (req, res) => {
  try {
    const cases = await pool.query("SELECT school_id, COUNT(*) as count FROM cases GROUP BY school_id");
    const students = await pool.query("SELECT school_id, COUNT(*) as count FROM students GROUP BY school_id");
    const resolved = await pool.query("SELECT school_id, COUNT(*) as count FROM cases WHERE status = 'resolved' GROUP BY school_id");
    const attendance = await pool.query("SELECT school_id, COUNT(*) as count FROM attendance GROUP BY school_id");
    res.json({ cases: cases.rows, students: students.rows, resolved: resolved.rows, attendance: attendance.rows });
  } catch (err) {
    res.status(500).json({ error: "Erro ao buscar estatísticas" });
  }
});

app.get("/protected", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW() as current_time");
    res.json({ message: `Bem-vindo, ${req.user.username}!`, data: result.rows });
  } catch (err) {
    res.status(500).json({ error: "Erro no banco de dados" });
  }
});

export default app;