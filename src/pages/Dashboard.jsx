import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import "./Dashboard.css";

export default function Dashboard() {
  const nav = useNavigate();
  const [activeTab, setActiveTab] = useState("inicio"); 
  const [appointments, setAppointments] = useState([]);
  const [users, setUsers] = useState([]); 
  const [loading, setLoading] = useState(true);

  // Estado do Modo Escuro
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });

  // Estados do Modal de Agendamento (CRUD)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [patientName, setPatientName] = useState("");
  const [doctorName, setDoctorName] = useState("");
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");

  // Estados do Popup Customizado de Alerta/Confirmação
  const [popup, setPopup] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "success",
    onConfirm: null
  });

  // Monitora a alteração do Modo Escuro e injeta a classe no body
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add("dark-theme");
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-theme");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Funções dos Popups Customizados
  function showAlert(title, message, type = "success") {
    setPopup({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: () => setPopup(prev => ({ ...prev, isOpen: false }))
    });
  }

  function showConfirm(title, message, onConfirmAction) {
    setPopup({
      isOpen: true,
      title,
      message,
      type: "confirm",
      onConfirm: () => {
        onConfirmAction();
        setPopup(prev => ({ ...prev, isOpen: false }));
      }
    });
  }

  // Busca os dados iniciais tratando erros isoladamente (Evita o travamento 500)
  async function loadData() {
    setLoading(true);
    const token = localStorage.getItem("token");

    // 1. Busca Agendamentos
    try {
      const resAppointments = await api.get("/appointments", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAppointments(resAppointments.data);
    } catch (appErr) {
      console.error("Erro ao carregar agendamentos:", appErr);
      // Se der erro de token, avisa de forma sutil no console ou alerta
    }

    // 2. Busca Usuários
    try {
      const resUsers = await api.get("/users", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(resUsers.data);
    } catch (userErr) {
      console.error("Erro ao carregar usuários:", userErr);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  // Aprovar Funcionário
  async function handleApproveUser(id) {
    try {
      const token = localStorage.getItem("token");
      await api.patch(`/users/${id}/approve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showAlert("Sucesso!", "Funcionário aprovado com sucesso! Acesso liberado.");
      loadData();
    } catch (err) {
      showAlert("Erro", "Não foi possível aprovar o funcionário.", "error");
      console.error(err);
    }
  }

  // Recusar Funcionário
  async function handleRejectUser(id) {
    showConfirm(
      "Recusar Acesso", 
      "Tem certeza que deseja recusar e excluir essa solicitação de acesso?", 
      async () => {
        try {
          const token = localStorage.getItem("token");
          await api.delete(`/users/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          showAlert("Removido", "Solicitação recusada e removida com sucesso!");
          loadData();
        } catch (err) {
          showAlert("Erro", "Erro ao recusar funcionário no backend.", "error");
          console.error(err);
        }
      }
    );
  }

  // --- Funções do CRUD de Agendamentos ---
  function handleOpenCreateModal() {
    setEditingId(null); 
    setPatientName(""); 
    setDoctorName(""); 
    setType(""); 
    setDate(""); 
    setNotes("");
    setIsModalOpen(true);
  }

  function handleOpenEditModal(app) {
    setEditingId(app.id); 
    setPatientName(app.patientName); 
    setDoctorName(app.doctorName); 
    setType(app.type); 
    setNotes(app.notes || "");
    if (app.date) {
      const localDate = new Date(app.date);
      const year = localDate.getFullYear();
      const month = String(localDate.getMonth() + 1).padStart(2, "0");
      const day = String(localDate.getDate()).padStart(2, "0");
      const hours = String(localDate.getHours()).padStart(2, "0");
      const minutes = String(localDate.getMinutes()).padStart(2, "0");
      setDate(`${year}-${month}-${day}T${hours}:${minutes}`);
    } else { 
      setDate(""); 
    }
    setIsModalOpen(true);
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const isoDate = new Date(date).toISOString();
      const payload = { patientName, doctorName, type, date: isoDate, notes };

      if (editingId) {
        await api.patch(`/appointments/${editingId}`, payload, { headers: { Authorization: `Bearer ${token}` } });
        showAlert("Atualizado", "Agendamento atualizado com sucesso!");
      } else {
        await api.post("/appointments", payload, { headers: { Authorization: `Bearer ${token}` } });
        showAlert("Criado", "Agendamento criado com sucesso!");
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      showAlert("Erro", "Erro ao salvar agendamento no banco de dados.", "error");
    }
  }

  // FUNÇÃO CORRIGIDA: Agora ela expõe o diagnóstico real do erro na tela
  async function handleDelete(id) {
    showConfirm(
      "Excluir Agendamento",
      "Tem certeza que deseja excluir permanentemente este agendamento?",
      async () => {
        try {
          const token = localStorage.getItem("token");
          await api.delete(`/appointments/${id}`, { 
            headers: { Authorization: `Bearer ${token}` } 
          });
          showAlert("Excluído", "Agendamento removido com sucesso!");
          loadData();
        } catch (err) { 
          // Extrai o erro real vindo do NestJS
          const backendMessage = err.response?.data?.message || err.message || "Erro interno do servidor";
          showAlert("Erro ao Remover", `Detalhe do Servidor: ${backendMessage}`, "error");
          console.error("Erro completo ao deletar:", err); 
        }
      }
    );
  }

  function formatDate(dateString) {
    if (!dateString) return "-";
    const d = new Date(dateString);
    return d.toLocaleDateString("pt-BR") + " às " + d.toLocaleTimeString("pt-BR", { hour: '2-digit', minute: '2-digit' });
  }

  return (
    <div className="dashboard-layout">
      {/* Barra Lateral Premium */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <h2>Clínica</h2>
        </div>
        <ul className="sidebar-menu">
          <li className={activeTab === "inicio" ? "active" : ""} onClick={() => setActiveTab("inicio")}>
            <a><span className="menu-icon">🏠</span> Início</a>
          </li>
          <li className={activeTab === "pacientes" ? "active" : ""} onClick={() => setActiveTab("pacientes")}>
            <a><span className="menu-icon">👥</span> Aprovar Usuários</a>
          </li>
          <li className={activeTab === "config" ? "active" : ""} onClick={() => setActiveTab("config")}>
            <a><span className="menu-icon">⚙️</span> Configurações</a>
          </li>
        </ul>
        <button className="btn-logout" onClick={() => { localStorage.removeItem("token"); nav("/"); }}>
          ← Sair do Sistema
        </button>
      </aside>

      {/* Conteúdo Principal */}
      <main className="main-content">
        <header className="topbar">
          <h3>Painel de Controle</h3>
          <div className="user-profile">
            <span>Olá, Administrador</span>
          </div>
        </header>

        <div className="content-body">
          {/* ABA 1: INÍCIO / AGENDAMENTOS */}
          {activeTab === "inicio" && (
            <>
              <div className="stats-grid">
                <div className="stat-card blue-border">
                  <h4>Consultas Ativas</h4>
                  <p>{appointments.length}</p>
                </div>
                <div className="stat-card green-border">
                  <h4>Pacientes Atendidos</h4>
                  <p>148</p>
                </div>
                <div className="stat-card orange-border">
                  <h4>Aguardando Aprovação</h4>
                  <p>{users.filter(u => u.status === "PENDING" || u.status === "pendente").length}</p>
                </div>
              </div>

              <div className="data-table-container">
                <div className="table-header-box">
                  <div>
                    <h3>Próximos Agendamentos</h3>
                    <p className="table-subtitle">Lista de pacientes extraída em tempo real do banco de dados.</p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button className="btn-filter-all">Todos</button>
                    <button className="btn-add" onClick={handleOpenCreateModal}>+ Novo Agendamento</button>
                  </div>
                </div>

                {loading ? (
                  <p className="table-status-text">Carregando consultas...</p>
                ) : appointments.length === 0 ? (
                  <p className="table-status-text">Nenhum agendamento encontrado.</p>
                ) : (
                  <table className="custom-table">
                    <thead>
                      <tr>
                        <th>Paciente</th>
                        <th>Médico</th>
                        <th>Procedimento</th>
                        <th>Data/Hora</th>
                        <th>Observações</th>
                        <th style={{ textAlign: 'center' }}>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {appointments.map(app => (
                        <tr key={app.id}>
                          <td className="patient-name-cell">{app.patientName}</td>
                          <td>{app.doctorName}</td>
                          <td>
                            <span className="procedure-badge">{app.type}</span>
                          </td>
                          <td>{formatDate(app.date)}</td>
                          <td className="notes-cell">{app.notes || "-"}</td>
                          <td>
                            <div className="actions-cell">
                              <button className="btn-action-edit" onClick={() => handleOpenEditModal(app)}>
                                ✏️ Editar
                              </button>
                              <button className="btn-action-delete" onClick={() => handleDelete(app.id)}>
                                Excluir
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </>
          )}

          {/* ABA 2: APROVAR USUÁRIOS */}
          {activeTab === "pacientes" && (
            <div className="data-table-container">
              <div className="table-header-box">
                <div>
                  <h3>Solicitações de Acesso Pendentes</h3>
                  <p className="table-subtitle">Novos funcionários que criaram conta e aguardam liberação.</p>
                </div>
              </div>

              {loading ? (
                <p className="table-status-text">Carregando usuários...</p>
              ) : users.length === 0 ? (
                <p className="table-status-text">Nenhum usuário cadastrado no sistema.</p>
              ) : (
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Nome</th>
                      <th>E-mail</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'center' }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(user => (
                      <tr key={user.id}>
                        <td className="important-cell">{user.name}</td>
                        <td>{user.email}</td>
                        <td>
                          <span className={`status-badge ${user.status === 'APPROVED' || user.status === 'aprovado' ? 'approved' : 'pending'}`}>
                            {user.status}
                          </span>
                        </td>
                        <td>
                          <div className="actions-cell" style={{ justifyContent: 'center' }}>
                            {(user.status === "PENDING" || user.status === "pendente") && (
                              <>
                                <button className="btn-approve-user" onClick={() => handleApproveUser(user.id)}>Aprovar</button>
                                <button className="btn-reject-user" onClick={() => handleRejectUser(user.id)}>Recusar</button>
                              </>
                            )}
                            {(user.status === "APPROVED" || user.status === "aprovado") && <span className="text-muted">Já possui acesso</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ABA 3: CONFIGURAÇÕES */}
          {activeTab === "config" && (
            <div className="config-container">
              <div className="config-card">
                <div className="config-header">
                  <h4>🎨 Aparência do Sistema</h4>
                  <p>Personalize como o painel administrativo aparece para você.</p>
                </div>
                <div className="toggle-control-box">
                  <div className="toggle-text">
                    <span className="toggle-title">Modo Escuro (Dark Mode)</span>
                    <span className="toggle-description">Reduz o cansaço visual mudando o fundo para tons escuros.</span>
                  </div>
                  <label className="switch-premium">
                    <input 
                      type="checkbox" 
                      checked={darkMode} 
                      onChange={(e) => setDarkMode(e.target.checked)} 
                    />
                    <span className="slider-premium round"></span>
                  </label>
                </div>
              </div>

              <div className="config-card">
                <div className="config-header">
                  <h4>🏢 Dados da Clínica</h4>
                  <p>Atualize as informações de exibição do sistema.</p>
                </div>
                <form className="premium-form" onSubmit={(e) => { e.preventDefault(); showAlert("Sucesso", "Configurações da clínica salvas!"); }}>
                  <div className="form-group-premium">
                    <label>Nome da Clínica / Sistema</label>
                    <input type="text" defaultValue="Clínica Saúde Inteligente" placeholder="Ex: Clínica Odontológica" />
                  </div>
                  <div className="form-group-premium">
                    <label>E-mail de Suporte</label>
                    <input type="email" defaultValue="suporte@clinica.com" />
                  </div>
                  <button type="submit" className="btn-save-premium" style={{ width: 'fit-content', marginTop: '8px' }}>Salvar Alterações</button>
                </form>
              </div>

              <div className="config-card">
                <div className="config-header">
                  <h4>📅 Parâmetros de Agendamento</h4>
                  <p>Defina os limites de horários para novos agendamentos.</p>
                </div>
                <form className="premium-form" onSubmit={(e) => { e.preventDefault(); showAlert("Sucesso", "Regras de agendamento updated!"); }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group-premium">
                      <label>Início do Expediente</label>
                      <input type="time" defaultValue="08:00" />
                    </div>
                    <div className="form-group-premium">
                      <label>Fim do Expediente</label>
                      <input type="time" defaultValue="18:00" />
                    </div>
                  </div>
                  <div className="form-group-premium">
                    <label>Intervalo Padrão de Consultas</label>
                    <select className="premium-select">
                      <option value="20">20 minutos</option>
                      <option value="30">30 minutos</option>
                      <option value="60">1 hora</option>
                    </select>
                  </div>
                  <button type="submit" className="btn-save-premium" style={{ width: 'fit-content', marginTop: '8px' }}>Atualizar Regras</button>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* --- MODAL DE ADICIONAR / EDITAR AGENDAMENTO --- */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content-premium">
            <h3>Adicionar/Editar Agendamento</h3>
            <form onSubmit={handleFormSubmit} className="premium-form">
              <div className="form-group-premium">
                <label>Paciente</label>
                <div className="input-with-icon">
                  <span className="input-icon">👤</span>
                  <input type="text" placeholder="Nome do Paciente" value={patientName} onChange={e => setPatientName(e.target.value)} required />
                  {patientName && <span className="input-clear" onClick={() => setPatientName("")}>✕</span>}
                  <span className="input-check">☑</span>
                </div>
              </div>

              <div className="form-group-premium">
                <label>Médico</label>
                <div className="input-with-icon">
                  <input type="text" placeholder="Médico Responsável" value={doctorName} onChange={e => setDoctorName(e.target.value)} required />
                </div>
              </div>

              <div className="form-group-premium">
                <label>Procedimento</label>
                <div className="input-with-icon">
                  <input type="text" placeholder="Tipo de Procedimento" value={type} onChange={e => setType(e.target.value)} required />
                </div>
              </div>

              <div className="form-group-premium">
                <label>Data/Hora</label>
                <div className="input-with-icon">
                  <span className="input-icon">📅</span>
                  <input type="datetime-local" value={date} onChange={e => setDate(e.target.value)} required />
                </div>
              </div>

              <div className="form-group-premium">
                <label>Observações</label>
                <textarea rows="2" placeholder="Observações do atendimento" value={notes} onChange={e => setNotes(e.target.value)}></textarea>
              </div>

              <div className="modal-actions-premium">
                <button type="submit" className="btn-save-premium">✓ Salvar</button>
                <button type="button" className="btn-cancel-premium" onClick={() => setIsModalOpen(false)}>Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- POPUP / MODAL CUSTOMIZADO --- */}
      {popup.isOpen && (
        <div className="modal-overlay" style={{ zIndex: 1100 }}>
          <div className="modal-content-premium alert-modal-size">
            <h3 style={{ 
              color: popup.type === 'error' ? '#ef4444' : popup.type === 'confirm' ? '#f59e0b' : '#10b981',
              marginTop: 0, marginBottom: '12px'
            }}>
              {popup.title}
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '15px', margin: '0 0 24px 0', lineHeight: '1.5' }}>{popup.message}</p>
            
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              {popup.type === "confirm" ? (
                <>
                  <button className="btn-cancel-premium" onClick={() => setPopup(prev => ({ ...prev, isOpen: false }))}>
                    Não, cancelar
                  </button>
                  <button className="btn-save-premium" style={{ background: '#ef4444' }} onClick={popup.onConfirm}>
                    Sim, confirmar
                  </button>
                </>
              ) : (
                <button className="btn-save-premium" onClick={popup.onConfirm}>
                  Ok
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}