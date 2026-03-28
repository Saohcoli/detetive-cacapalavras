import { useEffect, useState } from "react";

export default function RankingPage({ apiUrl }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [classes, setClasses] = useState([]);
  const [challengeSets, setChallengeSets] = useState([]);
  const [classId, setClassId] = useState(user?.classId || "");
  const [challengeSetId, setChallengeSetId] = useState("");
  const [ranking, setRanking] = useState([]);

  useEffect(() => {
    fetch(`${apiUrl}/api/classes`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then(setClasses);

    fetch(`${apiUrl}/api/challenge-sets`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then(setChallengeSets);
  }, [apiUrl, token]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (classId) params.set("classId", classId);
    if (challengeSetId) params.set("challengeSetId", challengeSetId);

    fetch(`${apiUrl}/api/ranking?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((response) => response.json())
      .then(setRanking);
  }, [apiUrl, token, classId, challengeSetId]);

  return (
    <main className="page">
      <section className="panel">
        <div className="split-header">
          <div>
            <h1>🏆 Ranking dos Detetives</h1>
            <p>Filtre por turma e por fase para acompanhar o desempenho.</p>
          </div>
          <div className="selector-row compact">
            <label>
              Turma
              <select value={classId} onChange={(e) => setClassId(e.target.value)}>
                <option value="">Todas</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <label>
              Fase
              <select value={challengeSetId} onChange={(e) => setChallengeSetId(e.target.value)}>
                <option value="">Todas</option>
                {challengeSets.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="ranking-table">
          <div className="ranking-row header rich">
            <span>#</span>
            <span>Aluno</span>
            <span>Turma</span>
            <span>Fase</span>
            <span>Pontos</span>
            <span>Tempo</span>
            <span>Acertos</span>
            <span>Erros</span>
          </div>

          {ranking.map((item, index) => (
            <div className="ranking-row rich" key={item.id}>
              <span>{index + 1}</span>
              <span>{item.studentName}</span>
              <span>{item.className || "-"}</span>
              <span>{item.challengeSetTitle || "-"}</span>
              <span>{item.score}</span>
              <span>{item.timeSeconds}s</span>
              <span>{item.hits}</span>
              <span>{item.mistakes}</span>
            </div>
          ))}

          {ranking.length === 0 && <div className="empty-state">Nenhum resultado encontrado para esse filtro.</div>}
        </div>
      </section>
    </main>
  );
}
