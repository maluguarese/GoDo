/*
 * Regras de XP e nível — PROVISÓRIAS E DEMONSTRATIVAS.
 * Toda a lógica de XP fica centralizada aqui. A regra oficial ainda não foi definida
 * (ver documentacao/decisoes-pendentes.md).
 *
 * Como os números da referência fecham com esta regra:
 *  - Sessão em andamento: 12min46s decorridos × 5 XP/min ≈ 63,8 → arredondado = +64 XP.
 *  - Sessão concluída de 45 min: 45 × 5 = 225 + 15 de bônus = +240 XP.
 *  - 1.240 + 240 = 1.480 XP → "faltam 20 XP para o 5" → nível 5 começa em 1.500 XP.
 */
window.GoDo = window.GoDo || {};

GoDo.xp = (function () {
  const RULES = {
    xpPerMinute: 5,          // XP por minuto de foco
    completionBonus: 15,     // bônus apenas para sessão concluída até o fim
    interruptGraceSeconds: 15, // tempo para voltar ao foco antes da penalidade
    abandonPenaltyRate: 0.5    // sem voltar ao foco, perde 50% do XP acumulado na sessão (TAD / Etapa 1)
  };

  // XP mínimo de cada nível (índice 0 = nível 1). Só o nível 5 = 1.500 XP vem da referência;
  // os demais limiares são provisórios.
  const LEVEL_THRESHOLDS = [0, 300, 700, 1000, 1500, 2100, 2800, 3600, 4500, 5500];

  function thresholdFor(level) {
    if (level <= LEVEL_THRESHOLDS.length) return LEVEL_THRESHOLDS[level - 1];
    // Acima da tabela: +1.000 XP por nível (provisório)
    return LEVEL_THRESHOLDS[LEVEL_THRESHOLDS.length - 1] + (level - LEVEL_THRESHOLDS.length) * 1000;
  }

  /** XP acumulado por um tempo de foco, arredondado ao inteiro mais próximo. */
  function xpForElapsed(elapsedMs) {
    return Math.round((Math.max(0, elapsedMs) / 60000) * RULES.xpPerMinute);
  }

  /**
   * Resultado de uma sessão.
   * outcome: 'completed' (chegou ao fim) | 'ended' (encerrada antes) | 'abandoned' (não voltou ao foco)
   */
  function sessionResult(elapsedMs, outcome) {
    const base = xpForElapsed(elapsedMs);
    if (outcome === 'completed') {
      return { base: base, bonus: RULES.completionBonus, penalty: 0, credited: base + RULES.completionBonus };
    }
    if (outcome === 'ended') {
      return { base: base, bonus: 0, penalty: 0, credited: base };
    }
    // abandoned: perde 50% do XP acumulado, mostrado como penalidade (nunca silenciosa)
    const penalty = Math.round(base * RULES.abandonPenaltyRate);
    return { base: base, bonus: 0, penalty: penalty, credited: base - penalty };
  }

  /**
   * Nível e progresso.
   * A barra da referência representa XP total ÷ limiar do próximo nível
   * (1.240 / 1.500 ≈ 83%, igual ao preenchimento medido).
   */
  function levelInfo(totalXp) {
    let level = 1;
    while (totalXp >= thresholdFor(level + 1)) level++;
    const next = thresholdFor(level + 1);
    return {
      level: level,
      nextLevel: level + 1,
      nextThreshold: next,
      remaining: next - totalXp,
      progress: Math.min(1, totalXp / next)
    };
  }

  return {
    RULES: RULES,
    xpForElapsed: xpForElapsed,
    sessionResult: sessionResult,
    levelInfo: levelInfo
  };
})();
