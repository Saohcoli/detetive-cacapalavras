import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function LoginPage({ apiUrl, onLogin }) {
  const [username, setUsername] = useState("aluno");
  const [password, setPassword] = useState("123456");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      const response = await fetch(`${apiUrl}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.message || "Falha no login.");
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      onLogin(data.user);
      navigate("/jogo");
    } catch {
      setError("Não foi possível conectar ao servidor.");
    }
  }

  return (
    <main className="login-screen">
      <section className="login-card">
        <div className="detective-icon">🕵️‍♂️🔎</div>
        <h1>Detetive das Palavras</h1>
        <p>
          Entre na agência secreta, descubra palavras escondidas e resolva os casos da história da computação.
        </p>
        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Usuário
            <input value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label>
            Senha
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <div className="error-box">{error}</div>}
          <button className="primary-button">Entrar na missão</button>
        </form>
        <div className="tip-box">
          <strong>Aluno teste:</strong> aluno / 123456<br />
          <strong>Professor:</strong> professor / 123456<br />
          <strong>Outros alunos:</strong> alice / 123456 • bruno / 123456
        </div>
      </section>
    </main>
  );
}
