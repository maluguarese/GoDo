/*
 * Dados demonstrativos do protótipo.
 * Valores marcados "referência" foram lidos na imagem de referência.
 * Valores marcados "criado para o protótipo" NÃO estão na referência e são provisórios
 * (ver documentacao/decisoes-pendentes.md).
 */
window.GoDo = window.GoDo || {};

GoDo.data = (function () {
  return {
    // Conta pública de demonstração (protótipo sem servidor). Senha de teste, não real.
    demoAccount: {
      id: 'joao',
      nickname: 'João',
      email: 'joao@godo.app',
      password: 'godo1234'
    },

    // Estatísticas iniciais do João (XP, horas e sessões: referência)
    demoUserStats: {
      xp: 1240,
      focusMinutes: 18 * 60,
      sessions: 24,
      customActivities: [],
      favoriteActivities: []
    },

    /*
     * Histórico diário de foco (minutos por dia), gerado em relação ao dia em que o app é aberto
     * para o calendário e o gráfico poderem ser navegados. Criado para o protótipo.
     *  - streak: minutos da sequência atual, do dia mais antigo ao mais recente;
     *  - streakEndsToday: a sequência termina hoje (senão, termina ontem);
     *  - extra: [dias atrás, minutos] de dias com foco fora da sequência atual.
     * O tamanho das sequências vem da referência (João 7 dias, Enzo 12 dias).
     */
    demoHistory: {
      streak: [45, 30, 60, 45, 90, 25, 45],
      streakEndsToday: false,
      extra: [[9, 30], [10, 45], [13, 20], [17, 60], [18, 30], [23, 45], [27, 25], [31, 50], [33, 40],
        [38, 30], [44, 60], [47, 35], [52, 20], [58, 45]]
    },

    // Estatísticas iniciais de uma conta recém-criada (decisão técnica)
    emptyStats: function () {
      return { xp: 0, focusMinutes: 0, sessions: 0, log: {}, customActivities: [], favoriteActivities: [] };
    },

    // tone = cor do avatar (criado para o protótipo)
    friends: [
      {
        id: 'enzo',
        name: 'Enzo',
        tone: 'orange',
        xp: 1980, // referência
        focusMinutes: 28 * 60, // referência
        // Ofensiva de 12 dias (referência); minutos criados para o protótipo
        history: { streak: [60, 45, 90, 30, 75, 60, 45, 120, 90, 60, 45, 90], streakEndsToday: true,
          extra: [[14, 60], [16, 45], [20, 90], [25, 30], [29, 60], [35, 45], [41, 75], [49, 60]] }
      },
      {
        id: 'ana',
        name: 'Ana',
        tone: 'yellow',
        xp: 980, // referência (ranking)
        focusMinutes: 14 * 60, // criado para o protótipo
        history: { streak: [30, 45, 20, 60, 45], streakEndsToday: true,
          extra: [[7, 30], [11, 45], [15, 20], [22, 40], [30, 30], [37, 45]] } // criado para o protótipo
      },
      {
        id: 'carla',
        name: 'Carla',
        tone: 'coral',
        xp: 760, // referência (ranking)
        focusMinutes: 11 * 60, // criado para o protótipo
        history: { streak: [60, 90, 120], streakEndsToday: true,
          extra: [[6, 45], [9, 60], [12, 30], [19, 90], [26, 60], [40, 45]] } // criado para o protótipo
      },
      {
        id: 'pedro',
        name: 'Pedro',
        tone: 'brown',
        xp: 540, // referência (ranking)
        focusMinutes: 8 * 60, // criado para o protótipo
        history: { streak: [40, 30], streakEndsToday: false,
          extra: [[5, 20], [8, 25], [13, 30], [21, 20], [34, 40]] } // criado para o protótipo
      }
    ],

    /*
     * Publicações iniciais do feed (compartilhamentos pós-sessão).
     * Atividade, tempo e XP de Enzo, Ana e Carla (as mais recentes): referência. Textos, curtidas e
     * as demais publicações: criados para o protótipo. minutesAgo vira uma data real na primeira abertura.
     */
    seedPosts: [
      { id: 'p_enzo_1', authorId: 'enzo', activityId: 'estudo', activityLabel: 'Estudo', minutes: 90, xp: 320,
        minutesAgo: 20, baseLikes: 12, text: 'Revisão de cálculo feita. Amanhã tem simulado!' },
      { id: 'p_ana_1', authorId: 'ana', activityId: 'leitura', activityLabel: 'Leitura', minutes: 45, xp: 240,
        minutesAgo: 60, baseLikes: 8, text: 'Mais dois capítulos do livro do clube de leitura.' },
      { id: 'p_carla_1', authorId: 'carla', activityId: 'trabalho', activityLabel: 'Trabalho', minutes: 120, xp: 410,
        minutesAgo: 180, baseLikes: 5, text: 'Relatório entregue antes do prazo. Foco total hoje.' },
      { id: 'p_pedro_1', authorId: 'pedro', activityId: 'c_violao', activityLabel: 'Violão', minutes: 30, xp: 165,
        minutesAgo: 26 * 60, baseLikes: 3, text: 'Meia hora treinando a música nova.' },
      { id: 'p_joao_1', authorId: 'joao', activityId: 'estudo', activityLabel: 'Estudo', minutes: 45, xp: 240,
        minutesAgo: 30 * 60, baseLikes: 2, friendLikes: ['Ana'], text: 'Primeira sessão da semana concluída.' },
      { id: 'p_enzo_2', authorId: 'enzo', activityId: 'estudo', activityLabel: 'Estudo', minutes: 60, xp: 315,
        minutesAgo: 2 * 24 * 60 + 90, baseLikes: 9, text: 'Simulado de física: errei menos que na semana passada.' },
      { id: 'p_ana_2', authorId: 'ana', activityId: 'leitura', activityLabel: 'Leitura', minutes: 30, xp: 165,
        minutesAgo: 3 * 24 * 60 + 200, baseLikes: 4, text: '' },
      { id: 'p_carla_2', authorId: 'carla', activityId: 'trabalho', activityLabel: 'Trabalho', minutes: 90, xp: 465,
        minutesAgo: 4 * 24 * 60 + 60, baseLikes: 6, text: 'Planejamento do mês fechado.' }
    ],

    // Notificações iniciais da conta demo (criadas para o protótipo)
    seedNotifications: [
      { type: 'rank-passed', data: { friendId: 'enzo', friendName: 'Enzo' }, minutesAgo: 35, read: false },
      { type: 'like', data: { friendName: 'Ana', activityLabel: 'Estudo' }, minutesAgo: 150, read: false },
      { type: 'friend-post', data: { friendName: 'Carla', activityLabel: 'Trabalho' }, minutesAgo: 180, read: true },
      { type: 'level-near', data: { remaining: 260, level: 5 }, minutesAgo: 24 * 60, read: true },
      { type: 'you-passed', data: { friendName: 'Ana' }, minutesAgo: 2 * 24 * 60, read: true }
    ],

    // Curtidas simuladas que chegam alguns segundos depois de publicar (demonstração)
    simulatedLikes: [
      { friendId: 'enzo', delayMs: 4000 },
      { friendId: 'ana', delayMs: 9000 }
    ],

    // Tempo de foco: mínimo e passo pedidos pela usuária; máximo de 4 h escolhido por ela
    duration: { min: 15, max: 240, step: 5, lapMinutes: 60 },

    // Atividades padrão (referência); a pessoa pode criar outras e fixar favoritas no topo
    activities: [
      { id: 'estudo', label: 'Estudo' },
      { id: 'trabalho', label: 'Trabalho' },
      { id: 'leitura', label: 'Leitura' }
    ],
    maxCustomActivities: 8,
    maxPostLength: 280,

    // Seleção inicial da tela Nova sessão (referência)
    sessionDefaults: { durationMin: 45, activity: 'estudo', alertEnabled: true },

    monthNames: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto',
      'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    monthShort: ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'],
    // Cabeçalho do calendário começa no domingo (referência)
    weekdayInitials: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
    weekdayNames: ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'],
    // Gráfico semanal vai de segunda a domingo (referência)
    chartInitials: ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'],
    chartNames: ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']
  };
})();
