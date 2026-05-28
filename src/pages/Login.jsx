import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../services/api";
import "../styles/auth.css";

export default function Login() {
  const nav = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);

    try {
      // Envia os dados de autenticação para o NestJS
      const response = await api.post("/auth/login", {
        email,
        password,
      });

      // CORREÇÃO: Salvando o 'access_token' correto que vem do seu backend
      if (response.data && response.data.access_token) {
        localStorage.setItem("token", response.data.access_token);
      }

      alert("Login realizado com sucesso!");
      nav("/dashboard"); // Redireciona direto para a Dashboard com a tabela
    } catch (err) {
      // Diagnóstico preciso do erro de login na tela
      if (err.response) {
        // O backend respondeu com erro (Ex: 401 Não Autorizado / Senha incorreta)
        alert(`Erro de Autenticação (${err.response.status}): ${err.response.data?.message || "E-mail ou senha incorretos."}`);
      } else if (err.request) {
        // Sem resposta (Porta errada ou CORS)
        alert("Sem resposta do servidor. O backend está ligado na porta correta?");
      } else {
        alert(`Erro na requisição: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="bg" />

      <div className="auth-container">
        <form className="auth-card" onSubmit={handleLogin}>
          <h1>Acessar Sistema</h1>

          <input 
            type="email"
            placeholder="E-mail" 
            value={email}
            onChange={(e) => setEmail(e.target.value)} 
            required
          />
          
          <input 
            type="password" 
            placeholder="Senha" 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
            required
          />

          <button type="submit" className={`auth-btn ${loading ? "loading" : ""}`} disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </button>

          <div className="auth-links">
            <Link to="/register">Criar uma conta</Link>
            <a>Esqueci senha</a>
          </div>
        </form>
      </div>
    </>
  );
}