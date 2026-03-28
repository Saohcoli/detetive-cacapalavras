export default function ClueCard({ challenge, index, selected, solved }) {
  const hint = challenge.hints[challenge.hintLevel] || challenge.hints[0] || "Sem pista.";

  return (
    <div className={`clue-card ${selected ? "selected" : ""} ${solved ? "solved" : ""}`}>
      <div className="clue-card-top">
        <span className="badge">Pista {index + 1}</span>
        <span className="weight-chip">{challenge.weight} pts</span>
      </div>
      <h3>{challenge.category}</h3>
      <p>{hint}</p>
      <div className="clue-footer">
        <span>Nível da pista: {challenge.hintLevel + 1}/3</span>
        {solved && <span className="success-text">Resolvida</span>}
      </div>
    </div>
  );
}
