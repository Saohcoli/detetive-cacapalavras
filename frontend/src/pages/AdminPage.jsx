import { useEffect, useMemo, useState } from "react";

const emptySet = {
  id: "",
  title: "",
  description: "",
  theme: "A Jornada do Computador",
  intro: "",
  maxWordsPerGame: 6,
  isActive: true,
  sortOrder: 0,
  items: []
};

const emptyStudent = { name: "", username: "", password: "123456", classId: "" };
const emptyClass = { name: "", code: "", color: "#ffd166" };

export default function AdminPage({ apiUrl }) {
  const token = localStorage.getItem("token");
  const [dashboard, setDashboard] = useState(null);
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [challengeSets, setChallengeSets] = useState([]);
  const [selectedSetId, setSelectedSetId] = useState("");
  const [editor, setEditor] = useState(emptySet);
  const [message, setMessage] = useState("");
  const [studentForm, setStudentForm] = useState(emptyStudent);
  const [classForm, setClassForm] = useState(emptyClass);
  const [resetClassId, setResetClassId] = useState("");
  const [resetSetId, setResetSetId] = useState("");

  async function loadDashboard() {
    const response = await fetch(`${apiUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    setDashboard(data.summary);
    setClasses(data.classes || []);
    setStudents(data.students || []);
    setChallengeSets(data.challengeSets || []);
    if (!selectedSetId && data.challengeSets?.[0]) {
      setSelectedSetId(data.challengeSets[0].id);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    if (!selectedSetId) return;
    fetch(`${apiUrl}/api/challenge-sets/${selectedSetId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((response) => response.json())
      .then((data) => setEditor(data?.id ? data : emptySet));
  }, [selectedSetId, apiUrl, token]);

  const summaryCards = useMemo(() => ([
    { label: "Turmas", value: dashboard?.totalClasses || 0, icon: "🎓" },
    { label: "Alunos", value: dashboard?.totalStudents || 0, icon: "🧒" },
    { label: "Fases", value: dashboard?.totalChallengeSets || 0, icon: "🗂️" },
    { label: "Partidas", value: dashboard?.totalMatches || 0, icon: "🏁" }
  ]), [dashboard]);

  function updateItem(index, field, value) {
    setEditor((current) => {
      const items = [...current.items];
      items[index] = { ...items[index], [field]: value };
      return { ...current, items };
    });
  }

  function addChallenge() {
    setEditor((current) => ({
      ...current,
      items: [
        ...current.items,
        {
          word: "",
          category: "Nova",
          hintPrimary: "",
          hintSecondary: "",
          hintTertiary: "",
          explanation: "",
          weight: 10,
          sortOrder: current.items.length + 1
        }
      ]
    }));
  }

  async function saveSet() {
    const response = await fetch(`${apiUrl}/api/challenge-sets/${selectedSetId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(editor)
    });
    const data = await response.json();
    setMessage(data.message || "Fase salva com sucesso.");
    if (data.id) setEditor(data);
    loadDashboard();
  }

  async function createSet() {
    const response = await fetch(`${apiUrl}/api/challenge-sets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ title: `Nova Fase ${challengeSets.length + 1}`, sortOrder: challengeSets.length + 1 })
    });
    const data = await response.json();
    if (data.id) {
      setSelectedSetId(data.id);
      loadDashboard();
    }
  }

  async function createStudent() {
    const response = await fetch(`${apiUrl}/api/students`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(studentForm)
    });
    const data = await response.json();
    setMessage(data.message || "Aluno criado com sucesso.");
    setStudentForm(emptyStudent);
    loadDashboard();
  }

  async function createClassroom() {
    const response = await fetch(`${apiUrl}/api/classes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(classForm)
    });
    const data = await response.json();
    setMessage(data.message || "Turma criada com sucesso.");
    setClassForm(emptyClass);
    loadDashboard();
  }

  async function resetRanking() {
    const response = await fetch(`${apiUrl}/api/ranking/reset`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ classId: resetClassId || undefined, challengeSetId: resetSetId || undefined })
    });
    const data = await response.json();
    setMessage(`Ranking resetado. Registros removidos: ${data.deletedCount || 0}`);
    loadDashboard();
  }

  return (
    <main className="page admin-page">
      <section className="panel">
        <div className="split-header">
          <div>
            <h1>🧪 Painel do Professor</h1>
            <p>Gerencie turmas, alunos, pesos, pistas e fases do jogo.</p>
          </div>
          <button className="primary-button" onClick={createSet}>Criar nova fase</button>
        </div>

        <div className="dashboard-grid">
          {summaryCards.map((card) => (
            <div key={card.label} className="metric-card">
              <div className="metric-icon">{card.icon}</div>
              <strong>{card.value}</strong>
              <span>{card.label}</span>
            </div>
          ))}
        </div>

        {message && <div className="feedback-box">{message}</div>}
      </section>

      <section className="game-grid admin-grid">
        <div className="panel">
          <h2>🎓 Turmas</h2>
          <div className="mini-list">
            {classes.map((item) => (
              <div className="mini-card" key={item.id}>
                <div className="mini-title">{item.name}</div>
                <div className="mini-sub">Código: {item.code} • Alunos: {item.studentCount}</div>
              </div>
            ))}
          </div>
          <div className="admin-form compact-form">
            <label>Nome<input value={classForm.name} onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} /></label>
            <label>Código<input value={classForm.code} onChange={(e) => setClassForm({ ...classForm, code: e.target.value })} /></label>
            <label>Cor<input type="color" value={classForm.color} onChange={(e) => setClassForm({ ...classForm, color: e.target.value })} /></label>
            <button className="ghost-button" onClick={createClassroom}>Cadastrar turma</button>
          </div>
        </div>

        <div className="panel">
          <h2>🧒 Cadastro de alunos</h2>
          <div className="mini-list scrollable">
            {students.map((item) => (
              <div className="mini-card" key={item.id}>
                <div className="mini-title">{item.name}</div>
                <div className="mini-sub">@{item.username} • {item.className || "Sem turma"}</div>
              </div>
            ))}
          </div>
          <div className="admin-form compact-form">
            <label>Nome<input value={studentForm.name} onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} /></label>
            <label>Usuário<input value={studentForm.username} onChange={(e) => setStudentForm({ ...studentForm, username: e.target.value })} /></label>
            <label>Senha<input value={studentForm.password} onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} /></label>
            <label>
              Turma
              <select value={studentForm.classId} onChange={(e) => setStudentForm({ ...studentForm, classId: e.target.value })}>
                <option value="">Selecione</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <button className="ghost-button" onClick={createStudent}>Cadastrar aluno</button>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="split-header">
          <div>
            <h2>🗂️ Editor de fases e desafios</h2>
            <p>As pistas devem aproximar o aluno da resposta, sem entregar a palavra correta.</p>
          </div>
          <label>
            Fase ativa no editor
            <select value={selectedSetId} onChange={(e) => setSelectedSetId(e.target.value)}>
              {challengeSets.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
        </div>

        <div className="admin-form">
          <label>Título<input value={editor.title || ""} onChange={(e) => setEditor({ ...editor, title: e.target.value })} /></label>
          <label>Tema<input value={editor.theme || ""} onChange={(e) => setEditor({ ...editor, theme: e.target.value })} /></label>
          <label>Descrição<textarea value={editor.description || ""} onChange={(e) => setEditor({ ...editor, description: e.target.value })} /></label>
          <label>Introdução da missão<textarea value={editor.intro || ""} onChange={(e) => setEditor({ ...editor, intro: e.target.value })} /></label>
          <div className="selector-row compact">
            <label>Máx. palavras<input type="number" value={editor.maxWordsPerGame || 6} onChange={(e) => setEditor({ ...editor, maxWordsPerGame: Number(e.target.value) })} /></label>
            <label>Ordem<input type="number" value={editor.sortOrder || 0} onChange={(e) => setEditor({ ...editor, sortOrder: Number(e.target.value) })} /></label>
            <label className="checkbox-row"><input type="checkbox" checked={editor.isActive !== false} onChange={(e) => setEditor({ ...editor, isActive: e.target.checked })} />Fase ativa</label>
          </div>
        </div>

        <div className="actions">
          <button className="primary-button" onClick={addChallenge}>Adicionar desafio</button>
          <button className="ghost-button" onClick={saveSet}>Salvar fase</button>
        </div>

        <div className="admin-list">
          {(editor.items || []).map((item, index) => (
            <div className="admin-card" key={`${item.id || index}-${index}`}>
              <h3>Desafio {index + 1}</h3>
              <div className="admin-form compact-form two-cols">
                <label>Palavra<input value={item.word || ""} onChange={(e) => updateItem(index, "word", e.target.value)} /></label>
                <label>Categoria<input value={item.category || ""} onChange={(e) => updateItem(index, "category", e.target.value)} /></label>
                <label>Peso<input type="number" value={item.weight || 10} onChange={(e) => updateItem(index, "weight", Number(e.target.value))} /></label>
                <label>Ordem<input type="number" value={item.sortOrder || index + 1} onChange={(e) => updateItem(index, "sortOrder", Number(e.target.value))} /></label>
              </div>
              <label>Pista 1<textarea value={item.hintPrimary || ""} onChange={(e) => updateItem(index, "hintPrimary", e.target.value)} /></label>
              <label>Pista 2<textarea value={item.hintSecondary || ""} onChange={(e) => updateItem(index, "hintSecondary", e.target.value)} /></label>
              <label>Pista 3<textarea value={item.hintTertiary || ""} onChange={(e) => updateItem(index, "hintTertiary", e.target.value)} /></label>
              <label>Explicação final<textarea value={item.explanation || ""} onChange={(e) => updateItem(index, "explanation", e.target.value)} /></label>
            </div>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>🧹 Reset do ranking</h2>
        <p>Você pode apagar todo o ranking ou filtrar por turma e por fase.</p>
        <div className="selector-row compact">
          <label>
            Turma
            <select value={resetClassId} onChange={(e) => setResetClassId(e.target.value)}>
              <option value="">Todas</option>
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label>
            Fase
            <select value={resetSetId} onChange={(e) => setResetSetId(e.target.value)}>
              <option value="">Todas</option>
              {challengeSets.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
            </select>
          </label>
          <button className="ghost-button danger-button" onClick={resetRanking}>Resetar ranking</button>
        </div>
      </section>
    </main>
  );
}
