import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { api } from "../services/api";
import "../styles/auth.css"; // Mantém o seu estilo original perfeito

export default function Register() {
  const nav = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState(""); // Adicionado para o escopo
  const [loading, setLoading] = useState(false);

  async function handleRegister(e) {
    e.preventDefault();

    // Validação local exigida no escopo do trabalho
    if (password !== confirmPassword) {
      alert("As senhas não coincidem!");
      return;
    }

    setLoading(true);

    try {
      // Envia os dados estruturados para a API do NestJS
      await api.post("/auth/register", {
        name,
        email,
        phone,
        password,
      });

      // Alerta atualizado conforme a regra de aprovação do Admin
      alert("Cadastro realizado com sucesso! Aguarde a aprovação do Administrador para poder logar.");
      nav("/");
    } catch (err) {
      // Diagnóstico preciso do erro na tela
      if (err.response) {
        alert(`Erro do Servidor (${err.response.status}): ${JSON.stringify(err.response.data)}`);
      } else if (err.request) {
        alert("Sem resposta do servidor! O CORS pode estar desativado no backend ou a porta está errada.");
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
        <form className="auth-card" onSubmit={handleRegister}>
          <h1>Criar conta</h1>

          <input 
            type="text"
            placeholder="Nome" 
            value={name}
            onChange={(e) => setName(e.target.value)} 
            required
          />
          
          <input 
            type="email"
            placeholder="Email" 
            value={email}
            onChange={(e) => setEmail(e.target.value)} 
            required
          />
          
          <input 
            type="tel"
            placeholder="Telefone" 
            value={phone}
            onChange={(e) => setPhone(e.target.value)} 
            required
          />
          
          <input 
            type="password" 
            placeholder="Senha" 
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
            required
          />

          {/* Campo novo de Confirmar Senha adicionado no formulário */}
          <input 
            type="password" 
            placeholder="Confirmar Senha" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)} 
            required
          />

          <button type="submit" className={`auth-btn ${loading ? "loading" : ""}`} disabled={loading}>
            {loading ? "Criando..." : "Registrar"}
          </button>

          <div className="auth-links">
            <Link to="/">Já tenho conta</Link>
            <a>Esqueci senha</a>
          </div>
        </form>
      </div>
    </>
  );
}