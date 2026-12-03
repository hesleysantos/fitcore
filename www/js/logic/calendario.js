// Calendário do início: mostra somente registros concluídos. A agenda e os planos futuros nunca geram marca.
import { ESPORTE_POR_ID } from '../data/esportes.js';

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const chaveData = (valor) => {
  if (typeof valor === 'string' && DIA.test(valor)) return valor;
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function registrosConcluidosPorDia(state) {
  const dias = new Map();
  const caixa = (data) => {
    if (!DIA.test(data)) return null;
    if (!dias.has(data)) dias.set(data, { musculacao: [], corridas: [], atividades: [] });
    return dias.get(data);
  };
  for (const sessao of Array.isArray(state && state.sessions) ? state.sessions : []) {
    if (!sessao || !sessao.fim) continue;
    const dia = caixa(chaveData(sessao.inicio));
    if (dia) dia.musculacao.push(sessao);
  }
  for (const corrida of Array.isArray(state && state.runs) ? state.runs : []) {
    if (!corrida || !DIA.test(corrida.data)) continue;
    const dia = caixa(corrida.data);
    if (dia) dia.corridas.push(corrida);
  }
  for (const atividade of Array.isArray(state && state.atividades) ? state.atividades : []) {
    if (!atividade || !DIA.test(atividade.data) || !ESPORTE_POR_ID.has(atividade.esporte)) continue;
    const dia = caixa(atividade.data);
    if (dia) dia.atividades.push({ ...atividade, nome: ESPORTE_POR_ID.get(atividade.esporte).nome });
  }
  return dias;
}

export function modeloMes(state, ano, mes) {
  const primeiro = new Date(ano, mes, 1);
  const diasMes = new Date(ano, mes + 1, 0).getDate();
  const deslocamento = (primeiro.getDay() + 6) % 7; // segunda-feira primeiro
  const total = Math.ceil((deslocamento + diasMes) / 7) * 7;
  const marcados = registrosConcluidosPorDia(state);
  const celulas = Array.from({ length: total }, (_, i) => {
    const dia = i - deslocamento + 1;
    if (dia < 1 || dia > diasMes) return { dia: 0, data: '', registros: null };
    const data = `${ano}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
    return { dia, data, registros: marcados.get(data) || null };
  });
  return { ano, mes, diasMes, celulas };
}
