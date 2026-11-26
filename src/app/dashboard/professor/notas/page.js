'use client';
import { API_BASE } from '@/utils/api-base';

import React, { useState, useEffect, useRef } from 'react';
import { BsJournalCheck, BsFileExcel, BsSave, BsDownload, BsUpload } from 'react-icons/bs';
import { useTeacherPageHeader } from '@/components/teacher-dashboard-shell';
import '@/styles/adm-alunos.css';
import '@/styles/direcao-inline-notas.css';
import '@/styles/professor-notas.css';

const API_NOTAS = `${API_BASE}/api/v1/notas`;
const API_PROFESSORES = `${API_BASE}/api/v1/professores`;

async function lerRespostaApi(response) {
    const texto = await response.text();
    let data;
    try {
        data = texto ? JSON.parse(texto) : {};
    } catch {
        throw new Error(`A API de notas respondeu com conteúdo inválido (HTTP ${response.status}).`);
    }
    if (!response.ok || data.success !== true) {
        throw new Error(data.message || `Falha no pedido à API de notas (HTTP ${response.status}).`);
    }
    return data;
}

export default function GestaoNotasUnificadaPage() {
    const [subAba, setSubAba] = useState('ecra'); // 'ecra' ou 'excel'
    const [turmas, setTurmas] = useState([]);
    const [anosLetivos, setAnosLetivos] = useState([]);
    const [anoLetivoId, setAnoLetivoId] = useState('');
    const [turmaId, setTurmaId] = useState('');
    const turmasDisponiveis = turmas.filter((turma) => turma.ano_letivo_id === anoLetivoId);
    const [disciplinas, setDisciplinas] = useState([]);
    const [turmaDisciplinaId, setTurmaDisciplinaId] = useState('');
    const [trimestres, setTrimestres] = useState([]);
    const [trimestreId, setTrimestreId] = useState('');

    // Estados para Ecrã (Grelha)
    const [listaNotas, setListaNotas] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    // Estados para Excel
    const [ficheiro, setFicheiro] = useState(null);
    const [loadingUpload, setLoadingUpload] = useState(false);
    const [loadingModelo, setLoadingModelo] = useState(false);
    const [successMsg, setSuccessMsg] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const disciplinasPedidoAtual = useRef(0);
    const grelhaPedidoAtual = useRef(0);
    const trimestresPedidoAtual = useRef(0);

    const carregarTurmas = async () => {
        try {
            setErrorMsg('');
            const res = await fetch(`${API_PROFESSORES}/meu-painel/turmas`, { credentials: 'include', cache: 'no-store' });
            const data = await lerRespostaApi(res);
            const todas = [...(data.turmasDiretor || []), ...(data.turmasLecionadas || [])];
            const unicas = Array.from(new Map(todas.map((turma) => [turma.turma_id, turma])).values());
            setTurmas(unicas);
        } catch (err) {
            console.error('Erro ao carregar turmas:', err);
            setTurmas([]);
            setTurmaId('');
            setErrorMsg(err.message || 'Não foi possível carregar as suas turmas.');
        }
    };

    const carregarAnosLetivos = async () => {
        try {
            const res = await fetch(`${API_NOTAS}/anos-letivos`, { credentials: 'include', cache: 'no-store' });
            const data = await lerRespostaApi(res);
            const lista = Array.isArray(data.dados) ? data.dados : [];
            setAnosLetivos(lista);
            setAnoLetivoId((atual) => lista.some((ano) => ano.id === atual)
                ? atual
                : (lista.find((ano) => ano.ativo)?.id || lista[0]?.id || ''));
            if (lista.length === 0) setErrorMsg('Não há anos letivos associados à escola.');
        } catch (err) {
            console.error('Erro ao carregar anos letivos:', err);
            setAnosLetivos([]);
            setAnoLetivoId('');
            setErrorMsg(err.message || 'Não foi possível carregar os anos letivos.');
        }
    };

    const carregarDisciplinas = async (tId, pedidoId = ++disciplinasPedidoAtual.current) => {
        try {
            setErrorMsg('');
            const res = await fetch(`${API_NOTAS}/turmas/${encodeURIComponent(tId)}/disciplinas`, { credentials: 'include', cache: 'no-store' });
            const data = await lerRespostaApi(res);
            if (pedidoId !== disciplinasPedidoAtual.current) return;
            const lista = Array.isArray(data.dados) ? data.dados : [];
            setDisciplinas(lista);
            setTurmaDisciplinaId((atual) => lista.some((d) => d.turma_disciplina_id === atual) ? atual : (lista[0]?.turma_disciplina_id || ''));
        } catch (err) {
            if (pedidoId !== disciplinasPedidoAtual.current) return;
            console.error('Erro ao carregar disciplinas:', err);
            setDisciplinas([]);
            setTurmaDisciplinaId('');
            setErrorMsg(err.message || 'Não foi possível carregar as disciplinas desta turma.');
        }
    };

    const carregarTrimestres = async (anoId, pedidoId) => {
        try {
            const params = new URLSearchParams({ ano_letivo_id: anoId });
            const res = await fetch(`${API_NOTAS}/trimestres?${params}`, { credentials: 'include', cache: 'no-store' });
            const data = await lerRespostaApi(res);
            if (pedidoId !== trimestresPedidoAtual.current) return;
            const lista = Array.isArray(data.dados) ? data.dados : [];
            setTrimestres(lista);
            setTrimestreId(lista[0]?.id || '');
            if (lista.length === 0) setErrorMsg('Não há períodos disponíveis neste ano letivo.');
        } catch (err) {
            if (pedidoId !== trimestresPedidoAtual.current) return;
            console.error('Erro ao carregar trimestres:', err);
            setTrimestres([]);
            setTrimestreId('');
            setErrorMsg(err.message || 'Não foi possível carregar os períodos letivos.');
        }
    };

    const carregarGrelhaNotas = async (tId, tdId, trId, pedidoId = ++grelhaPedidoAtual.current) => {
        if (!tId || !tdId || !trId || pedidoId !== grelhaPedidoAtual.current) return;
        try {
            setLoading(true);
            setErrorMsg('');
            const params = new URLSearchParams({ turma_id: tId, turma_disciplina_id: tdId, trimestre_id: trId });
            const res = await fetch(`${API_NOTAS}/grelha?${params}`, { credentials: 'include', cache: 'no-store' });
            const data = await lerRespostaApi(res);
            if (pedidoId !== grelhaPedidoAtual.current) return;
            setListaNotas(Array.isArray(data.dados) ? data.dados : []);
        } catch (err) {
            if (pedidoId !== grelhaPedidoAtual.current) return;
            console.error('Erro ao carregar grelha de notas:', err);
            setListaNotas([]);
            setErrorMsg(err.message || 'Não foi possível carregar as notas da turma.');
        } finally {
            if (pedidoId === grelhaPedidoAtual.current) setLoading(false);
        }
    };

    const handleAlterarNota = (matriculaId, campo, valor) => {
        setListaNotas(prev => prev.map(aluno => {
            if (aluno.matricula_id !== matriculaId) return aluno;
            const updated = { ...aluno, [campo]: valor };
            
            // Recálculo local visual dinâmico antes de salvar
            const n1 = parseFloat(updated.n1) || 0;
            const n2 = parseFloat(updated.n2) || 0;
            const n3 = parseFloat(updated.n3) || 0;
            const n4 = parseFloat(updated.n4) || 0;
            const pf = parseFloat(updated.prova_final) || 0;

            const preenc = [updated.n1, updated.n2, updated.n3, updated.n4].filter(v => v !== '' && v !== null && !isNaN(v));
            if (preenc.length > 0) {
                const soma = preenc.reduce((acc, curr) => acc + Number(curr), 0);
                updated.mac = Number((soma / preenc.length).toFixed(2));
            } else {
                updated.mac = '';
            }

            if (updated.mac !== '' && updated.prova_final !== '' && updated.prova_final !== null && !isNaN(updated.prova_final)) {
                updated.mf = Number(((updated.mac + pf) / 2).toFixed(2));
            } else if (updated.mac !== '') {
                updated.mf = updated.mac;
            } else {
                updated.mf = '';
            }

            return updated;
        }));
    };

    const handleSalvarEcra = async (e) => {
        e.preventDefault();
        try {
            setSaving(true);
            setErrorMsg('');
            setSuccessMsg('');
            const payload = {
                turma_id: turmaId,
                turma_disciplina_id: turmaDisciplinaId,
                trimestre_id: trimestreId,
                notas: listaNotas.map(a => ({
                    matricula_id: a.matricula_id,
                    n1: a.n1 !== '' ? Number(a.n1) : null,
                    n2: a.n2 !== '' ? Number(a.n2) : null,
                    n3: a.n3 !== '' ? Number(a.n3) : null,
                    n4: a.n4 !== '' ? Number(a.n4) : null,
                    prova_final: a.prova_final !== '' ? Number(a.prova_final) : null
                }))
            };

            const res = await fetch(`${API_NOTAS}/salvar-grelha`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const data = await lerRespostaApi(res);
            setSuccessMsg(data.message || 'Notas e médias gravadas com sucesso!');
            setTimeout(() => setSuccessMsg(''), 4000);
            await carregarGrelhaNotas(turmaId, turmaDisciplinaId, trimestreId);
        } catch (err) {
            setErrorMsg(err.message || 'Erro ao comunicar com o servidor.');
        } finally {
            setSaving(false);
        }
    };

    const handleBaixarModelo = async () => {
        if (!turmaId || !turmaDisciplinaId || !trimestreId) {
            setErrorMsg('Selecione a turma, a disciplina e o trimestre antes de baixar o modelo.');
            return;
        }
        try {
            setLoadingModelo(true);
            setErrorMsg('');
            const params = new URLSearchParams({ turma_id: turmaId, turma_disciplina_id: turmaDisciplinaId, trimestre_id: trimestreId });
            const response = await fetch(`${API_NOTAS}/exportar-modelo?${params}`, { credentials: 'include', cache: 'no-store' });
            if (!response.ok) await lerRespostaApi(response);
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `pauta_notas_turma_${turmaId}.xlsx`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) {
            setErrorMsg(err.message || 'Não foi possível descarregar o modelo Excel.');
        } finally {
            setLoadingModelo(false);
        }
    };

    const handleUploadExcel = async (e) => {
        e.preventDefault();
        if (!ficheiro || !turmaId || !turmaDisciplinaId || !trimestreId) {
            setErrorMsg('Selecione o ficheiro e todos os filtros obrigatórios.');
            return;
        }
        try {
            setLoadingUpload(true);
            setErrorMsg('');
            setSuccessMsg('');
            const formData = new FormData();
            formData.append('ficheiro', ficheiro);
            formData.append('turma_id', turmaId);
            formData.append('turma_disciplina_id', turmaDisciplinaId);
            formData.append('trimestre_id', trimestreId);

            const res = await fetch(`${API_NOTAS}/importar-excel`, {
                method: 'POST',
                credentials: 'include',
                body: formData
            });
            const data = await lerRespostaApi(res);
            setSuccessMsg(data.message || 'Importação Excel concluída com sucesso!');
            setFicheiro(null);
            setSubAba('ecra');
        } catch (err) {
            setErrorMsg(err.message || 'Erro ao processar ficheiro Excel.');
        } finally {
            setLoadingUpload(false);
        }
    };

    useTeacherPageHeader({
        title: 'GESTÃO DE NOTAS TRIMESTRAIS',
        description: 'Registe e consulte as avaliações dos alunos por disciplina e período.',
        onRefresh: async () => {
            const pedidoId = ++grelhaPedidoAtual.current;
            const tarefas = [carregarTurmas(), carregarAnosLetivos()];
            if (turmaId && turmaDisciplinaId && trimestreId && subAba === 'ecra') {
                tarefas.push(carregarGrelhaNotas(turmaId, turmaDisciplinaId, trimestreId, pedidoId));
            }
            await Promise.all(tarefas);
        },
        actions: [
            {
                label: 'Guardar notas',
                icon: <BsSave />,
                disabled: saving || !listaNotas.length || subAba !== 'ecra',
                onClick: () => handleSalvarEcra({ preventDefault() {} })
            },
            {
                label: subAba === 'excel' ? 'Voltar à pauta' : 'Importar / exportar',
                icon: <BsFileExcel />,
                variant: 'secondary',
                onClick: () => setSubAba((current) => current === 'excel' ? 'ecra' : 'excel')
            }
        ]
    });

    useEffect(() => {
        void Promise.all([carregarTurmas(), carregarAnosLetivos()]);
    }, []);

    useEffect(() => {
        const disponiveis = anoLetivoId ? turmas.filter((turma) => turma.ano_letivo_id === anoLetivoId) : [];
        if (disponiveis.some((turma) => turma.turma_id === turmaId)) return;
        disciplinasPedidoAtual.current += 1;
        grelhaPedidoAtual.current += 1;
        setListaNotas([]);
        setDisciplinas([]);
        setTurmaDisciplinaId('');
        setTurmaId(disponiveis[0]?.turma_id || '');
    }, [anoLetivoId, turmas, turmaId]);

    useEffect(() => {
        const pedidoId = ++trimestresPedidoAtual.current;
        setTrimestres([]);
        setTrimestreId('');
        if (!anoLetivoId) return undefined;
        void carregarTrimestres(anoLetivoId, pedidoId);
        return () => {
            if (trimestresPedidoAtual.current === pedidoId) trimestresPedidoAtual.current += 1;
        };
    }, [anoLetivoId]);

    useEffect(() => {
        const pedidoId = ++disciplinasPedidoAtual.current;
        if (!turmaId) {
            setDisciplinas([]);
            setTurmaDisciplinaId('');
            return undefined;
        }
        void carregarDisciplinas(turmaId, pedidoId);
        return () => {
            if (disciplinasPedidoAtual.current === pedidoId) disciplinasPedidoAtual.current += 1;
        };
    }, [turmaId]);

    useEffect(() => {
        const pedidoId = ++grelhaPedidoAtual.current;
        if (!turmaId || !turmaDisciplinaId || !trimestreId || subAba !== 'ecra') {
            setListaNotas([]);
            setLoading(false);
            return undefined;
        }
        void carregarGrelhaNotas(turmaId, turmaDisciplinaId, trimestreId, pedidoId);
        return () => {
            if (grelhaPedidoAtual.current === pedidoId) grelhaPedidoAtual.current += 1;
        };
    }, [turmaId, turmaDisciplinaId, trimestreId, subAba]);

    return (
        <div className="teacher-grades-page admin-page-layout">
            {errorMsg && <p className="teacher-grades-feedback is-error" role="alert">{errorMsg}</p>}
            {successMsg && <p className="teacher-grades-feedback is-success" role="status">{successMsg}</p>}

            <section className="teacher-grades-context" aria-label="Contexto da pauta">
                <div className="teacher-grades-context-heading">
                    <div>
                        <span className="teacher-grades-eyebrow">CONTEXTO DA PAUTA</span>
                        <h2>Escolha a turma e o período</h2>
                    </div>
                    <span className="teacher-grades-count" aria-live="polite">
                        {loading ? 'A carregar pauta…' : `${listaNotas.length} ${listaNotas.length === 1 ? 'aluno' : 'alunos'}`}
                    </span>
                </div>

                <div className="teacher-grades-filters">
                    <div className="teacher-grades-field">
                        <label htmlFor="grade-year">Ano letivo</label>
                        <select id="grade-year" value={anoLetivoId} onChange={(e) => {
                            grelhaPedidoAtual.current += 1;
                            disciplinasPedidoAtual.current += 1;
                            setListaNotas([]);
                            setDisciplinas([]);
                            setTurmaDisciplinaId('');
                            setTurmaId('');
                            setTrimestres([]);
                            setTrimestreId('');
                            setAnoLetivoId(e.target.value);
                        }}>
                            {anosLetivos.length ? anosLetivos.map((ano) => <option key={ano.id} value={ano.id}>{ano.ano_nome}</option>) : <option value="">Nenhum ano letivo</option>}
                        </select>
                    </div>
                    <div className="teacher-grades-field">
                        <label htmlFor="grade-class">Turma</label>
                        <select id="grade-class" value={turmaId} onChange={(e) => {
                            grelhaPedidoAtual.current += 1;
                            disciplinasPedidoAtual.current += 1;
                            setListaNotas([]);
                            setDisciplinas([]);
                            setTurmaDisciplinaId('');
                            setTurmaId(e.target.value);
                        }}>
                            {turmasDisponiveis.length ? turmasDisponiveis.map((t) => <option key={t.turma_id} value={t.turma_id}>{t.nome_turma} ({t.classe})</option>) : <option value="">Nenhuma turma neste ano letivo</option>}
                        </select>
                    </div>
                    <div className="teacher-grades-field">
                        <label htmlFor="grade-subject">Disciplina</label>
                        <select id="grade-subject" value={turmaDisciplinaId} onChange={(e) => {
                            grelhaPedidoAtual.current += 1;
                            setListaNotas([]);
                            setTurmaDisciplinaId(e.target.value);
                        }}>
                            {disciplinas.length ? disciplinas.map((d) => <option key={d.turma_disciplina_id} value={d.turma_disciplina_id}>{d.nome}</option>) : <option value="">{turmas.length ? 'Nenhuma disciplina associada a esta turma' : 'Nenhuma turma atribuída'}</option>}
                        </select>
                    </div>
                    <div className="teacher-grades-field">
                        <label htmlFor="grade-term">Trimestre</label>
                        <select id="grade-term" value={trimestreId} onChange={(e) => {
                            grelhaPedidoAtual.current += 1;
                            setListaNotas([]);
                            setTrimestreId(e.target.value);
                        }}>
                            {trimestres.length ? trimestres.map((tr) => <option key={tr.id} value={tr.id}>{tr.nome}</option>) : <option value="">Nenhum trimestre neste ano letivo</option>}
                        </select>
                    </div>
                </div>
            </section>

            <nav className="teacher-grades-tabs" aria-label="Modo de lançamento de notas">
                <button type="button" className={`teacher-grades-tab ${subAba === 'ecra' ? 'is-active' : ''}`} aria-pressed={subAba === 'ecra'} onClick={() => setSubAba('ecra')}>
                    <BsJournalCheck />
                    <span><strong>Lançamento no ecrã</strong><small>Editar notas da turma</small></span>
                </button>
                <button type="button" className={`teacher-grades-tab ${subAba === 'excel' ? 'is-active' : ''}`} aria-pressed={subAba === 'excel'} onClick={() => setSubAba('excel')}>
                    <BsFileExcel />
                    <span><strong>Importar / exportar Excel</strong><small>Trabalhar com uma pauta</small></span>
                </button>
            </nav>

            {subAba === 'ecra' && (
                <section className="teacher-grades-panel" aria-labelledby="teacher-grades-table-title">
                    <div className="teacher-grades-panel-heading">
                        <div>
                            <span className="teacher-grades-eyebrow">AVALIAÇÃO DA TURMA</span>
                            <h2 id="teacher-grades-table-title">Pauta de notas</h2>
                            <p>As médias são atualizadas automaticamente enquanto introduz as notas.</p>
                        </div>
                        <button type="button" onClick={handleSalvarEcra} disabled={saving || !listaNotas.length} className="teacher-grades-save">
                            <BsSave />
                            <span>{saving ? 'A guardar…' : 'Guardar alterações'}</span>
                        </button>
                    </div>

                    {loading ? (
                        <div className="teacher-grades-state" role="status">A carregar pauta e alunos…</div>
                    ) : listaNotas.length === 0 ? (
                        <div className="teacher-grades-state is-empty">
                            <BsJournalCheck />
                            <strong>Nenhum aluno encontrado</strong>
                            <span>Confirme a turma, a disciplina e o trimestre selecionados.</span>
                        </div>
                    ) : (
                        <div className="teacher-grades-table-scroll" role="region" aria-label="Pauta de notas; deslize horizontalmente para ver todas as colunas" tabIndex={0}>
                            <table className="teacher-grades-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Aluno</th>
                                        {['N1', 'N2', 'N3', 'N4'].map((campo) => <th key={campo} scope="col">{campo}</th>)}
                                        <th scope="col">MAC</th>
                                        <th scope="col">Prova final</th>
                                        <th scope="col">MF</th>
                                        <th scope="col">Estado da direção / comentário</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {listaNotas.map((aluno) => {
                                        const nomeCompleto = `${aluno.nome || ''} ${aluno.apelido || ''}`.trim();
                                        const iniciais = nomeCompleto.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();
                                        const estado = ['aprovado', 'rejeitado'].includes(aluno.estado_aprovacao_direcao) ? aluno.estado_aprovacao_direcao : 'pendente';

                                        return (
                                            <tr key={aluno.matricula_id}>
                                                <td className="teacher-grades-student">
                                                    <span className="teacher-grades-avatar" aria-hidden="true">{iniciais || 'A'}</span>
                                                    <span><strong>{nomeCompleto || 'Aluno sem nome'}</strong><small>{aluno.numero_matricula || 'Sem número de matrícula'}</small></span>
                                                </td>
                                                {['n1', 'n2', 'n3', 'n4'].map((campo) => (
                                                    <td key={campo}>
                                                        <input
                                                            className="teacher-grades-score-input"
                                                            type="number"
                                                            step="0.1"
                                                            min="0"
                                                            max="20"
                                                            aria-label={`${campo.toUpperCase()} de ${nomeCompleto || 'aluno'}`}
                                                            value={aluno[campo] ?? ''}
                                                            onChange={(e) => handleAlterarNota(aluno.matricula_id, campo, e.target.value)}
                                                        />
                                                    </td>
                                                ))}
                                                <td><span className="teacher-grades-average is-mac">{aluno.mac ?? '—'}</span></td>
                                                <td>
                                                    <input
                                                        className="teacher-grades-score-input is-final"
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        max="20"
                                                        aria-label={`Prova final de ${nomeCompleto || 'aluno'}`}
                                                        value={aluno.prova_final ?? ''}
                                                        onChange={(e) => handleAlterarNota(aluno.matricula_id, 'prova_final', e.target.value)}
                                                    />
                                                </td>
                                                <td><span className="teacher-grades-average is-mf">{aluno.mf ?? '—'}</span></td>
                                                <td className="teacher-grades-review">
                                                    {aluno.nota_id ? (
                                                        <>
                                                            <span className={`teacher-grade-status is-${estado}`}>
                                                                {estado === 'aprovado' ? 'Aprovada' : estado === 'rejeitado' ? 'Devolvida ao professor' : 'Em análise'}
                                                            </span>
                                                            {aluno.comentario_direcao && <small>{aluno.comentario_direcao}</small>}
                                                        </>
                                                    ) : <span className="teacher-grade-status is-unsubmitted">Ainda não submetida</span>}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}

            {subAba === 'excel' && (
                <section className="teacher-grades-excel" aria-labelledby="teacher-grades-excel-title">
                    <header className="teacher-grades-excel-heading">
                        <span className="teacher-grades-excel-icon"><BsFileExcel /></span>
                        <div>
                            <span className="teacher-grades-eyebrow">PAUTA EM EXCEL</span>
                            <h2 id="teacher-grades-excel-title">Descarregar, preencher e importar</h2>
                            <p>Use o modelo da turma selecionada para evitar erros de correspondência e manter as médias corretas.</p>
                        </div>
                    </header>

                    <div className="teacher-grades-excel-steps">
                        <article className="teacher-grades-excel-card">
                            <div className="teacher-grades-step-icon is-download"><BsDownload /></div>
                            <span className="teacher-grades-step-label">PASSO 1 · MODELO</span>
                            <h3>Descarregar a pauta</h3>
                            <p>O ficheiro inclui a turma, disciplina, ano letivo, trimestre e os alunos inscritos.</p>
                            <ul>
                                <li>Preencha apenas N1, N2, N3, N4 e PF.</li>
                                <li>MAC e MF são calculadas automaticamente.</li>
                                <li>Não altere os nomes das colunas.</li>
                            </ul>
                            <button type="button" onClick={handleBaixarModelo} disabled={loadingModelo || !turmaId || !turmaDisciplinaId || !trimestreId} className="teacher-grades-excel-button is-download">
                                <BsDownload />
                                <span>{loadingModelo ? 'A preparar ficheiro…' : 'Descarregar modelo Excel'}</span>
                            </button>
                        </article>

                        <article className="teacher-grades-excel-card">
                            <div className="teacher-grades-step-icon is-upload"><BsUpload /></div>
                            <span className="teacher-grades-step-label">PASSO 2 · IMPORTAÇÃO</span>
                            <h3>Enviar a pauta preenchida</h3>
                            <p>Selecione o ficheiro que descarregou. O sistema valida as notas e recalcula as médias ao importar.</p>
                            <form onSubmit={handleUploadExcel} className="teacher-grades-upload-form">
                                <label className="teacher-grades-file-picker">
                                    <span className="teacher-grades-file-icon"><BsFileExcel /></span>
                                    <span className="teacher-grades-file-copy">
                                        <strong>{ficheiro ? ficheiro.name : 'Escolher ficheiro Excel'}</strong>
                                        <small>{ficheiro ? 'Ficheiro pronto para importar' : 'Formatos aceites: .xlsx e .xls'}</small>
                                    </span>
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls"
                                        aria-label="Selecionar ficheiro Excel"
                                        onChange={(e) => setFicheiro(e.target.files?.[0] || null)}
                                        required
                                    />
                                </label>
                                <button type="submit" disabled={loadingUpload} className="teacher-grades-excel-button is-upload">
                                    <BsUpload />
                                    <span>{loadingUpload ? 'A importar pauta…' : 'Importar notas'}</span>
                                </button>
                            </form>
                        </article>
                    </div>
                </section>
            )}
        </div>
    );
}