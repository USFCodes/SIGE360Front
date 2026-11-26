'use client'; 
import { API_BASE } from '@/utils/api-base';
import React, { useState, useEffect } from 'react'; 
import Image from 'next/image';
import { QRCodeSVG } from 'qrcode.react';
import GuineaBissauPhoneInput from '@/components/GuineaBissauPhoneInput'; 
import { BsPlus, BsSearch, BsPencilSquare, BsEye, BsPrinter, BsEnvelope, BsTelephone, BsCheckCircle, BsExclamationTriangle, BsPeople, BsPersonDash, BsBuilding, BsGlobe } from 'react-icons/bs'; 
import AdminHeader from '@/components/adminHeader'; 
import '../../../../styles/a4.css';
import '../../../../styles/owner-employee-card.css';

const API_URL_OWNER = `${API_BASE}/api/v1/owner`; 
const API_URL_ESCOLAS = `${API_BASE}/api/v1/escolas`; 

function formatarDataCartao(valor) {
  const data = String(valor || '').slice(0, 10);
  const partes = data.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : data || '—';
}

function formatarCargo(papel) {
  const cargo = String(papel || 'funcionário').replace(/_/g, ' ').toLowerCase();
  const cargos = {
    direcao: 'Direção',
    diretor: 'Diretor',
    funcionario: 'Funcionário',
    professor: 'Professor',
    secretaria: 'Secretaria',
    tesouraria: 'Tesouraria'
  };
  if (cargos[cargo]) return cargos[cargo];
  return cargo.charAt(0).toUpperCase() + cargo.slice(1);
}

function criarDadosFuncionario(papel = 'secretaria') {
  return {
    nome: '', email: '', telefone: '', papel, polo_id: '', foto_url: '', status_ativo: true,
    genero: 'Masculino', morada: '', bairro: '', regiao: '', bi_ou_passaporte: '',
    nif_pessoal: '', data_nascimento: '', data_admissao: '', data_validade_bi: '',
    entidade_emissao_bi: '', nacionalidade: 'Guiné-Bissau', estado_civil: '',
    numero_filhos: '', iban: '', nivel_estudo: '', area_estudo: '', cargo: '',
    observacoes: '', escola_estudio_prof: '', anos_experiencia_prof: '',
    campo_estudo_prof: '', nota_final_prof: ''
  };
}

export default function GodUsuarios() { 
  const [escolas, setEscolas] = useState([]); 
  const [escolaSelecionada, setEscolaSelecionada] = useState(null); 
  const [polosDaEscola, setPolosDaEscola] = useState([]); 
  const [abaAtiva, setAbaAtiva] = useState("secretaria"); 
  const [utilizadores, setUtilizadores] = useState([]); 
  const [searchEscola, setSearchEscola] = useState(""); 
  const [loading, setLoading] = useState(false); 
  const [loadingUtilizadores, setLoadingUtilizadores] = useState(false); 
  const [salvando, setSalvando] = useState(false); 
  const [fotoCarregando, setFotoCarregando] = useState(false);
  const [erroDetalhe, setErroDetalhe] = useState(""); 
  const [utilizadorEmConsulta, setUtilizadorEmConsulta] = useState(null); 
  const [loadingDetalhe, setLoadingDetalhe] = useState(false); 
  const [isFichaOpen, setIsFichaOpen] = useState(false); 
  const [escolaFicha, setEscolaFicha] = useState(null);
  const [erroEscolaFicha, setErroEscolaFicha] = useState("");
  const [mensagem, setMensagem] = useState({ texto: "", tipo: "" }); 

  // Estados do Modal de Registo / Edição 
  const [isModalOpen, setIsModalOpen] = useState(false); 
  const [editMode, setEditMode] = useState(false); 
  const [currentUserId, setCurrentUserId] = useState(null); 
  const [formData, setFormData] = useState(() => criarDadosFuncionario());

  const carregarEscolas = async () => { 
    try { 
      setLoading(true); 
      const lista = []; 
      let totalPaginas = 1; 
      for (let pagina = 1; pagina <= totalPaginas; pagina += 1) { 
        const res = await fetch(`${API_URL_OWNER}/escolas/paginadas?page=${pagina}&limit=100`, { 
          method: 'GET', credentials: 'include', headers: { 'Content-Type': 'application/json' } 
        }); 
        const data = await res.json(); 
        if (!res.ok || !data.success) { 
          throw new Error(data.message || "Não foi possível carregar as escolas."); 
        } 
        lista.push(...(Array.isArray(data.data) ? data.data : [])); 
        totalPaginas = Number(data.pagination?.totalPages) || 1; 
      } 
      setEscolas(lista); 
      setEscolaSelecionada((atual) => lista.find((escola) => escola.id === atual?.id) || lista[0] || null); 
    } catch (err) { 
      console.error("Erro ao carregar escolas:", err); 
      setMensagem({ texto: err.message || "Erro ao carregar as escolas.", tipo: "erro" }); 
    } finally { 
      setLoading(false); 
    } 
  }; 

  useEffect(() => { 
    const timer = window.setTimeout(carregarEscolas, 0); 
    return () => window.clearTimeout(timer); 
  }, []); 

  const carregarPolosDaEscola = async (escolaId) => { 
    try { 
      const res = await fetch(`${API_URL_ESCOLAS}/escolas/${encodeURIComponent(escolaId)}/polos`, { credentials: 'include' }); 
      const data = await res.json(); 
      if (!res.ok || !data.success) { 
        throw new Error(data.message || "Não foi possível carregar os polos da escola."); 
      } 
      setPolosDaEscola(Array.isArray(data.data) ? data.data : []); 
    } catch (err) { 
      console.error("Erro ao carregar polos:", err); 
      setPolosDaEscola([]); 
      setMensagem({ texto: err.message || "Erro ao carregar os polos da escola.", tipo: "erro" }); 
    } 
  }; 

  useEffect(() => { 
    if (!escolaSelecionada) return; 
    const timer = window.setTimeout(() => carregarPolosDaEscola(escolaSelecionada.id), 0); 
    return () => window.clearTimeout(timer); 
  }, [escolaSelecionada]); 

  const carregarFuncionariosDaEscola = async (escolaId, signal) => { 
    try { 
      setLoadingUtilizadores(true); 
      const res = await fetch(`${API_URL_ESCOLAS}/escolas/${encodeURIComponent(escolaId)}/funcionarios`, { 
        method: 'GET', credentials: 'include', headers: { 'Content-Type': 'application/json' }, signal 
      }); 
      const data = await res.json(); 
      if (!res.ok || !data.success) { 
        throw new Error(data.message || "Não foi possível carregar os funcionários."); 
      } 
      setUtilizadores(Array.isArray(data.data) ? data.data : []); 
    } catch (err) { 
      if (err.name === 'AbortError') return; 
      console.error("Erro ao carregar funcionários:", err); 
      setUtilizadores([]); 
      setMensagem({ texto: err.message || "Erro ao carregar os funcionários.", tipo: "erro" }); 
    } finally { 
      if (!signal?.aborted) setLoadingUtilizadores(false); 
    } 
  }; 

  useEffect(() => { 
    if (!escolaSelecionada) return; 
    const controller = new AbortController(); 
    const timer = window.setTimeout( 
      () => carregarFuncionariosDaEscola(escolaSelecionada.id, controller.signal), 0 
    ); 
    return () => { 
      window.clearTimeout(timer); 
      controller.abort(); 
    }; 
  }, [escolaSelecionada]); 

  const utilizadoresFiltradosPorPapel = utilizadores.filter( 
    (u) => (u.papel || '').toLowerCase() === abaAtiva.toLowerCase() 
  ); 
  const totalUtilizadoresAtivos = utilizadores.filter((u) => u.status_ativo).length;
  const corCartao = /^#[0-9a-f]{6}$/i.test(escolaSelecionada?.cor_primaria || '')
    ? escolaSelecionada.cor_primaria
    : '#0284c7';

  const abrirModalCriar = () => { 
    setEditMode(false); 
    setCurrentUserId(null); 
    setFormData(criarDadosFuncionario(abaAtiva));
    setIsModalOpen(true); 
    setErroDetalhe(""); 
  }; 

  const abrirModalEditar = async (user) => { 
    setEditMode(true); 
    setCurrentUserId(user.id); 
    setErroDetalhe(""); 
    try { 
      const res = await fetch(`${API_URL_ESCOLAS}/funcionarios/${encodeURIComponent(user.id)}`, { credentials: 'include' }); 
      const data = await res.json(); 
      if (!res.ok || !data.success || !data.data) { 
        throw new Error(data.message || "Não foi possível carregar os dados para edição."); 
      } 
      const d = data.data; 
      setFormData({
        ...criarDadosFuncionario(d.papel || abaAtiva),
        nome: d.nome || '',
        email: d.email || '',
        telefone: d.telefone || '',
        polo_id: d.polo_id || '',
        foto_url: d.foto_url || '',
        status_ativo: d.status_ativo ?? true,
        genero: d.genero || 'Masculino',
        morada: d.morada || '',
        bairro: d.bairro || '',
        regiao: d.regiao || '',
        bi_ou_passaporte: d.bi_ou_passaporte || '',
        nif_pessoal: d.nif_pessoal || '',
        data_nascimento: d.data_nascimento ? String(d.data_nascimento).slice(0, 10) : '',
        data_admissao: d.data_admissao ? String(d.data_admissao).slice(0, 10) : '',
        data_validade_bi: d.data_validade_bi ? String(d.data_validade_bi).slice(0, 10) : '',
        entidade_emissao_bi: d.entidade_emissao_bi || '',
        nacionalidade: d.nacionalidade || 'Guiné-Bissau',
        estado_civil: d.estado_civil || '',
        numero_filhos: d.numero_filhos ?? '',
        iban: d.iban || '',
        nivel_estudo: d.nivel_estudo || '',
        area_estudo: d.area_estudo || '',
        cargo: d.cargo || '',
        observacoes: d.observacoes || '',
        escola_estudio_prof: d.escola_estudio_prof || '',
        anos_experiencia_prof: d.anos_experiencia_prof ?? '',
        campo_estudo_prof: d.campo_estudo_prof || '',
        nota_final_prof: d.nota_final_prof || ''
      });
      setPolosDaEscola((polosAtuais) => d.polo_id && !polosAtuais.some((polo) => polo.id === d.polo_id) ? [...polosAtuais, { id: d.polo_id, nome: d.polo_nome || "Polo atual", codigo: d.polo_codigo || "", ativo: false }] : polosAtuais); 
      setIsModalOpen(true); 
    } catch (err) { 
      console.error("Erro ao buscar detalhes para edição:", err); 
      setMensagem({ texto: err.message || "Erro ao carregar os dados para edição.", tipo: "erro" }); 
    } 
  }; 

  const handleFotoChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErroDetalhe('Escolha uma fotografia em formato JPG, PNG ou WebP.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErroDetalhe('A fotografia original deve ter no máximo 10 MB.');
      return;
    }

    try {
      setErroDetalhe('');
      setFotoCarregando(true);
      const body = new FormData();
      body.append('foto', file);
      const res = await fetch(`${API_URL_ESCOLAS}/funcionarios/foto`, {
        method: 'POST',
        credentials: 'include',
        body
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.data?.foto_url) {
        throw new Error(data.message || 'Não foi possível processar a fotografia.');
      }
      setFormData((atual) => ({ ...atual, foto_url: data.data.foto_url }));
    } catch (err) {
      console.error('Erro ao carregar a fotografia do funcionário:', err);
      setErroDetalhe(err.message || 'Não foi possível processar a fotografia.');
    } finally {
      setFotoCarregando(false);
    }
  };

  const abrirFichaFuncionario = async (user) => { 
    if (!escolaSelecionada) return; 
    setIsFichaOpen(true); 
    setLoadingDetalhe(true); 
    setErroDetalhe(""); 
    setUtilizadorEmConsulta(null); 
    setEscolaFicha(null);
    setErroEscolaFicha("");
    try { 
      const carregarRecurso = async (url, mensagemErro) => {
        const res = await fetch(url, { credentials: 'include' });
        const data = await res.json();
        if (!res.ok || !data.success || !data.data) {
          throw new Error(data.message || mensagemErro);
        }
        return data.data;
      };
      const [funcionarioResult, escolaResult] = await Promise.allSettled([
        carregarRecurso(`${API_URL_ESCOLAS}/funcionarios/${encodeURIComponent(user.id)}`, 'Não foi possível carregar os dados do funcionário.'),
        carregarRecurso(`${API_URL_OWNER}/escolas/${encodeURIComponent(escolaSelecionada.id)}/completa`, 'Não foi possível carregar a identidade da escola.')
      ]);
      if (funcionarioResult.status === 'rejected') throw funcionarioResult.reason;
      setUtilizadorEmConsulta(funcionarioResult.value);
      if (escolaResult.status === 'fulfilled') {
        setEscolaFicha(escolaResult.value);
      } else {
        console.error('Erro ao carregar a identidade visual da escola para o cartão:', escolaResult.reason);
        setErroEscolaFicha('Não foi possível carregar o logótipo da escola; será apresentada a sigla.');
      }
    } catch (err) { 
      console.error("Erro ao carregar funcionário:", err); 
      setErroDetalhe(err.message || "Erro ao carregar os dados do funcionário."); 
    } finally { 
      setLoadingDetalhe(false); 
    } 
  }; 

  const handleSalvarRegisto = async (e) => { 
    e.preventDefault(); 
    if (!escolaSelecionada || salvando || fotoCarregando) return; 
    try { 
      setSalvando(true); 
      let endpoint = `${API_URL_ESCOLAS}/funcionarios`; 
      let method = "POST"; 
      const payload = { 
        escola_id: escolaSelecionada.id,
        nome: formData.nome.trim(),
        email: formData.email.trim(),
        telefone: formData.telefone,
        papel: formData.papel,
        polo_id: formData.polo_id || null,
        foto_url: formData.foto_url,
        status_ativo: formData.status_ativo,
        genero: formData.genero,
        morada: formData.morada,
        bairro: formData.bairro,
        regiao: formData.regiao,
        bi_ou_passaporte: formData.bi_ou_passaporte,
        nif_pessoal: formData.nif_pessoal,
        data_nascimento: formData.data_nascimento || null,
        data_admissao: formData.data_admissao || null,
        data_validade_bi: formData.data_validade_bi || null,
        entidade_emissao_bi: formData.entidade_emissao_bi,
        nacionalidade: formData.nacionalidade,
        estado_civil: formData.estado_civil,
        numero_filhos: formData.numero_filhos === '' ? '' : Number(formData.numero_filhos),
        iban: formData.iban,
        nivel_estudo: formData.nivel_estudo,
        area_estudo: formData.area_estudo,
        cargo: formData.cargo,
        observacoes: formData.observacoes,
        escola_estudio_prof: formData.escola_estudio_prof,
        anos_experiencia_prof: formData.anos_experiencia_prof === '' ? '' : Number(formData.anos_experiencia_prof),
        campo_estudo_prof: formData.campo_estudo_prof,
        nota_final_prof: formData.nota_final_prof
      }; 
      if (editMode) { 
        endpoint = `${API_URL_ESCOLAS}/funcionarios/${currentUserId}`; 
        method = "PUT"; 
      } 
      const res = await fetch(endpoint, { 
        method, headers: { "Content-Type": "application/json" }, credentials: 'include', body: JSON.stringify(payload), 
      }); 
      const data = await res.json(); 
      if (res.ok && data.success) { 
        setMensagem({ 
          texto: editMode ? "Funcionário atualizado com sucesso!" : `Funcionário criado. Login ID: ${data.data?.login_id || "não devolvido"}; senha temporária: ${data.data?.password_temporaria || "não devolvida"}.`, 
          tipo: "sucesso" 
        }); 
        setIsModalOpen(false); 
        setErroDetalhe(""); 
        await carregarFuncionariosDaEscola(escolaSelecionada.id); 
        if (editMode) setTimeout(() => setMensagem({ texto: "", tipo: "" }), 4000); 
      } else { 
        setErroDetalhe(data.message || "Não foi possível guardar o funcionário."); 
      } 
    } catch (err) { 
      console.error("Erro ao guardar funcionário:", err); 
      setErroDetalhe("Erro de ligação ao servidor. Verifique a ligação e tente novamente."); 
    } finally { 
      setSalvando(false); 
    } 
  }; 

  const escolasFiltradas = escolas.filter( 
    (e) => (e.nome || "").toLowerCase().includes(searchEscola.toLowerCase()) || (e.sigla || "").toLowerCase().includes(searchEscola.toLowerCase()) 
  ); 

  return ( 
    <div className="owner-users-page">
      <AdminHeader titulo='Gestão de Utilizadores' descricao='Controlo de acessos, polos e equipas institucionais' sumItem={abrirModalCriar} sumItemText="Novo colaborador" aria-label="Adicionar novo colaborador" />
      {mensagem.texto && (
          <div className={`direcao-alert-floating ${mensagem.tipo === 'sucesso' ? 'is-success' : 'is-error'}`}>
              {mensagem.tipo === 'sucesso' ? <BsCheckCircle size={18} /> : <BsExclamationTriangle size={18} />}
              <span>{mensagem.texto}</span>
              <button type="button" onClick={() => setMensagem({ texto: "", tipo: "" })} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '16px', marginLeft: 'auto' }}>×</button>
          </div>
      )}

      <div className="owner-layout">
        <aside className="owner-users-sidebar">
          <div className="owner-users-sidebar-heading">
            <div>
              <h2>Unidades escolares</h2>
            </div>
            <span className="owner-users-school-count">{escolas.length}</span>
          </div>
          <label className="owner-users-search">
            <BsSearch aria-hidden="true" />
            <input type="search" placeholder="Pesquisar escola..." value={searchEscola} onChange={(e) => setSearchEscola(e.target.value)} aria-label="Pesquisar escolas" />
          </label>
          <div className="owner-users-school-list">
            {loading ? (
              <p className="owner-users-list-message">A carregar escolas...</p>
            ) : escolasFiltradas.length === 0 ? (
              <p className="owner-users-list-message">Nenhuma escola encontrada.</p>
            ) : (
              escolasFiltradas.map((escola) => {
                const selecionada = escolaSelecionada?.id === escola.id;
                return (
                  <button
                    type="button"
                    key={escola.id}
                    onClick={() => {
                      setUtilizadores([]);
                      setPolosDaEscola([]);
                      setEscolaSelecionada(escola);
                    }}
                    className={`owner-users-school-item ${selecionada ? 'selected' : ''}`}
                    aria-pressed={selecionada}
                  >
                    <span className="owner-users-school-badge">{escola.sigla || 'ESC'}</span>
                    <span className="owner-users-school-info">
                      <strong>{escola.nome}</strong>
                      <span>{escola.local || 'Guiné-Bissau'}</span>
                    </span>
                    <span className="owner-users-school-arrow" aria-hidden="true">›</span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main className="owner-users-panel">
          {escolaSelecionada ? (
            <>
              <header className="owner-users-panel-header">
                <div className="owner-users-title-group">
                  <span className="owner-users-eyebrow">Equipa da unidade</span>
                  <h2>{escolaSelecionada.sigla} <span aria-hidden="true">/</span> {escolaSelecionada.nome}</h2>
                  <p>{utilizadores.length} colaborador{utilizadores.length === 1 ? '' : 'es'} · {totalUtilizadoresAtivos} acesso{totalUtilizadoresAtivos === 1 ? '' : 's'} ativo{totalUtilizadoresAtivos === 1 ? '' : 's'}</p>
                </div>
                <div className="owner-users-tabs" role="tablist" aria-label="Filtrar por função">
                  <button type="button" role="tab" aria-selected={abaAtiva === 'secretaria'} onClick={() => setAbaAtiva("secretaria")} className={abaAtiva === 'secretaria' ? 'active' : ''}>
                    Secretaria <span>{utilizadores.filter((u) => (u.papel || '').toLowerCase() === 'secretaria').length}</span>
                  </button>
                  <button type="button" role="tab" aria-selected={abaAtiva === 'professor'} onClick={() => setAbaAtiva("professor")} className={abaAtiva === 'professor' ? 'active' : ''}>
                    Professores <span>{utilizadores.filter((u) => (u.papel || '').toLowerCase() === 'professor').length}</span>
                  </button>
                  <button type="button" role="tab" aria-selected={abaAtiva === 'tesouraria'} onClick={() => setAbaAtiva("tesouraria")} className={abaAtiva === 'tesouraria' ? 'active' : ''}>
                    Tesouraria <span>{utilizadores.filter((u) => (u.papel || '').toLowerCase() === 'tesouraria').length}</span>
                  </button>
                </div>
              </header>

              {loadingUtilizadores ? (
                <div className="owner-users-empty-state" role="status">
                  <span className="owner-users-empty-icon"><BsPeople /></span>
                  <strong>A carregar a equipa</strong>
                  <span>Estamos a obter os colaboradores desta unidade.</span>
                </div>
              ) : utilizadoresFiltradosPorPapel.length > 0 ? (
                <div className="owner-users-table-wrap">
                  <table className="owner-users-table">
                    <thead>
                      <tr>
                        <th>Nome completo</th>
                        <th>Cargo / Polo</th>
                        <th>Contactos</th>
                        <th>Login ID</th>
                        <th>Estado</th>
                        <th>Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {utilizadoresFiltradosPorPapel.map((user) => (
                        <tr key={user.id}>
                          <td className="owner-users-name-cell">
                            <span className="owner-users-avatar" aria-hidden="true">{(user.nome || '?').trim().charAt(0).toUpperCase()}</span>
                            <span>{user.nome}</span>
                          </td>
                          <td>
                            <span className="owner-users-role">{user.papel}</span>
                            {user.polo_nome && <span className="owner-users-polo">Polo: {user.polo_nome}</span>}
                          </td>
                          <td className="owner-users-contact-cell">
                            <span><BsEnvelope /> {user.email || 'Sem email'}</span>
                            <span><BsTelephone /> {user.telefone || 'N/D'}</span>
                          </td>
                          <td><code className="owner-users-login">{user.login_id || 'N/D'}</code></td>
                          <td><span className={`owner-users-status ${user.status_ativo ? 'active' : 'inactive'}`}>{user.status_ativo ? 'Ativo' : 'Inativo'}</span></td>
                          <td>
                            <div className="owner-users-actions">
                              <button type="button" className="owner-users-action" onClick={() => abrirFichaFuncionario(user)} title="Ver ficha do funcionário">
                                <BsEye /> <span>Ver</span>
                              </button>
                              <button type="button" className="owner-users-action" onClick={() => abrirModalEditar(user)} title="Editar funcionário">
                                <BsPencilSquare /> <span>Editar</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="owner-users-empty-state">
                  <span className="owner-users-empty-icon"><BsPersonDash /></span>
                  <strong>Nenhum colaborador nesta categoria</strong>
                  <span>Adicione um utilizador para começar a gerir esta equipa.</span>
                  <button type="button" className="owner-users-empty-action" onClick={abrirModalCriar}>Adicionar colaborador</button>
                </div>
              )}
            </> 
          ) : (
            <div className="owner-users-empty-state">
              <span className="owner-users-empty-icon"><BsBuilding /></span>
              <strong>Escolha uma unidade escolar</strong>
              <span>Selecione uma escola à esquerda para consultar e gerir a respetiva equipa.</span>
            </div>
          )}
        </main>
      </div>

      {isModalOpen && (
        <div
          className="modal-admin-overlay owner-employee-edit-overlay"
          onClick={() => !salvando && !fotoCarregando && setIsModalOpen(false)}
        >
          <section
            className="modal-admin-box owner-employee-edit-dialog"
            style={{ '--employee-accent': corCartao }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-employee-edit-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="owner-employee-edit-header">
              <div>
                <span className="owner-employee-edit-eyebrow">Gestão de pessoal</span>
                <h2 id="owner-employee-edit-title">{editMode ? 'Editar funcionário' : 'Novo funcionário'}</h2>
                <p>Dados pessoais, vínculo institucional e informações profissionais.</p>
              </div>
              <button
                type="button"
                className="owner-employee-edit-close"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar formulário"
                disabled={salvando || fotoCarregando}
              >
                ×
              </button>
            </header>

            <form onSubmit={handleSalvarRegisto} className="owner-employee-edit-form">
              <div className="owner-employee-edit-content">
                {erroDetalhe && <div className="owner-employee-edit-error" role="alert">{erroDetalhe}</div>}

                <div className="owner-employee-edit-profile">
                  <label className="owner-employee-edit-photo" htmlFor="owner-employee-photo">
                    <span className="owner-employee-edit-photo-frame">
                      {formData.foto_url ? (
                        <Image src={formData.foto_url} alt="Fotografia do funcionário" fill sizes="88px" unoptimized />
                      ) : (
                        <span className="owner-employee-edit-initials">
                          {formData.nome.trim().split(/\s+/).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase() || 'FU'}
                        </span>
                      )}
                    </span>
                    <span className="owner-employee-edit-photo-copy">
                      <strong>{fotoCarregando ? 'A processar fotografia…' : 'Fotografia de identificação'}</strong>
                      <span>{formData.foto_url ? 'Selecionar outra fotografia' : 'Adicionar fotografia'}</span>
                      <small>JPG, PNG ou WebP · máximo 10 MB</small>
                    </span>
                    <input
                      id="owner-employee-photo"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFotoChange}
                      disabled={fotoCarregando || salvando}
                    />
                  </label>

                  <div className="owner-employee-edit-profile-summary">
                    <span className="owner-employee-edit-eyebrow">{escolaSelecionada?.nome || 'Escola selecionada'}</span>
                    <strong>{formData.nome || 'Nome do funcionário'}</strong>
                    <span>{formatarCargo(formData.papel)}{formData.cargo ? ` · ${formData.cargo}` : ''}</span>
                  </div>

                  <label className="owner-employee-edit-status">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.status_ativo)}
                      onChange={(event) => setFormData((atual) => ({ ...atual, status_ativo: event.target.checked }))}
                    />
                    <span className="owner-employee-edit-status-indicator" />
                    <span><strong>Conta ativa</strong><small>Permite o acesso do funcionário</small></span>
                  </label>
                </div>

                <section className="owner-employee-edit-section">
                  <div className="owner-employee-edit-section-heading">
                    <span>01</span><div><h3>Vínculo institucional</h3><p>Função, polo e situação na escola</p></div>
                  </div>
                  <div className="owner-employee-edit-grid">
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-role">Cargo / papel *</label>
                      <select id="employee-role" required value={formData.papel} onChange={(event) => setFormData({ ...formData, papel: event.target.value })}>
                        <option value="secretaria">Secretaria</option>
                        <option value="professor">Professor</option>
                        <option value="tesouraria">Tesouraria</option>
                      </select>
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-title">Função interna</label>
                      <input id="employee-title" value={formData.cargo} onChange={(event) => setFormData({ ...formData, cargo: event.target.value })} placeholder="Ex.: Coordenador pedagógico" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-polo">Polo / unidade</label>
                      <select id="employee-polo" value={formData.polo_id} onChange={(event) => setFormData({ ...formData, polo_id: event.target.value })}>
                        <option value="">Sede / polo central</option>
                        {polosDaEscola.map((polo) => (
                          <option key={polo.id} value={polo.id} disabled={polo.ativo === false}>
                            {polo.codigo ? `${polo.nome} (${polo.codigo})` : polo.nome}{polo.ativo === false ? ' · inativo' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-admission">Data de admissão</label>
                      <input id="employee-admission" type="date" value={formData.data_admissao} onChange={(event) => setFormData({ ...formData, data_admissao: event.target.value })} />
                    </div>
                  </div>
                </section>

                <section className="owner-employee-edit-section">
                  <div className="owner-employee-edit-section-heading">
                    <span>02</span><div><h3>Identificação e contacto</h3><p>Informações principais para a ficha do funcionário</p></div>
                  </div>
                  <div className="owner-employee-edit-grid">
                    <div className="owner-employee-edit-field owner-employee-edit-field-wide">
                      <label htmlFor="employee-name">Nome completo *</label>
                      <input id="employee-name" required value={formData.nome} onChange={(event) => setFormData({ ...formData, nome: event.target.value })} placeholder="Nome e apelidos" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-email">Email institucional</label>
                      <input id="employee-email" type="email" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} placeholder="nome@escola.gw" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-phone">Contacto telefónico *</label>
                      <GuineaBissauPhoneInput id="employee-phone" required value={formData.telefone} onChange={(value) => setFormData((atual) => ({ ...atual, telefone: value }))} className="owner-employee-edit-input" placeholder="+245 95XXXXXX" />
                    </div>
                  </div>
                </section>

                <section className="owner-employee-edit-section">
                  <div className="owner-employee-edit-section-heading">
                    <span>03</span><div><h3>Dados pessoais</h3><p>Informações civis e de identificação pessoal</p></div>
                  </div>
                  <div className="owner-employee-edit-grid">
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-gender">Género</label>
                      <select id="employee-gender" value={formData.genero} onChange={(event) => setFormData({ ...formData, genero: event.target.value })}>
                        <option value="Masculino">Masculino</option><option value="Feminino">Feminino</option>
                      </select>
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-birth">Data de nascimento</label>
                      <input id="employee-birth" type="date" value={formData.data_nascimento} onChange={(event) => setFormData({ ...formData, data_nascimento: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-nationality">Nacionalidade</label>
                      <input id="employee-nationality" value={formData.nacionalidade} onChange={(event) => setFormData({ ...formData, nacionalidade: event.target.value })} placeholder="Ex.: Guiné-Bissau" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-civil-status">Estado civil</label>
                      <input id="employee-civil-status" value={formData.estado_civil} onChange={(event) => setFormData({ ...formData, estado_civil: event.target.value })} placeholder="Ex.: Solteiro(a)" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-children">Número de filhos</label>
                      <input id="employee-children" type="number" min="0" value={formData.numero_filhos} onChange={(event) => setFormData({ ...formData, numero_filhos: event.target.value })} />
                    </div>
                  </div>
                </section>

                <section className="owner-employee-edit-section">
                  <div className="owner-employee-edit-section-heading">
                    <span>04</span><div><h3>Documentos e residência</h3><p>Documento civil, identificação fiscal e morada</p></div>
                  </div>
                  <div className="owner-employee-edit-grid">
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-document">Nº BI / passaporte</label>
                      <input id="employee-document" value={formData.bi_ou_passaporte} onChange={(event) => setFormData({ ...formData, bi_ou_passaporte: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-document-expiry">Validade do documento</label>
                      <input id="employee-document-expiry" type="date" value={formData.data_validade_bi} onChange={(event) => setFormData({ ...formData, data_validade_bi: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-document-issuer">Entidade emissora</label>
                      <input id="employee-document-issuer" value={formData.entidade_emissao_bi} onChange={(event) => setFormData({ ...formData, entidade_emissao_bi: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-nif">NIF pessoal</label>
                      <input id="employee-nif" value={formData.nif_pessoal} onChange={(event) => setFormData({ ...formData, nif_pessoal: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-region">Região / sector</label>
                      <input id="employee-region" value={formData.regiao} onChange={(event) => setFormData({ ...formData, regiao: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-neighborhood">Bairro</label>
                      <input id="employee-neighborhood" value={formData.bairro} onChange={(event) => setFormData({ ...formData, bairro: event.target.value })} />
                    </div>
                    <div className="owner-employee-edit-field owner-employee-edit-field-wide">
                      <label htmlFor="employee-address">Morada completa</label>
                      <input id="employee-address" value={formData.morada} onChange={(event) => setFormData({ ...formData, morada: event.target.value })} />
                    </div>
                  </div>
                </section>

                <section className="owner-employee-edit-section">
                  <div className="owner-employee-edit-section-heading">
                    <span>05</span><div><h3>Formação e dados administrativos</h3><p>Habilitações, dados bancários e informações complementares</p></div>
                  </div>
                  <div className="owner-employee-edit-grid">
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-study-level">Nível de estudo</label>
                      <input id="employee-study-level" value={formData.nivel_estudo} onChange={(event) => setFormData({ ...formData, nivel_estudo: event.target.value })} placeholder="Ex.: Licenciatura" />
                    </div>
                    <div className="owner-employee-edit-field">
                      <label htmlFor="employee-study-area">Área de estudo</label>
                      <input id="employee-study-area" value={formData.area_estudo} onChange={(event) => setFormData({ ...formData, area_estudo: event.target.value })} placeholder="Ex.: Matemática" />
                    </div>
                    <div className="owner-employee-edit-field owner-employee-edit-field-wide">
                      <label htmlFor="employee-iban">IBAN / conta bancária</label>
                      <input id="employee-iban" value={formData.iban} onChange={(event) => setFormData({ ...formData, iban: event.target.value })} placeholder="GW26 ..." />
                    </div>
                    {formData.papel === 'professor' && (
                      <>
                        <div className="owner-employee-edit-field">
                          <label htmlFor="employee-training-school">Escola de formação</label>
                          <input id="employee-training-school" value={formData.escola_estudio_prof} onChange={(event) => setFormData({ ...formData, escola_estudio_prof: event.target.value })} />
                        </div>
                        <div className="owner-employee-edit-field">
                          <label htmlFor="employee-experience">Anos de experiência</label>
                          <input id="employee-experience" type="number" min="0" value={formData.anos_experiencia_prof} onChange={(event) => setFormData({ ...formData, anos_experiencia_prof: event.target.value })} />
                        </div>
                        <div className="owner-employee-edit-field">
                          <label htmlFor="employee-subject">Disciplina / campo</label>
                          <input id="employee-subject" value={formData.campo_estudo_prof} onChange={(event) => setFormData({ ...formData, campo_estudo_prof: event.target.value })} />
                        </div>
                        <div className="owner-employee-edit-field">
                          <label htmlFor="employee-final-grade">Nota final</label>
                          <input id="employee-final-grade" value={formData.nota_final_prof} onChange={(event) => setFormData({ ...formData, nota_final_prof: event.target.value })} />
                        </div>
                      </>
                    )}
                    <div className="owner-employee-edit-field owner-employee-edit-field-wide">
                      <label htmlFor="employee-notes">Observações</label>
                      <textarea id="employee-notes" rows="3" value={formData.observacoes} onChange={(event) => setFormData({ ...formData, observacoes: event.target.value })} placeholder="Notas úteis para o registo do funcionário" />
                    </div>
                  </div>
                </section>
              </div>

              <footer className="owner-employee-edit-footer">
                <button type="button" onClick={() => { setIsModalOpen(false); setErroDetalhe(''); }} disabled={salvando || fotoCarregando}>
                  Cancelar
                </button>
                <button type="submit" disabled={salvando || fotoCarregando}>
                  {fotoCarregando ? 'A processar fotografia…' : salvando ? 'A guardar…' : editMode ? 'Guardar alterações' : 'Criar funcionário'}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {/* FICHA DO FUNCIONÁRIO */} 
      {isFichaOpen && ( 
        <div className="modal-admin-overlay employee-card-overlay" onClick={() => { setIsFichaOpen(false); setUtilizadorEmConsulta(null); setErroDetalhe(""); setEscolaFicha(null); setErroEscolaFicha(""); }}> 
          <div
            id="printable-funcionario-ficha"
            className="modal-admin-box employee-card-dialog"
            style={{ '--employee-accent': corCartao }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="employee-card-title"
          >
            <div className="employee-card-modal-header">
              <div>
                <span>Identificação institucional</span>
                <h2 id="employee-card-title">Cartão do funcionário</h2>
                <p>{escolaSelecionada?.nome || 'Escola'} · frente e verso</p>
              </div>
              <button type="button" className="btn-modal-close" onClick={() => { setIsFichaOpen(false); setUtilizadorEmConsulta(null); setErroDetalhe(""); setEscolaFicha(null); setErroEscolaFicha(""); }} aria-label="Fechar cartão">✕</button>
            </div>

            <div className="employee-card-content">
              {erroDetalhe && <div role="alert" className="employee-card-message error">{erroDetalhe}</div>}
              {erroEscolaFicha && <p role="status" className="employee-card-message">{erroEscolaFicha}</p>}
              {loadingDetalhe ? (
                <p role="status" className="employee-card-message">A carregar os dados do funcionário...</p>
              ) : !utilizadorEmConsulta ? (
                <p role="alert" className="employee-card-message">{erroDetalhe || 'Não foi possível carregar os dados do funcionário.'}</p>
              ) : (
                <div className="employee-card-sheet">
                  <section className="employee-card-face">
                    <span className="employee-card-face-label">Frente</span>
                    <article className="employee-id-card employee-id-card-front" aria-label="Frente do cartão">
                      <div className="employee-id-card-geometry employee-id-front-geometry" aria-hidden="true">
                        <span className="employee-id-front-white-panel" />
                        <span className="employee-id-front-corner-left" />
                        <span className="employee-id-front-corner-right" />
                        <span className="employee-id-front-side-ring" />
                        <span className="employee-id-front-dots" />
                        <span className="employee-id-front-bottom-tab" />
                      </div>
                      <header className="employee-id-front-header">
                        <div className="employee-id-school-mark">
                          {escolaFicha?.logo_url ? (
                            <Image src={escolaFicha.logo_url} alt={`Logótipo de ${escolaFicha.nome_escola || escolaSelecionada?.nome || 'escola'}`} width={38} height={38} unoptimized />
                          ) : (
                            <span>{escolaFicha?.sigla || escolaSelecionada?.sigla || 'ESC'}</span>
                          )}
                        </div>
                        <strong className="employee-id-school-name">{escolaFicha?.nome_escola || escolaSelecionada?.nome || 'Instituição de ensino'}</strong>
                        <span className="employee-id-school-caption">{escolaFicha?.sigla || escolaSelecionada?.sigla || 'Cartão institucional'}</span>
                        <span className="employee-id-guinea-flag" role="img" aria-label="Bandeira da Guiné-Bissau">
                          <span className="employee-id-flag-red"><span>★</span></span>
                          <span className="employee-id-flag-stripes">
                            <span className="employee-id-flag-yellow" />
                            <span className="employee-id-flag-green" />
                          </span>
                        </span>
                      </header>

                      <div className="employee-id-front-body">
                        <div className="employee-id-photo">
                          {utilizadorEmConsulta.foto_url ? (
                            <Image src={utilizadorEmConsulta.foto_url} alt={`Fotografia de ${utilizadorEmConsulta.nome}`} fill unoptimized sizes="96px" />
                          ) : (
                            <span aria-label="Sem fotografia">
                              {(utilizadorEmConsulta.nome || 'F').trim().split(/\s+/).slice(0, 2).map((parte) => parte.charAt(0)).join('').toUpperCase()}
                            </span>
                          )}
                        </div>
                        <div className="employee-id-name">
                          <h3>{utilizadorEmConsulta.nome}</h3>
                          <span className="employee-id-role">{formatarCargo(utilizadorEmConsulta.papel)}</span>
                        </div>
                        <div className="employee-id-public-code">
                          <span>ID: </span>
                          <strong>{utilizadorEmConsulta.login_id || utilizadorEmConsulta.id}</strong>
                        </div>
                        <div className="employee-id-front-info">
                          <div><span>Polo</span><strong>{utilizadorEmConsulta.polo_nome || 'Sede'}</strong></div>
                          <div><span>Contacto</span><strong>{utilizadorEmConsulta.telefone || '—'}</strong></div>
                          <div><span>Admissão</span><strong>{formatarDataCartao(utilizadorEmConsulta.data_admissao)}</strong></div>
                          <div><span>Situação</span><strong>{utilizadorEmConsulta.status_ativo ? 'Ativo' : 'Inativo'}</strong></div>
                        </div>
                      </div>
                    </article>
                  </section>

                  <section className="employee-card-face">
                    <span className="employee-card-face-label">Verso</span>
                    <article className="employee-id-card employee-id-card-back" aria-label="Verso do cartão">
                      <div className="employee-id-card-geometry employee-id-back-geometry" aria-hidden="true">
                        <span className="employee-id-back-top-tab" />
                        <span className="employee-id-back-top-dots" />
                        <span className="employee-id-back-side-ring" />
                        <span className="employee-id-back-bottom-ring" />
                        <span className="employee-id-back-bottom-dots" />
                      </div>
                      <header className="employee-id-back-header">
                        <strong>Termos e condições</strong>
                      </header>
                      <div className="employee-id-back-content">
                        <div className="employee-id-terms">
                          <p>Este cartão é pessoal e identifica o seu titular como funcionário da escola.</p>
                          <p>Em caso de perda, contacte a Direção. Se encontrar este cartão, use os contactos abaixo para o devolver.</p>
                        </div>
                        <div className="employee-id-back-qr" role={utilizadorEmConsulta.login_id ? 'img' : undefined} aria-label={utilizadorEmConsulta.login_id ? 'Código QR codificado com o Login ID do funcionário' : undefined}>
                          {utilizadorEmConsulta.login_id ? (
                            <QRCodeSVG
                              value={utilizadorEmConsulta.login_id}
                              size={120}
                              level="H"
                              marginSize={4}
                              title={`Código QR do Login ID ${utilizadorEmConsulta.login_id}`}
                              bgColor="#ffffff"
                              fgColor="#102d48"
                            />
                          ) : (
                            <span role="status">Login ID indisponível</span>
                          )}
                        </div>
                        <div className="employee-id-school-details">
                          <div><BsBuilding /><span>{[escolaFicha?.endereco, escolaFicha?.local, escolaFicha?.sector].filter(Boolean).join(', ') || 'Localização não registada'}</span></div>
                          <div><BsEnvelope /><span>{escolaFicha?.diretor_email || 'Email da Direção não registado'}</span></div>
                          <div><BsGlobe /><span>{escolaFicha?.subdominio || 'Portal não configurado'}</span></div>
                        </div>
                        <div className="employee-id-school-contact">
                          <span>Encontrou este cartão? Contacte a Direção:</span>
                          <strong><BsTelephone /> {escolaFicha?.diretor_contacto || escolaSelecionada?.diretor_contacto || 'Número não registado'}</strong>
                        </div>
                      </div>
                    </article>
                  </section>
                </div>
              )}
              {utilizadorEmConsulta && !loadingDetalhe && (
                <p className="employee-card-print-note">Impressão em A4 · escala 100% · ative “gráficos de fundo” para preservar as cores.</p>
              )}
            </div>

            <div className="employee-card-actions">
              <button type="button" onClick={() => { setIsFichaOpen(false); setUtilizadorEmConsulta(null); setErroDetalhe(""); }} className="ce-btn-back">Fechar</button>
              <button type="button" onClick={() => window.print()} className="ce-btn-submit" disabled={Boolean(erroDetalhe || loadingDetalhe || !utilizadorEmConsulta)}>
                <BsPrinter /> Imprimir cartão
              </button>
            </div>
          </div> 
        </div> 
      )} 
    </div> 
  ); 
}