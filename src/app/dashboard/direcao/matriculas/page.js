'use client';
import { API_BASE } from '@/utils/api-base';

import React, { useMemo, useState } from 'react';
import useSWR from 'swr';
import AdminHeader from '@/components/adminHeader';

const API_V1 = `${API_BASE}/api/v1`;

async function fetchApi(url, options = {}) {
  const headers = new Headers(options.headers || {});
  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
    cache: 'no-store'
  });
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`A API respondeu num formato inválido (HTTP ${response.status}).`);
  }
  if (!response.ok || data.success !== true) {
    throw new Error(data.message || `Falha no pedido à API (HTTP ${response.status}).`);
  }
  return data;
}

const fetcher = (url) => fetchApi(url);

function formatarMoeda(valor) {
  return `${new Intl.NumberFormat('pt-PT', { maximumFractionDigits: 2 }).format(Number(valor) || 0)} CFA`;
}

function formatarData(valor) {
  const data = String(valor || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return '—';
  return new Intl.DateTimeFormat('pt-PT', { dateStyle: 'medium', timeZone: 'UTC' })
    .format(new Date(`${data}T00:00:00Z`));
}

const estadoMatricula = {
  ativa: 'Ativa',
  pendente: 'Pendente',
  concluida: 'Concluída',
  anulada: 'Anulada'
};
const TURMA_PADRAO = '__default__';
const TODAS_TURMAS = '__all__';

export default function ListaMatriculasPage() {
  const [anoLetivoSelecionadoId, setAnoLetivoSelecionadoId] = useState('');
  const [periodo, setPeriodo] = useState('ano_letivo');
  const [turmaSelecionadaId, setTurmaSelecionadaId] = useState(TURMA_PADRAO);

  const { data: sessao, error: erroSessao } = useSWR(`${API_V1}/auth/me`, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false
  });
  const escolaId = sessao?.data?.conta_ativa?.escola_id || '';

  const { data: anosResposta, error: erroAnos, isLoading: carregandoAnos } = useSWR(
    escolaId ? `${API_V1}/escolas/escolas/${encodeURIComponent(escolaId)}/anos-letivos` : null,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const anosLetivos = useMemo(
    () => Array.isArray(anosResposta?.dados) ? anosResposta.dados : [],
    [anosResposta]
  );
  const anoAtivo = anosLetivos.find((ano) => ano.ativo);
  const anoLetivoId = anoLetivoSelecionadoId || anoAtivo?.ano_letivo_id || anoAtivo?.id || '';

  const { data: turmasResposta, error: erroTurmas, isLoading: carregandoTurmas } = useSWR(
    escolaId && anoLetivoId
      ? `${API_V1}/escolas/${encodeURIComponent(escolaId)}/turmas?ano_letivo_id=${encodeURIComponent(anoLetivoId)}`
      : null,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false }
  );
  const turmas = useMemo(
    () => Array.isArray(turmasResposta?.data) ? turmasResposta.data : [],
    [turmasResposta]
  );
  const turmaSelecionadaEfectivaId = turmaSelecionadaId === TURMA_PADRAO
    && turmasResposta
    && !carregandoTurmas
    ? turmas[0]?.id || TODAS_TURMAS
    : turmaSelecionadaId;

  const queryMatriculas = useMemo(() => {
    if (!anoLetivoId || turmaSelecionadaEfectivaId === TURMA_PADRAO || erroTurmas) return null;
    const query = new URLSearchParams({ ano_letivo_id: anoLetivoId, periodo });
    if (turmaSelecionadaEfectivaId !== TODAS_TURMAS) query.set('turma_id', turmaSelecionadaEfectivaId);
    return `${API_V1}/direcao/matriculas?${query}`;
  }, [anoLetivoId, erroTurmas, periodo, turmaSelecionadaEfectivaId]);

  const {
    data: matriculasResposta,
    error: erroMatriculas,
    isLoading,
    mutate
  } = useSWR(queryMatriculas, fetcher, {
    refreshInterval: 30000,
    shouldRetryOnError: false
  });
  const matriculas = Array.isArray(matriculasResposta?.dados) ? matriculasResposta.dados : [];

  const erro = erroSessao || erroAnos || erroMatriculas;

  return (
    <>
      <AdminHeader
        titulo="Listas de Matrículas"
        descricao="Consulte as matrículas e acompanhe os pagamentos registados por aluno e ano letivo."
        onRefresh={mutate}
      />

      {erro && (
        <div
          role="alert"
          style={{ marginBottom: '18px', padding: '12px 16px', borderRadius: '8px', background: '#fee2e2', color: '#991b1b' }}
        >
          {erro.message}
        </div>
      )}

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
          padding: '16px 18px',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          background: '#fff'
        }}
      >
        <div>
          <label htmlFor="ano-lista-matriculas" style={{ display: 'block', marginBottom: '7px', fontSize: '12px', fontWeight: 700, color: '#475569' }}>
            ANO LETIVO
          </label>
          <select
            id="ano-lista-matriculas"
            value={anoLetivoId}
            onChange={(event) => {
              setAnoLetivoSelecionadoId(event.target.value);
              setTurmaSelecionadaId(TURMA_PADRAO);
            }}
            disabled={carregandoAnos || anosLetivos.length === 0}
            style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', background: '#fff' }}
          >
            <option value="">{carregandoAnos ? 'A carregar anos letivos...' : 'Selecione um ano letivo'}</option>
            {anosLetivos.map((ano) => {
              const id = ano.ano_letivo_id || ano.id;
              return (
                <option key={id} value={id}>
                  {ano.ano_nome}{ano.ativo ? ' (Atual)' : ''}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <label htmlFor="turma-lista-matriculas" style={{ display: 'block', marginBottom: '7px', fontSize: '12px', fontWeight: 700, color: '#475569' }}>
            TURMA
          </label>
          <select
            id="turma-lista-matriculas"
            value={turmaSelecionadaEfectivaId}
            onChange={(event) => setTurmaSelecionadaId(event.target.value)}
            disabled={!anoLetivoId || carregandoTurmas || Boolean(erroTurmas)}
            style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', background: '#fff' }}
          >
            {turmaSelecionadaId === TURMA_PADRAO && <option value={TURMA_PADRAO}>A carregar turmas...</option>}
            <option value={TODAS_TURMAS}>Todas as turmas</option>
            {turmas.map((turma) => (
              <option key={turma.id} value={turma.id}>
                {[turma.nome, turma.classe, turma.polo_nome].filter(Boolean).join(' · ')}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="periodo-lista-matriculas" style={{ display: 'block', marginBottom: '7px', fontSize: '12px', fontWeight: 700, color: '#475569' }}>
            PERÍODO DAS MATRÍCULAS
          </label>
          <select
            id="periodo-lista-matriculas"
            value={periodo}
            onChange={(event) => setPeriodo(event.target.value)}
            style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', background: '#fff' }}
          >
            <option value="hoje">Hoje</option>
            <option value="ultimos_7_dias">Última Semana</option>
            <option value="este_mes">Este Mês</option>
            <option value="ano_letivo">Ano Letivo</option>
          </select>
        </div>
      </section>

      {!anoLetivoId && !carregandoAnos ? (
        <section style={{ padding: '36px 20px', textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#fff', color: '#64748b' }}>
          Selecione um ano letivo para consultar as matrículas.
        </section>
      ) : erroTurmas ? (
        <p role="alert" style={{ padding: '32px', textAlign: 'center', color: '#991b1b' }}>
          Não foi possível carregar as turmas: {erroTurmas.message}
        </p>
      ) : carregandoTurmas || turmaSelecionadaEfectivaId === TURMA_PADRAO ? (
        <p role="status" style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>A carregar turmas...</p>
      ) : erroMatriculas ? (
        <section role="alert" style={{ padding: '36px 20px', textAlign: 'center', border: '1px solid #fecaca', borderRadius: '12px', background: '#fff1f2', color: '#991b1b' }}>
          Não foi possível consultar as matrículas: {erroMatriculas.message}
        </section>
      ) : isLoading ? (
        <p role="status" style={{ padding: '32px', textAlign: 'center', color: '#64748b' }}>A carregar matrículas...</p>
      ) : matriculas.length === 0 ? (
        <section style={{ padding: '44px 20px', textAlign: 'center', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#fff', color: '#64748b' }}>
          Matrículas encontradas: <strong>0</strong>. Não existem matrículas para este período, turma e ano letivo.
        </section>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          <p style={{ margin: 0, color: '#475569', fontSize: '13px' }}>
            Matrículas encontradas: <strong>{matriculas.length}</strong>
          </p>
          {matriculas.map((matricula, index) => {
            const pagamentos = Array.isArray(matricula.pagamentos) ? matricula.pagamentos : [];
            const totalRegistado = pagamentos.reduce((total, pagamento) => total + (Number(pagamento.valor) || 0), 0);
            return (
              <article
                key={matricula.matricula_id}
                style={{ padding: '20px', border: '1px solid #e2e8f0', borderRadius: '12px', background: '#fff', boxShadow: '0 1px 3px rgba(15, 23, 42, .04)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                    {matricula.foto_url && (
                      <img
                        src={matricula.foto_url}
                        alt={`Fotografia de ${matricula.nome}`}
                        style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover' }}
                      />
                    )}
                    <div>
                      <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a' }}>
                        <span style={{ marginRight: '8px', color: '#64748b' }}>{index + 1}.</span>
                        {matricula.nome} {matricula.apelido || ''}
                      </h2>
                      <p style={{ margin: '6px 0', color: '#64748b', fontSize: '13px' }}>
                        ID: {matricula.login_id || '—'} · {matricula.telefone || 'Sem telemóvel'} · Matrícula {matricula.numero_matricula || '—'}
                      </p>
                    </div>
                  </div>
                  <span
                    style={{
                      padding: '7px 10px',
                      borderRadius: '7px',
                      background: matricula.estado === 'ativa' ? '#dcfce7' : matricula.estado === 'pendente' ? '#fef3c7' : '#f1f5f9',
                      color: matricula.estado === 'ativa' ? '#166534' : matricula.estado === 'pendente' ? '#92400e' : '#475569',
                      fontSize: '12px',
                      fontWeight: 700
                    }}
                  >
                    {estadoMatricula[matricula.estado] || matricula.estado || '—'}
                  </span>
                </div>
                <details style={{ marginTop: '14px', borderTop: '1px solid #e2e8f0', paddingTop: '12px' }}>
                  <summary style={{ cursor: 'pointer', color: '#64788b' }}>
                    Ver informações e pagamentos
                    {matricula.estado === 'ativa' ? ` · ${pagamentos.length} pagamento(s)` : ''}
                  </summary>
                  <div style={{ paddingTop: '12px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', marginBottom: '14px', padding: '14px', background: '#f8fafc', borderRadius: '8px', color: '#334155', fontSize: '13px' }}>
                      <div><strong>Data de matrícula:</strong> {formatarData(matricula.data_registo)}</div>
                      <div><strong>Ano letivo:</strong> {matricula.ano_nome || '—'}</div>
                      <div><strong>Polo / turma:</strong> {[matricula.polo_nome, matricula.turma_nome, matricula.classe].filter(Boolean).join(' · ') || '—'}</div>
                    </div>
                    {matricula.estado === 'pendente' && (
                      <p style={{ margin: '0 0 12px', color: '#92400e', fontSize: '13px' }}>
                        Matrícula pendente de pagamento. Será ativada após o registo do pagamento pela Secretaria.
                      </p>
                    )}
                    <section aria-label={`Pagamentos de ${matricula.nome}`}>
                      <h3 style={{ margin: '0 0 10px', fontSize: '15px', color: '#0f172a' }}>
                        Histórico de pagamentos — {matricula.ano_nome || 'Ano letivo selecionado'}
                      </h3>
                      {pagamentos.length === 0 ? (
                        <p style={{ margin: 0, color: '#64748b', fontSize: '13px' }}>Nenhum pagamento registado neste ano letivo.</p>
                      ) : (
                        <>
                          <p style={{ margin: '0 0 10px', color: '#334155', fontSize: '13px' }}>
                            Total registado: <strong>{formatarMoeda(totalRegistado)}</strong>
                          </p>
                          <div style={{ display: 'grid', gap: '8px' }}>
                            {pagamentos.map((pagamento) => (
                              <div
                                key={pagamento.pagamento_id}
                                style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px', padding: '10px 12px', borderRadius: '8px', background: '#f8fafc', color: '#334155', fontSize: '13px' }}
                              >
                                <div><strong>{pagamento.item_nome || 'Pagamento escolar'}</strong></div>
                                <div>{formatarData(pagamento.data_pagamento)}</div>
                                <div>{formatarMoeda(pagamento.valor)}</div>
                                <div>{pagamento.referencia || 'Sem referência'} · {pagamento.estado || 'Registado'}</div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </section>
                  </div>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
