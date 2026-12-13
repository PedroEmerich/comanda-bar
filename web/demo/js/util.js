// Ajudantes do modo demonstração (datas no fuso de São Paulo, arredondamento, estoque).

export const MIN = 60e3;
export const H = 60 * MIN;
export const D = 24 * H;
const SP = 3 * H; // São Paulo = UTC-3 (sem horário de verão desde 2019)

// Igual ao data_br() do banco: dia (AAAA-MM-DD) e hora no fuso de São Paulo
export const diaBR = (ts) => new Date(new Date(ts).getTime() - SP).toISOString().slice(0, 10);
export const horaBR = (ts) => new Date(new Date(ts).getTime() - SP).getUTCHours();
export const meiaNoiteBR = (dia) => Date.parse(`${dia}T00:00:00-03:00`);

export const r2 = (v) => Math.round(v * 100) / 100;
export const r4 = (v) => Math.round(v * 1e4) / 1e4;
export const soma = (lista, f) => lista.reduce((s, x) => s + Number(f(x) || 0), 0);

// Mesmo cálculo do trigger aplicar_movimento: saldo e custo médio ponderado
export function aplicarMovimento(ins, m) {
  const qtd = Number(m.quantidade);
  if (m.tipo === 'entrada' && qtd > 0 && m.custo_unitario != null) {
    const base = Math.max(Number(ins.quantidade), 0);
    ins.custo_unitario = r4((base * ins.custo_unitario + qtd * m.custo_unitario) / (base + qtd || 1));
  }
  ins.quantidade = Math.round((Number(ins.quantidade) + qtd) * 1000) / 1000;
}
