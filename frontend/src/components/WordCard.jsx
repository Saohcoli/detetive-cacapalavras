export default function WordCard({ value, selected, onClick, solved }) {
  return (
    <button
      className={`word-card ${selected ? "selected" : ""} ${solved ? "solved" : ""}`}
      onClick={onClick}
      disabled={solved}
    >
      <span>{value}</span>
    </button>
  );
}
