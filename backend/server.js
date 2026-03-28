import 'dotenv/config';
import express from "express";
import cors from "cors";
import jwt from "jsonwebtoken";
import { nanoid } from "nanoid";
import {
  addGameResult,
  createChallengeSet,
  createClass,
  createStudent,
  getChallengeSetById,
  getDashboardSummary,
  getGamePayload,
  getRanking,
  initDatabase,
  listChallengeSets,
  listClasses,
  listStudents,
  resetRanking,
  saveChallengeSetContent,
  updateClass,
  updateStudent,
  verifyUserPassword
} from "./db.js";

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "troque-esta-chave-no-projeto-real";
const FRONTEND_URL = process.env.FRONTEND_URL || "*";

app.use(
  cors({
    origin: FRONTEND_URL === "*" ? true : FRONTEND_URL.split(",").map((item) => item.trim())
  })
);
app.use(express.json());

function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");
  if (!token) return res.status(401).json({ message: "Token ausente." });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Token inválido." });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Acesso restrito ao professor." });
  }
  next();
}

app.get("/", (_req, res) => {
  res.json({ ok: true, app: "Detetive das Palavras", version: "3.0.0", database: "postgres" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await verifyUserPassword(username, password);
    if (!user) return res.status(401).json({ message: "Usuário ou senha inválidos." });

    const token = jwt.sign(user, JWT_SECRET, { expiresIn: "8h" });
    return res.json({ token, user });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao realizar login.", detail: error.message });
  }
});

app.get("/api/me", auth, (req, res) => res.json(req.user));
app.get("/api/classes", auth, async (_req, res) => {
  try {
    res.json(await listClasses());
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar turmas.", detail: error.message });
  }
});

app.post("/api/classes", auth, adminOnly, async (req, res) => {
  try {
    res.status(201).json(await createClass(req.body));
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao criar turma." });
  }
});

app.put("/api/classes/:id", auth, adminOnly, async (req, res) => {
  try {
    const data = await updateClass(req.params.id, req.body);
    if (!data) return res.status(404).json({ message: "Turma não encontrada." });
    res.json(data);
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao atualizar turma." });
  }
});

app.get("/api/students", auth, adminOnly, async (_req, res) => {
  try {
    res.json(await listStudents());
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar alunos.", detail: error.message });
  }
});

app.post("/api/students", auth, adminOnly, async (req, res) => {
  try {
    res.status(201).json(await createStudent(req.body));
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao criar aluno." });
  }
});

app.put("/api/students/:id", auth, adminOnly, async (req, res) => {
  try {
    const data = await updateStudent(req.params.id, req.body);
    if (!data) return res.status(404).json({ message: "Aluno não encontrado." });
    res.json(data);
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao atualizar aluno." });
  }
});

app.get("/api/challenge-sets", auth, async (_req, res) => {
  try {
    res.json(await listChallengeSets());
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar fases.", detail: error.message });
  }
});

app.get("/api/challenge-sets/:id", auth, adminOnly, async (req, res) => {
  try {
    const data = await getChallengeSetById(req.params.id);
    if (!data) return res.status(404).json({ message: "Fase não encontrada." });
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar fase.", detail: error.message });
  }
});

app.post("/api/challenge-sets", auth, adminOnly, async (req, res) => {
  try {
    res.status(201).json(await createChallengeSet(req.body));
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao criar fase." });
  }
});

app.put("/api/challenge-sets/:id", auth, adminOnly, async (req, res) => {
  try {
    res.json(await saveChallengeSetContent(req.params.id, req.body));
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao salvar fase." });
  }
});

app.get("/api/game", auth, async (req, res) => {
  try {
    const challengeSetId = req.query.challengeSetId;
    if (!challengeSetId) return res.status(400).json({ message: "Informe a fase/aula." });
    const data = await getGamePayload(challengeSetId, req.query.limit);
    res.json({
      storyTitle: `Arquivo secreto: ${data.challengeSet.title}`,
      intro: data.challengeSet.intro || data.challengeSet.description,
      challengeSet: data.challengeSet,
      words: data.words
    });
  } catch (error) {
    res.status(400).json({ message: error.message || "Erro ao carregar missão." });
  }
});

app.get("/api/ranking", auth, async (req, res) => {
  try {
    res.json(await getRanking({
      classId: req.query.classId,
      challengeSetId: req.query.challengeSetId,
      limit: req.query.limit || 20
    }));
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar ranking.", detail: error.message });
  }
});

app.post("/api/results", auth, async (req, res) => {
  try {
    const payload = req.body;
    const result = await addGameResult({
      id: nanoid(),
      userId: req.user.id,
      classId: req.user.classId,
      challengeSetId: payload.challengeSetId,
      studentName: req.user.name,
      username: req.user.username,
      score: payload.score,
      timeSeconds: payload.timeSeconds,
      hits: payload.hits,
      mistakes: payload.mistakes
    });
    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ message: "Erro ao registrar resultado.", detail: error.message });
  }
});

app.post("/api/ranking/reset", auth, adminOnly, async (req, res) => {
  try {
    res.json(await resetRanking(req.body || {}));
  } catch (error) {
    res.status(500).json({ message: "Erro ao resetar ranking.", detail: error.message });
  }
});

app.get("/api/admin/dashboard", auth, adminOnly, async (_req, res) => {
  try {
    const [summary, classes, students, challengeSets, ranking] = await Promise.all([
      getDashboardSummary(),
      listClasses(),
      listStudents(),
      listChallengeSets(),
      getRanking({ limit: 10 })
    ]);
    res.json({ summary, classes, students, challengeSets, ranking });
  } catch (error) {
    res.status(500).json({ message: "Erro ao carregar painel.", detail: error.message });
  }
});

async function startServer() {
  try {
    await initDatabase();
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Servidor em execução na porta ${PORT}`);
    });
  } catch (error) {
    console.error("Falha ao iniciar a aplicação:", error);
    process.exit(1);
  }
}

startServer();
