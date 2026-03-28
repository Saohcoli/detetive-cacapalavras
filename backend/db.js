import bcrypt from "bcryptjs";
import pkg from "pg";
import { nanoid } from "nanoid";

const { Pool } = pkg;
const DATABASE_URL = process.env.DATABASE_URL;

if (!DATABASE_URL) {
  throw new Error("Defina DATABASE_URL para conectar ao PostgreSQL.");
}

const useSsl = process.env.DATABASE_SSL === "false" ? false : { rejectUnauthorized: false };

export const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: useSsl
});

function normalizeWord(value) {
  return String(value || "")
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Z]/g, "");
}

async function query(sql, params = []) {
  return pool.query(sql, params);
}

async function createTables() {
  await query(`
    CREATE TABLE IF NOT EXISTS classes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      code TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#ffd166',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
      class_id TEXT NULL REFERENCES classes(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS challenge_sets (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      theme TEXT NOT NULL DEFAULT 'A Jornada do Computador',
      intro TEXT NOT NULL DEFAULT '',
      max_words_per_game INTEGER NOT NULL DEFAULT 8,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS challenges (
      id TEXT PRIMARY KEY,
      challenge_set_id TEXT NOT NULL REFERENCES challenge_sets(id) ON DELETE CASCADE,
      word TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Geral',
      hint_primary TEXT NOT NULL DEFAULT '',
      hint_secondary TEXT NOT NULL DEFAULT '',
      hint_tertiary TEXT NOT NULL DEFAULT '',
      explanation TEXT NOT NULL DEFAULT '',
      weight INTEGER NOT NULL DEFAULT 10,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS game_results (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      class_id TEXT NULL REFERENCES classes(id) ON DELETE SET NULL,
      challenge_set_id TEXT NULL REFERENCES challenge_sets(id) ON DELETE SET NULL,
      student_name TEXT NOT NULL,
      username TEXT NOT NULL,
      score INTEGER NOT NULL DEFAULT 0,
      time_seconds INTEGER NOT NULL DEFAULT 0,
      hits INTEGER NOT NULL DEFAULT 0,
      mistakes INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_game_results_class ON game_results(class_id);
    CREATE INDEX IF NOT EXISTS idx_game_results_set ON game_results(challenge_set_id);
  `);
}

async function seedClasses() {
  const existing = await query(`SELECT COUNT(*)::int AS total FROM classes`);
  if (existing.rows[0].total > 0) return;

  const classes = [
    { id: 'class-1', name: 'Turma A - 10 a 13 anos', code: 'TURMA-A', color: '#ffd166' },
    { id: 'class-2', name: 'Turma B - 14 a 16 anos', code: 'TURMA-B', color: '#6ee7b7' }
  ];

  for (const item of classes) {
    await query(
      `INSERT INTO classes (id, name, code, color) VALUES ($1, $2, $3, $4)`,
      [item.id, item.name, item.code, item.color]
    );
  }
}

async function seedUsers() {
  const existing = await query(`SELECT COUNT(*)::int AS total FROM app_users`);
  if (existing.rows[0].total > 0) return;

  const users = [
    { id: 'u-admin', name: 'Prof. Hélio', username: 'professor', password: '123456', role: 'admin', classId: null },
    { id: 'u-aluno-1', name: 'Aluno Teste A', username: 'aluno', password: '123456', role: 'student', classId: 'class-1' },
    { id: 'u-aluno-2', name: 'Alice Investigadora', username: 'alice', password: '123456', role: 'student', classId: 'class-1' },
    { id: 'u-aluno-3', name: 'Bruno Analista', username: 'bruno', password: '123456', role: 'student', classId: 'class-2' }
  ];

  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, 10);
    await query(
      `INSERT INTO app_users (id, name, username, password_hash, role, class_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, user.name, user.username, passwordHash, user.role, user.classId]
    );
  }
}

async function seedChallengeSets() {
  const existing = await query(`SELECT COUNT(*)::int AS total FROM challenge_sets`);
  if (existing.rows[0].total > 0) return;

  const sets = [
    {
      id: 'set-historia',
      title: 'Fase 1 - Pioneiros da Computação',
      description: 'Investigue a origem dos computadores e descubra os primeiros marcos da história.',
      theme: 'A Jornada do Computador',
      intro: 'Cada pista revela um pouco da história. Você precisa ligar a pista à palavra embaralhada correta.',
      maxWordsPerGame: 6,
      sortOrder: 1,
      items: [
        { word: 'BABBAGE', category: 'História', h1: 'É o sobrenome de um inventor ligado ao Motor Analítico.', h2: 'Viveu no século XIX e planejou uma máquina programável.', h3: 'Seu nome começa com B e tem 7 letras.', explanation: 'Charles Babbage idealizou o Motor Analítico.', weight: 15 },
        { word: 'ENIAC', category: 'História', h1: 'Foi um computador enorme da metade do século XX.', h2: 'Ficou famoso por usar muitas válvulas.', h3: 'Tem 5 letras e começa com E.', explanation: 'O ENIAC foi um dos primeiros computadores eletrônicos de grande porte.', weight: 12 },
        { word: 'VALVULAS', category: 'Gerações', h1: 'Tecnologia muito usada na primeira geração dos computadores.', h2: 'Gerava calor e ocupava muito espaço.', h3: 'A palavra tem relação com tubos eletrônicos.', explanation: 'As válvulas a vácuo marcaram a primeira geração.', weight: 10 },
        { word: 'TRANSISTOR', category: 'Gerações', h1: 'Substituiu uma tecnologia maior e menos eficiente.', h2: 'Ajudou a reduzir tamanho e consumo.', h3: 'Começa com T e tem 11 letras.', explanation: 'O transistor revolucionou a segunda geração.', weight: 14 },
        { word: 'FORTRAN', category: 'Linguagens', h1: 'Linguagem importante em cálculos científicos.', h2: 'Nasceu em uma época em que programar era mais difícil.', h3: 'Começa com F.', explanation: 'Fortran teve grande uso científico.', weight: 10 },
        { word: 'COBOL', category: 'Linguagens', h1: 'Linguagem ligada à área administrativa e de negócios.', h2: 'É muito lembrada em sistemas corporativos.', h3: 'Tem 5 letras e começa com C.', explanation: 'COBOL marcou a computação empresarial.', weight: 10 }
      ]
    },
    {
      id: 'set-futuro',
      title: 'Fase 2 - Era Digital e Inteligência Artificial',
      description: 'Descubra como os computadores chegaram aos dias atuais.',
      theme: 'A Jornada do Computador',
      intro: 'Você recebeu um novo caso: entender como os computadores ficaram pequenos, conectados e inteligentes.',
      maxWordsPerGame: 6,
      sortOrder: 2,
      items: [
        { word: 'MICROPROCESSADOR', category: 'Evolução', h1: 'Peça que ajudou a popularizar o computador pessoal.', h2: 'Fica ligada ao processamento central.', h3: 'É uma palavra longa que começa com M.', explanation: 'O microprocessador colocou grande poder em um chip pequeno.', weight: 16 },
        { word: 'MEMORIA', category: 'Fundamentos', h1: 'Guarda dados e instruções.', h2: 'Sem isso o computador não lembra do que está fazendo.', h3: 'Tem 7 letras e começa com M.', explanation: 'Memória armazena informações durante o processamento.', weight: 10 },
        { word: 'CONTROLE', category: 'Fundamentos', h1: 'Organiza a execução das tarefas do sistema.', h2: 'Coordena partes e etapas dentro do computador.', h3: 'Começa com C e tem 8 letras.', explanation: 'A unidade de controle coordena operações.', weight: 11 },
        { word: 'NUVEM', category: 'Tecnologias atuais', h1: 'Permite acessar recursos pela internet.', h2: 'Não fica dentro do gabinete do computador.', h3: 'Tem 5 letras.', explanation: 'Computação em nuvem permite uso remoto de serviços.', weight: 12 },
        { word: 'INTELIGENCIA', category: 'Tecnologias atuais', h1: 'Capacidade de aprender, reconhecer padrões e tomar decisões.', h2: 'Quando aparece junto de “artificial”, ganha ainda mais sentido.', h3: 'Começa com I e tem 12 letras.', explanation: 'Inteligência artificial é uma marca da era atual.', weight: 18 },
        { word: 'CONECTIVIDADE', category: 'Impacto', h1: 'Liga pessoas, dispositivos e sistemas.', h2: 'É muito importante para redes e comunicação.', h3: 'Começa com C e tem 13 letras.', explanation: 'A conectividade ampliou a comunicação global.', weight: 13 }
      ]
    }
  ];

  for (const set of sets) {
    await query(
      `INSERT INTO challenge_sets (id, title, description, theme, intro, max_words_per_game, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [set.id, set.title, set.description, set.theme, set.intro, set.maxWordsPerGame, set.sortOrder]
    );

    let order = 1;
    for (const item of set.items) {
      await query(
        `INSERT INTO challenges (
          id, challenge_set_id, word, category, hint_primary, hint_secondary, hint_tertiary,
          explanation, weight, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          nanoid(),
          set.id,
          normalizeWord(item.word),
          item.category,
          item.h1,
          item.h2,
          item.h3,
          item.explanation,
          Number(item.weight || 10),
          order++
        ]
      );
    }
  }
}

export async function initDatabase() {
  await createTables();
  await seedClasses();
  await seedUsers();
  await seedChallengeSets();
}

export async function getUserByUsername(username) {
  const result = await query(
    `SELECT u.id, u.name, u.username, u.password_hash, u.role, u.class_id AS "classId",
            c.name AS "className", c.code AS "classCode", c.color AS "classColor"
     FROM app_users u
     LEFT JOIN classes c ON c.id = u.class_id
     WHERE u.username = $1`,
    [username]
  );
  return result.rows[0] || null;
}

export async function verifyUserPassword(username, password) {
  const user = await getUserByUsername(username);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return null;
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    classId: user.classId,
    className: user.className,
    classCode: user.classCode,
    classColor: user.classColor
  };
}

export async function getDashboardSummary() {
  const [classes, students, sets, results] = await Promise.all([
    query(`SELECT COUNT(*)::int AS total FROM classes`),
    query(`SELECT COUNT(*)::int AS total FROM app_users WHERE role = 'student'`),
    query(`SELECT COUNT(*)::int AS total FROM challenge_sets WHERE is_active = TRUE`),
    query(`SELECT COUNT(*)::int AS total FROM game_results`)
  ]);

  return {
    totalClasses: classes.rows[0].total,
    totalStudents: students.rows[0].total,
    totalChallengeSets: sets.rows[0].total,
    totalMatches: results.rows[0].total
  };
}

export async function listClasses() {
  const result = await query(
    `SELECT c.id, c.name, c.code, c.color,
            COUNT(u.id)::int AS "studentCount"
     FROM classes c
     LEFT JOIN app_users u ON u.class_id = c.id AND u.role = 'student'
     GROUP BY c.id, c.name, c.code, c.color
     ORDER BY c.name`
  );
  return result.rows;
}

export async function createClass(payload) {
  const item = {
    id: payload.id || nanoid(),
    name: String(payload.name || '').trim(),
    code: String(payload.code || '').trim().toUpperCase(),
    color: payload.color || '#ffd166'
  };
  if (!item.name || !item.code) throw new Error('Informe nome e código da turma.');

  const result = await query(
    `INSERT INTO classes (id, name, code, color) VALUES ($1, $2, $3, $4)
     RETURNING id, name, code, color`,
    [item.id, item.name, item.code, item.color]
  );
  return result.rows[0];
}

export async function updateClass(id, payload) {
  const result = await query(
    `UPDATE classes SET name = $2, code = $3, color = $4
     WHERE id = $1
     RETURNING id, name, code, color`,
    [id, String(payload.name || '').trim(), String(payload.code || '').trim().toUpperCase(), payload.color || '#ffd166']
  );
  return result.rows[0] || null;
}

export async function listStudents() {
  const result = await query(
    `SELECT u.id, u.name, u.username, u.role, u.class_id AS "classId", c.name AS "className"
     FROM app_users u
     LEFT JOIN classes c ON c.id = u.class_id
     WHERE u.role = 'student'
     ORDER BY c.name NULLS LAST, u.name`
  );
  return result.rows;
}

export async function createStudent(payload) {
  const item = {
    id: payload.id || nanoid(),
    name: String(payload.name || '').trim(),
    username: String(payload.username || '').trim().toLowerCase(),
    password: String(payload.password || '').trim(),
    classId: payload.classId || null
  };
  if (!item.name || !item.username || !item.password || !item.classId) {
    throw new Error('Informe nome, usuário, senha e turma do aluno.');
  }
  const passwordHash = await bcrypt.hash(item.password, 10);
  const result = await query(
    `INSERT INTO app_users (id, name, username, password_hash, role, class_id)
     VALUES ($1, $2, $3, $4, 'student', $5)
     RETURNING id, name, username, class_id AS "classId"`,
    [item.id, item.name, item.username, passwordHash, item.classId]
  );
  return result.rows[0];
}

export async function updateStudent(id, payload) {
  const current = await query(`SELECT * FROM app_users WHERE id = $1 AND role = 'student'`, [id]);
  if (current.rowCount === 0) return null;
  const row = current.rows[0];
  const passwordHash = payload.password
    ? await bcrypt.hash(String(payload.password), 10)
    : row.password_hash;

  const result = await query(
    `UPDATE app_users
     SET name = $2, username = $3, password_hash = $4, class_id = $5
     WHERE id = $1
     RETURNING id, name, username, class_id AS "classId"`,
    [id, payload.name || row.name, (payload.username || row.username).toLowerCase(), passwordHash, payload.classId || row.class_id]
  );
  return result.rows[0];
}

export async function listChallengeSets() {
  const result = await query(
    `SELECT cs.id, cs.title, cs.description, cs.theme, cs.intro, cs.max_words_per_game AS "maxWordsPerGame",
            cs.is_active AS "isActive", cs.sort_order AS "sortOrder",
            COUNT(ch.id)::int AS "challengeCount"
     FROM challenge_sets cs
     LEFT JOIN challenges ch ON ch.challenge_set_id = cs.id
     GROUP BY cs.id
     ORDER BY cs.sort_order, cs.title`
  );
  return result.rows;
}

export async function getChallengeSetById(id) {
  const setResult = await query(
    `SELECT id, title, description, theme, intro, max_words_per_game AS "maxWordsPerGame",
            is_active AS "isActive", sort_order AS "sortOrder"
     FROM challenge_sets
     WHERE id = $1`,
    [id]
  );
  if (setResult.rowCount === 0) return null;

  const challengesResult = await query(
    `SELECT id, word, category, hint_primary AS "hintPrimary", hint_secondary AS "hintSecondary",
            hint_tertiary AS "hintTertiary", explanation, weight, sort_order AS "sortOrder"
     FROM challenges
     WHERE challenge_set_id = $1
     ORDER BY sort_order, word`,
    [id]
  );

  return { ...setResult.rows[0], items: challengesResult.rows };
}

export async function createChallengeSet(payload) {
  const item = {
    id: payload.id || nanoid(),
    title: String(payload.title || '').trim(),
    description: String(payload.description || ''),
    theme: String(payload.theme || 'A Jornada do Computador'),
    intro: String(payload.intro || ''),
    maxWordsPerGame: Number(payload.maxWordsPerGame || 6),
    isActive: payload.isActive !== false,
    sortOrder: Number(payload.sortOrder || 0)
  };
  if (!item.title) throw new Error('Informe o título da fase/aula.');

  const result = await query(
    `INSERT INTO challenge_sets (id, title, description, theme, intro, max_words_per_game, is_active, sort_order)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     RETURNING id, title, description, theme, intro, max_words_per_game AS "maxWordsPerGame",
               is_active AS "isActive", sort_order AS "sortOrder"`,
    [item.id, item.title, item.description, item.theme, item.intro, item.maxWordsPerGame, item.isActive, item.sortOrder]
  );
  return result.rows[0];
}

function sanitizeChallengeItem(item, index) {
  return {
    id: item.id || nanoid(),
    word: normalizeWord(item.word),
    category: String(item.category || 'Geral'),
    hintPrimary: String(item.hintPrimary || ''),
    hintSecondary: String(item.hintSecondary || ''),
    hintTertiary: String(item.hintTertiary || ''),
    explanation: String(item.explanation || ''),
    weight: Number(item.weight || 10),
    sortOrder: Number(item.sortOrder || index + 1)
  };
}

export async function saveChallengeSetContent(id, payload) {
  const set = {
    title: String(payload.title || '').trim(),
    description: String(payload.description || ''),
    theme: String(payload.theme || 'A Jornada do Computador'),
    intro: String(payload.intro || ''),
    maxWordsPerGame: Number(payload.maxWordsPerGame || 6),
    isActive: payload.isActive !== false,
    sortOrder: Number(payload.sortOrder || 0)
  };

  await query(
    `UPDATE challenge_sets
     SET title = $2, description = $3, theme = $4, intro = $5, max_words_per_game = $6,
         is_active = $7, sort_order = $8, updated_at = NOW()
     WHERE id = $1`,
    [id, set.title, set.description, set.theme, set.intro, set.maxWordsPerGame, set.isActive, set.sortOrder]
  );

  await query(`DELETE FROM challenges WHERE challenge_set_id = $1`, [id]);

  const items = (payload.items || []).map(sanitizeChallengeItem);
  for (const item of items) {
    await query(
      `INSERT INTO challenges (
        id, challenge_set_id, word, category, hint_primary, hint_secondary, hint_tertiary,
        explanation, weight, sort_order
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [item.id, id, item.word, item.category, item.hintPrimary, item.hintSecondary, item.hintTertiary, item.explanation, item.weight, item.sortOrder]
    );
  }

  return getChallengeSetById(id);
}

export async function getGamePayload(challengeSetId, limit) {
  const set = await getChallengeSetById(challengeSetId);
  if (!set) throw new Error('Fase/aula não encontrada.');

  const selected = await query(
    `SELECT id, word, category, hint_primary AS "hintPrimary", hint_secondary AS "hintSecondary",
            hint_tertiary AS "hintTertiary", explanation, weight, sort_order AS "sortOrder"
     FROM challenges
     WHERE challenge_set_id = $1
     ORDER BY RANDOM()
     LIMIT $2`,
    [challengeSetId, Number(limit || set.maxWordsPerGame || 6)]
  );

  return {
    challengeSet: {
      id: set.id,
      title: set.title,
      description: set.description,
      theme: set.theme,
      intro: set.intro,
      maxWordsPerGame: set.maxWordsPerGame
    },
    words: selected.rows
  };
}

export async function addGameResult(entry) {
  const result = await query(
    `INSERT INTO game_results (
      id, user_id, class_id, challenge_set_id, student_name, username, score, time_seconds, hits, mistakes
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
    RETURNING id, user_id AS "userId", class_id AS "classId", challenge_set_id AS "challengeSetId",
              student_name AS "studentName", username, score, time_seconds AS "timeSeconds",
              hits, mistakes, created_at AS "createdAt"`,
    [
      entry.id || nanoid(),
      entry.userId,
      entry.classId,
      entry.challengeSetId,
      entry.studentName,
      entry.username,
      Number(entry.score || 0),
      Number(entry.timeSeconds || 0),
      Number(entry.hits || 0),
      Number(entry.mistakes || 0)
    ]
  );
  return result.rows[0];
}

export async function getRanking({ classId, challengeSetId, limit = 20 }) {
  const params = [];
  let where = 'WHERE 1=1';
  if (classId) {
    params.push(classId);
    where += ` AND gr.class_id = $${params.length}`;
  }
  if (challengeSetId) {
    params.push(challengeSetId);
    where += ` AND gr.challenge_set_id = $${params.length}`;
  }
  params.push(Number(limit));

  const result = await query(
    `SELECT gr.id, gr.student_name AS "studentName", gr.username, gr.score,
            gr.time_seconds AS "timeSeconds", gr.hits, gr.mistakes, gr.created_at AS "createdAt",
            c.name AS "className", cs.title AS "challengeSetTitle"
     FROM game_results gr
     LEFT JOIN classes c ON c.id = gr.class_id
     LEFT JOIN challenge_sets cs ON cs.id = gr.challenge_set_id
     ${where}
     ORDER BY gr.score DESC, gr.time_seconds ASC, gr.created_at ASC
     LIMIT $${params.length}`,
    params
  );
  return result.rows;
}

export async function resetRanking({ classId, challengeSetId }) {
  const params = [];
  let where = 'WHERE 1=1';
  if (classId) {
    params.push(classId);
    where += ` AND class_id = $${params.length}`;
  }
  if (challengeSetId) {
    params.push(challengeSetId);
    where += ` AND challenge_set_id = $${params.length}`;
  }
  const result = await query(`DELETE FROM game_results ${where}` , params);
  return { deletedCount: result.rowCount };
}
