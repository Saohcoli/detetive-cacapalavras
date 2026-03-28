import { useEffect, useMemo, useState } from "react";
import ClueCard from "../components/ClueCard";
import WordCard from "../components/WordCard";

function shuffleText(text) {
  const letters = text.split("");
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  const mixed = letters.join("");
  return mixed === text ? letters.reverse().join("") : mixed;
}

export default function GamePage({ apiUrl }) {
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const [challengeSets, setChallengeSets] = useState([]);
  const [selectedSetId, setSelectedSetId] = useState("");
  const [loading, setLoading] = useState(true);
  const [story, setStory] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [answers, setAnswers] = useState({});
  const [feedback, setFeedback] = useState("");
  const [score, setScore] = useState(0);
  const [hits, setHits] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`${apiUrl}/api/challenge-sets`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => response.json())
      .then((data) => {
        const activeSets = (data || []).filter((item) => item.isActive);
        setChallengeSets(activeSets);
        if (activeSets[0]) setSelectedSetId(activeSets[0].id);
      })
      .finally(() => setLoading(false));
  }, [apiUrl, token]);

  async function loadGame(challengeSetId = selectedSetId) {
    if (!challengeSetId) return;
    setLoading(true);
    setSelectedId(null);
    setAnswers({});
    setFeedback("");
    setScore(0);
    setHits(0);
    setMistakes(0);
    setFinished(false);
    setStartedAt(Date.now());

    const response = await fetch(`${apiUrl}/api/game?challengeSetId=${challengeSetId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    const words = (data.words || []).map((item) => ({
      ...item,
      mixed: shuffleText(item.word),
      hints: [item.hintPrimary, item.hintSecondary, item.hintTertiary].filter(Boolean),
      hintLevel: 0
    }));
    setStory({ ...data, words });
    setLoading(false);
  }

  useEffect(() => {
    if (selectedSetId) loadGame(selectedSetId);
  }, [selectedSetId]);

  const solvedCount = useMemo(() => Object.values(answers).filter(Boolean).length, [answers]);

  useEffect(() => {
    async function saveResult() {
      if (!story || solvedCount !== story.words.length || finished || saving) return;
      setFinished(true);
      setSaving(true);
      const timeSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      try {
        await fetch(`${apiUrl}/api/results`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            challengeSetId: story.challengeSet.id,
            score,
            timeSeconds,
            hits,
            mistakes
          })
        });
      } finally {
        setSaving(false);
      }
      setFeedback(`Caso resolvido! Pontuação final: ${score} pontos em ${timeSeconds} segundos.`);
    }
    saveResult();
  }, [solvedCount, story, finished, saving, startedAt, apiUrl, token, score, hits, mistakes]);

  function increaseHintLevel(wordId) {
    setStory((current) => ({
      ...current,
      words: current.words.map((item) =>
        item.id === wordId
          ? { ...item, hintLevel: Math.min(item.hints.length - 1, item.hintLevel + 1) }
          : item
      )
    }));
  }

  function tryWord(wordId) {
    if (!selectedId || !story) {
      setFeedback("Escolha uma pista antes de tentar a resposta.");
      return;
    }

    const clue = story.words.find((item) => item.id === selectedId);
    const candidate = story.words.find((item) => item.id === wordId);
    if (!clue || !candidate) return;

    if (clue.id === candidate.id && !answers[clue.id]) {
      setAnswers((current) => ({ ...current, [clue.id]: true }));
      setScore((current) => current + Number(clue.weight || 0));
      setHits((current) => current + 1);
      setFeedback(`Acertou! ${clue.explanation}`);
      setSelectedId(null);
      return;
    }

    setMistakes((current) => current + 1);
    setScore((current) => Math.max(0, current - Math.max(1, Math.ceil((clue.weight || 6) / 4))));
    increaseHintLevel(clue.id);
    setFeedback("Ainda não é essa. A pista ficou um pouco mais forte para te ajudar.");
  }

  if (loading && !story) {
    return <main className="page"><div className="panel">Carregando agência...</div></main>;
  }

  return (
    <main className="page">
      <section className="panel hero hero-stack">
        <div>
          <div className="badge large">Missão do dia</div>
          <h1>Olá, {user?.name}</h1>
          <p>Escolha uma fase, leia a pista e encontre a palavra embaralhada correta.</p>
        </div>
        <div className="selector-row">
          <label>
            Fase / aula
            <select value={selectedSetId} onChange={(e) => setSelectedSetId(e.target.value)}>
              {challengeSets.map((item) => (
                <option key={item.id} value={item.id}>{item.title}</option>
              ))}
            </select>
          </label>
          <button className="ghost-button" onClick={() => loadGame(selectedSetId)}>Reiniciar fase</button>
        </div>
      </section>

      {story && (
        <>
          <section className="hero panel">
            <div>
              <div className="badge large">{story.challengeSet.theme}</div>
              <h2>{story.storyTitle}</h2>
              <p>{story.intro}</p>
            </div>
            <div className="score-box">
              <div>Pontuação: <strong>{score}</strong></div>
              <div>Acertos: <strong>{hits}</strong></div>
              <div>Erros: <strong>{mistakes}</strong></div>
              <div>Resolvidas: <strong>{solvedCount}/{story.words.length}</strong></div>
            </div>
          </section>

          <section className="game-grid">
            <div className="panel">
              <h2>📁 Arquivo de pistas</h2>
              <p>As pistas não revelam a resposta. Elas só te colocam no caminho certo.</p>
              <div className="clue-list">
                {story.words.map((item, index) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`clue-wrapper ${selectedId === item.id ? "active" : ""} ${answers[item.id] ? "done" : ""}`}
                    onClick={() => !answers[item.id] && setSelectedId(item.id)}
                  >
                    <ClueCard
                      challenge={item}
                      index={index}
                      selected={selectedId === item.id}
                      solved={!!answers[item.id]}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="panel">
              <h2>🔐 Palavras embaralhadas</h2>
              <p>Selecione uma pista e depois clique na palavra que combina com ela.</p>
              <div className="word-grid">
                {story.words.map((item) => (
                  <WordCard
                    key={item.id}
                    value={item.mixed}
                    selected={selectedId === item.id}
                    solved={!!answers[item.id]}
                    onClick={() => tryWord(item.id)}
                  />
                ))}
              </div>

              <div className="feedback-box">{feedback || "Aguardando a próxima descoberta..."}</div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
