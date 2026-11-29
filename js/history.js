/*
 * Histórico diário de foco: datas, ofensiva e semanas.
 * O histórico é um mapa { 'AAAA-MM-DD': minutos } por pessoa; calendário, gráfico semanal
 * e ofensiva são todos calculados a partir dele.
 */
window.GoDo = window.GoDo || {};

GoDo.history = (function () {
  const DAY_MS = 24 * 60 * 60 * 1000;

  function startOfDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addDays(date, n) {
    const d = startOfDay(date);
    d.setDate(d.getDate() + n);
    return d;
  }

  function dayKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  /** Segunda-feira da semana da data (o gráfico vai de segunda a domingo). */
  function weekStart(date) {
    const d = startOfDay(date);
    return addDays(d, -((d.getDay() + 6) % 7));
  }

  /** Monta o histórico a partir de uma descrição relativa ao dia de hoje (ver GoDo.data). */
  function buildLog(spec, now) {
    const today = startOfDay(new Date(now));
    const end = spec.streakEndsToday ? today : addDays(today, -1);
    const log = {};
    spec.streak.forEach((minutes, i) => {
      log[dayKey(addDays(end, i - spec.streak.length + 1))] = minutes;
    });
    (spec.extra || []).forEach((pair) => {
      const key = dayKey(addDays(today, -pair[0]));
      if (!log[key]) log[key] = pair[1];
    });
    return log;
  }

  /**
   * Ofensiva atual: dias seguidos com foco terminando hoje, ou ontem se ainda não houve
   * foco hoje (a ofensiva só se perde depois de um dia inteiro sem foco).
   */
  function streak(log, now) {
    const today = startOfDay(new Date(now));
    let cursor = log[dayKey(today)] > 0 ? today : addDays(today, -1);
    const days = new Set();
    while (log[dayKey(cursor)] > 0) {
      days.add(dayKey(cursor));
      cursor = addDays(cursor, -1);
    }
    return { count: days.size, days: days, activeToday: log[dayKey(today)] > 0 };
  }

  /** Maior sequência de dias seguidos com foco em todo o histórico. */
  function longestStreak(log) {
    const keys = Object.keys(log).filter((k) => log[k] > 0).sort();
    let best = 0;
    let run = 0;
    let prev = null;
    keys.forEach((key) => {
      const date = new Date(key + 'T00:00:00');
      run = prev && Math.round((date - prev) / DAY_MS) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = date;
    });
    return best;
  }

  function minutesOn(log, date) {
    return log[dayKey(date)] || 0;
  }

  /** Primeiro mês com registro (para limitar a navegação para trás). */
  function firstMonth(log, now) {
    const keys = Object.keys(log).filter((k) => log[k] > 0).sort();
    const first = keys.length ? new Date(keys[0] + 'T00:00:00') : new Date(now);
    return new Date(first.getFullYear(), first.getMonth(), 1);
  }

  return {
    DAY_MS: DAY_MS,
    startOfDay: startOfDay,
    addDays: addDays,
    dayKey: dayKey,
    weekStart: weekStart,
    buildLog: buildLog,
    streak: streak,
    longestStreak: longestStreak,
    minutesOn: minutesOn,
    firstMonth: firstMonth
  };
})();
