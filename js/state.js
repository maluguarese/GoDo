/*
 * Estado da aplicação e persistência local.
 * - Funciona mesmo sem localStorage (mantém tudo em memória).
 * - Senhas de contas criadas nunca são guardadas em texto puro (hash com sal).
 *   Não é segurança de produção: o protótipo não tem servidor.
 * - Emite eventos ('posts', 'notifications', 'notification:new') para as telas se atualizarem.
 */
window.GoDo = window.GoDo || {};

GoDo.state = (function () {
  const STORAGE_KEY = 'godo.v1';
  const MAX_CREDITED_IDS = 50;
  const MAX_NOTIFICATIONS = 40;

  let storageOk = canUseStorage();
  const db = load();
  const listeners = {};

  function canUseStorage() {
    try {
      const key = '__godo_teste__';
      window.localStorage.setItem(key, '1');
      window.localStorage.removeItem(key);
      return true;
    } catch (err) {
      return false;
    }
  }

  function emptyDb() {
    return {
      accounts: [],          // contas criadas neste navegador
      currentUserId: null,
      stats: {},             // estatísticas por usuário
      prefs: null,           // última configuração de sessão escolhida
      activeSession: null,   // no máximo uma sessão ativa
      lastResult: null,      // resultado exibido em "Sessão concluída"
      creditedSessionIds: [], // garante que nenhuma sessão credite XP duas vezes
      posts: null,           // publicações do feed (semeadas na primeira abertura)
      notifications: {},     // notificações por usuário
      settings: null         // configurações do app neste aparelho (ver defaultSettings)
    };
  }

  /* Configurações (tela Configurações) ---------------------------------------- */

  // Categorias de aviso que a pessoa pode desligar
  const NOTIF_CATEGORY = {
    'like': 'likes',
    'rank-passed': 'ranking',
    'you-passed': 'ranking',
    'streak': 'streak',
    'level-up': 'level',
    'level-near': 'level',
    'friend-post': 'friends'
  };

  function defaultSettings() {
    return {
      alertSound: true,          // som quando a sessão é interrompida (pedido do P3)
      volume: 80,                // 0 a 100
      vibration: true,           // vibração junto com o som (Android)
      systemNotification: false, // notificação do sistema ao sair do app (pede permissão)
      completionSound: true,     // som ao concluir ou encerrar a sessão
      notif: { likes: true, ranking: true, streak: true, level: true, friends: true },
      reduceMotion: false,       // reduzir animações (além da preferência do sistema)
      largeText: false           // texto 12,5% maior
    };
  }

  function getSettings() {
    const base = defaultSettings();
    const saved = db.settings || {};
    return Object.assign(base, saved, { notif: Object.assign(base.notif, saved.notif || {}) });
  }

  function updateSettings(patch) {
    const current = getSettings();
    const next = Object.assign(current, patch);
    if (patch.notif) next.notif = Object.assign(getSettings().notif, patch.notif);
    db.settings = next;
    save();
    emit('settings', next);
    if (patch.notif) emit('notifications');
    return next;
  }

  function notificationEnabled(type) {
    const category = NOTIF_CATEGORY[type];
    return !category || getSettings().notif[category] !== false;
  }

  function load() {
    const base = emptyDb();
    if (!storageOk) return base;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign(base, JSON.parse(raw)) : base;
    } catch (err) {
      console.warn('GoDo: dados locais ilegíveis; começando do zero.', err);
      return base;
    }
  }

  function save() {
    if (!storageOk) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      storageOk = false;
      console.warn('GoDo: não foi possível salvar localmente; seguindo só em memória.', err);
    }
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeEmail(email) {
    return String(email || '').trim().toLowerCase();
  }

  // Comparação sem acentos e sem diferenciar maiúsculas (nomes de atividade)
  function normalizeText(text) {
    return String(text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  }

  function dayKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  /* Eventos -------------------------------------------------------------------- */

  /** Registra um ouvinte; devolve a função que cancela o registro. */
  function on(type, fn) {
    (listeners[type] = listeners[type] || new Set()).add(fn);
    return () => listeners[type].delete(fn);
  }

  function emit(type, payload) {
    (listeners[type] || []).forEach((fn) => fn(payload));
  }

  /* Hash de senha ------------------------------------------------------------ */

  function randomHex(bytes) {
    const arr = new Uint8Array(bytes);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  // Alternativa quando a Web Crypto não está disponível: FNV-1a com várias rodadas.
  // Evita texto puro, mas não é criptograficamente forte.
  function fallbackHash(input) {
    let hash = 0x811c9dc5;
    for (let round = 0; round < 64; round++) {
      for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
      hash ^= round;
    }
    return 'fnv:' + hash.toString(16);
  }

  async function hashPassword(password, salt) {
    const input = salt + ':' + password;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        const buffer = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
        return 'sha256:' + Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
      } catch (err) {
        // Contextos sem Web Crypto (ex.: alguns acessos por arquivo) caem no hash alternativo
      }
    }
    return fallbackHash(input);
  }

  /* Contas -------------------------------------------------------------------- */

  /* ID do GoDo --------------------------------------------------------------
     Cada conta recebe um ID automático no formato GD-XXXXXX (sem 0, O, 1 e I para
     não confundir ao digitar). Ele aparece só no perfil da própria pessoa e serve
     para os amigos a encontrarem na busca. */
  const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

  function normalizeCode(text) {
    return String(text || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  function codeInUse(code) {
    const norm = normalizeCode(code);
    return db.accounts.some((acc) => normalizeCode(acc.code) === norm) ||
      GoDo.data.friends.some((f) => normalizeCode(f.code) === norm);
  }

  function generateCode() {
    let code;
    do {
      const bytes = new Uint8Array(6);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
      else for (let i = 0; i < 6; i++) bytes[i] = Math.floor(Math.random() * 256);
      code = 'GD-' + Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('');
    } while (codeInUse(code));
    return code;
  }

  // Contas criadas antes desta versão ganham um ID na primeira abertura
  function ensureCodes() {
    let changed = false;
    db.accounts.forEach((acc) => {
      if (!acc.code) {
        acc.code = generateCode();
        changed = true;
      }
    });
    if (changed) save();
  }

  function findAccount(email) {
    const normalized = normalizeEmail(email);
    return db.accounts.find((acc) => acc.email === normalized) || null;
  }

  function findAccountById(id) {
    return db.accounts.find((acc) => acc.id === id) || null;
  }

  function setCurrentUser(id) {
    const now = Date.now();
    db.currentUserId = id;
    if (!db.stats[id]) {
      db.stats[id] = GoDo.data.emptyStats();
    }
    // Sessões e resultados pertencem a um usuário; trocar de conta descarta os de outra pessoa
    if (db.activeSession && db.activeSession.userId !== id) db.activeSession = null;
    if (db.lastResult && db.lastResult.userId !== id) db.lastResult = null;
    seedNotificationsFor(id, now);
    ensureDailyReminder(now);
    save();
  }

  async function login(email, password) {
    const account = findAccount(email);
    if (!account) {
      return {
        ok: false,
        field: 'email',
        message: 'Não encontramos uma conta com este e-mail. Confira o endereço ou crie uma conta.'
      };
    }
    const matches = (await hashPassword(password, account.salt)) === account.passwordHash;
    if (!matches) {
      return { ok: false, field: 'password', message: 'Senha incorreta. Tente novamente.' };
    }
    setCurrentUser(account.id);
    return { ok: true };
  }

  async function register(input) {
    const email = normalizeEmail(input.email);
    if (findAccount(email)) {
      return { ok: false, field: 'email', message: 'Este e-mail já tem uma conta. Entre ou use outro e-mail.' };
    }
    const salt = randomHex(16);
    const account = {
      id: 'u_' + Date.now().toString(36) + randomHex(3),
      nickname: input.nickname.trim(),
      email: email,
      photo: input.photo || null,
      code: generateCode(),
      salt: salt,
      passwordHash: await hashPassword(input.password, salt)
    };
    db.accounts.push(account);
    setCurrentUser(account.id);
    return { ok: true };
  }

  /** Edita apelido e foto de quem está logado. photo: data URL, null (remover) ou undefined (manter). */
  function updateProfile(input) {
    const user = currentUser();
    if (!user) return { ok: false };
    const nickname = String(input.nickname || '').trim().replace(/\s+/g, ' ');
    const account = db.accounts.find((acc) => acc.id === user.id);
    account.nickname = nickname;
    if (input.photo !== undefined) account.photo = input.photo;
    save();
    emit('profile');
    return { ok: true };
  }

  /** Exclui a conta criada neste navegador, com sessões, publicações e notificações. */
  function deleteAccount() {
    const user = currentUser();
    if (!user) return false;
    db.accounts = db.accounts.filter((acc) => acc.id !== user.id);
    delete db.stats[user.id];
    delete db.notifications[user.id];
    db.posts = (db.posts || []).filter((p) => p.authorId !== user.id);
    logout();
    return true;
  }

  function logout() {
    db.currentUserId = null;
    db.activeSession = null;
    db.lastResult = null;
    save();
  }

  function currentUser() {
    if (!db.currentUserId) return null;
    const account = findAccountById(db.currentUserId);
    if (!account) return null;
    return { id: account.id, nickname: account.nickname, email: account.email, photo: account.photo || null, code: account.code };
  }

  function stats() {
    const userStats = db.currentUserId ? db.stats[db.currentUserId] || null : null;
    if (userStats) migrateStats(userStats);
    return userStats;
  }

  // Dados salvos por versões anteriores do protótipo ganham os campos novos
  function migrateStats(userStats) {
    if (!userStats.customActivities) userStats.customActivities = [];
    if (!userStats.favoriteActivities) userStats.favoriteActivities = [];
    if (!userStats.log) {
      userStats.log = {};
      delete userStats.calendar;
      delete userStats.week;
      delete userStats.streak;
      delete userStats.lastSessionDay;
      save();
    }
  }

  /** Ofensiva de quem está logado, calculada a partir do histórico diário. */
  function streak() {
    const userStats = stats();
    return GoDo.history.streak(userStats ? userStats.log : {}, Date.now());
  }

  /* Atividades (padrão + personalizadas, favoritas no topo) --------------------- */

  function activities() {
    const userStats = stats();
    const favorites = userStats ? userStats.favoriteActivities : [];
    const all = GoDo.data.activities.map((a) => ({ id: a.id, label: a.label, custom: false }))
      .concat((userStats ? userStats.customActivities : []).map((a) => ({ id: a.id, label: a.label, custom: true })))
      .map((a) => Object.assign(a, { favorite: favorites.indexOf(a.id) !== -1 }));
    // Favoritas primeiro, na ordem em que foram marcadas; depois as demais na ordem original
    const pinned = favorites.map((id) => all.find((a) => a.id === id)).filter(Boolean);
    return pinned.concat(all.filter((a) => !a.favorite));
  }

  function toggleFavoriteActivity(id) {
    const userStats = stats();
    const i = userStats.favoriteActivities.indexOf(id);
    if (i === -1) userStats.favoriteActivities.push(id);
    else userStats.favoriteActivities.splice(i, 1);
    save();
    return i === -1;
  }

  function activityLabel(id) {
    const found = activities().find((a) => a.id === id);
    return found ? found.label : id;
  }

  function addCustomActivity(label) {
    const userStats = stats();
    const clean = String(label || '').trim().replace(/\s+/g, ' ');
    if (clean.length < 2 || clean.length > 20) {
      return { ok: false, message: 'Use de 2 a 20 caracteres no nome da atividade.' };
    }
    if (activities().some((a) => normalizeText(a.label) === normalizeText(clean))) {
      return { ok: false, message: 'Essa atividade já existe. Escolha outro nome.' };
    }
    if (userStats.customActivities.length >= GoDo.data.maxCustomActivities) {
      return { ok: false, message: 'Você já tem ' + GoDo.data.maxCustomActivities + ' atividades personalizadas. Remova uma para criar outra.' };
    }
    const activity = { id: 'c_' + randomHex(4), label: clean };
    userStats.customActivities.push(activity);
    save();
    return { ok: true, activity: activity };
  }

  function removeCustomActivity(id) {
    const userStats = stats();
    userStats.customActivities = userStats.customActivities.filter((a) => a.id !== id);
    userStats.favoriteActivities = userStats.favoriteActivities.filter((favId) => favId !== id);
    if (db.prefs && db.prefs.activity === id) db.prefs.activity = GoDo.data.sessionDefaults.activity;
    save();
  }

  /* Preferências da nova sessão ----------------------------------------------- */

  function getSessionPrefs() {
    const prefs = Object.assign({}, GoDo.data.sessionDefaults, db.prefs || {});
    // A atividade salva pode ser personalizada de outra conta ou ter sido removida
    if (!activities().some((a) => a.id === prefs.activity)) prefs.activity = GoDo.data.sessionDefaults.activity;
    return prefs;
  }

  function setSessionPrefs(prefs) {
    db.prefs = Object.assign(getSessionPrefs(), prefs);
    save();
  }

  /* Sessão de foco ------------------------------------------------------------ */

  function activeSession() {
    return db.activeSession;
  }

  // Nunca cria um segundo cronômetro: se já existe sessão ativa, devolve a existente.
  function startSession(config) {
    if (db.activeSession) return db.activeSession;
    db.activeSession = {
      id: 's_' + Date.now().toString(36) + randomHex(3),
      userId: db.currentUserId,
      durationMin: config.durationMin,
      activity: config.activity,
      activityLabel: activityLabel(config.activity),
      alertEnabled: !!config.alertEnabled,
      startedAt: Date.now(),
      pausedMs: 0,        // tempo total em interrupções já encerradas (não conta como foco)
      interruption: null  // { startedAt, source: 'visibility' }
    };
    db.lastResult = null;
    save();
    return db.activeSession;
  }

  // Durante a interrupção o cronômetro fica pausado (decisão provisória).
  // Com a confirmação "Encerrar sessão?" aberta, sair do app não conta como interrupção.
  function interruptSession(source, now) {
    const session = db.activeSession;
    if (!session || session.interruption || session.hold) return false;
    session.interruption = { startedAt: now, source: source };
    save();
    return true;
  }

  /** Congela o cronômetro enquanto a pessoa decide se encerra a sessão. */
  function holdSession(now) {
    const session = db.activeSession;
    if (!session || session.hold || session.interruption) return;
    session.hold = { startedAt: now };
    save();
  }

  /** "Continuar focando": o tempo da confirmação não conta como foco. */
  function releaseHold(now) {
    const session = db.activeSession;
    if (!session || !session.hold) return;
    session.pausedMs += now - session.hold.startedAt;
    session.hold = null;
    save();
  }

  function resumeSession(now) {
    const session = db.activeSession;
    if (!session || !session.interruption) return;
    session.pausedMs += now - session.interruption.startedAt;
    session.interruption = null;
    save();
  }

  /**
   * Pula a sessão para os últimos `seconds` segundos. Sem botão no app: usado só pelos
   * testes automatizados, para não esperar o tempo real.
   * O tempo pulado conta como foco, então a sessão conclui com o XP e o bônus completos.
   */
  function skipSessionTo(seconds, now) {
    const session = db.activeSession;
    if (!session || session.interruption || session.hold) return false;
    const targetElapsed = session.durationMin * 60000 - seconds * 1000;
    if (GoDo.timer.snapshot(session, now).elapsedMs >= targetElapsed) return false;
    session.startedAt = now - session.pausedMs - targetElapsed;
    save();
    return true;
  }

  /**
   * Encerra a sessão ativa e credita o XP UMA única vez.
   * outcome: 'completed' | 'ended' | 'abandoned'
   */
  function finishSession(outcome, now) {
    const session = db.activeSession;
    if (!session) return db.lastResult;

    if (db.creditedSessionIds.indexOf(session.id) !== -1) {
      db.activeSession = null;
      save();
      return db.lastResult;
    }

    const snap = GoDo.timer.snapshot(session, now);
    const elapsedMs = outcome === 'completed' ? snap.totalMs : snap.elapsedMs;
    const xp = GoDo.xp.sessionResult(elapsedMs, outcome);
    const userStats = stats();
    const xpBefore = userStats.xp;
    const minutes = Math.floor(elapsedMs / 60000);

    userStats.xp += xp.credited;
    if (outcome !== 'abandoned') {
      userStats.sessions += 1;
      userStats.focusMinutes += minutes;
      // Minutos de foco entram no histórico do dia (calendário, gráfico e ofensiva)
      if (minutes > 0) {
        const today = dayKey(new Date(now));
        userStats.log[today] = (userStats.log[today] || 0) + minutes;
        // A sessão de hoje resolve o lembrete de ofensiva
        notificationsList().forEach((n) => {
          if (n.type === 'streak' && n.data.day === today) n.read = true;
        });
      }
    }

    // Amigos ultrapassados no ranking e subida de nível viram notificações
    const passed = GoDo.data.friends.filter((f) => f.xp > xpBefore && f.xp <= userStats.xp).map((f) => f.name);
    passed.forEach((name) => addNotification({ type: 'you-passed', data: { friendName: name } }, now));
    const levelBefore = GoDo.xp.levelInfo(xpBefore).level;
    const levelAfter = GoDo.xp.levelInfo(userStats.xp).level;
    if (levelAfter > levelBefore) addNotification({ type: 'level-up', data: { level: levelAfter } }, now);

    db.creditedSessionIds.push(session.id);
    if (db.creditedSessionIds.length > MAX_CREDITED_IDS) db.creditedSessionIds.shift();

    db.lastResult = {
      sessionId: session.id,
      userId: session.userId,
      outcome: outcome,
      activity: session.activity,
      activityLabel: session.activityLabel || activityLabel(session.activity),
      durationMin: session.durationMin,
      elapsedMs: elapsedMs,
      base: xp.base,
      bonus: xp.bonus,
      penalty: xp.penalty,
      credited: xp.credited,
      xpBefore: xpBefore,
      xpAfter: userStats.xp,
      passed: passed,
      leveledUp: levelAfter > levelBefore,
      sharedPostId: null,
      finishedAt: now
    };
    db.activeSession = null;
    save();
    return db.lastResult;
  }

  function lastResult() {
    return db.lastResult;
  }

  /**
   * Busca de pessoas por nome ou ID (feed). Devolve amigos que combinam e diz se o texto
   * é o ID da própria pessoa. O ID combina com ou sem "GD-", em maiúsculas ou minúsculas.
   */
  function findPeople(query) {
    const text = String(query || '').trim();
    const code = normalizeCode(text);
    const name = normalizeText(text);
    const user = currentUser();
    const own = user && user.code ? normalizeCode(user.code) : '';
    const isCodeQuery = /^GD[A-Z0-9]{6}$/.test(code) || (code.length === 6 && /\d/.test(code));
    const matchesCode = (value) => {
      const norm = normalizeCode(value);
      return norm === code || norm === 'GD' + code || (code.length >= 4 && norm.indexOf(code) !== -1);
    };
    const friends = ranking().filter((row) => !row.isMe).filter((row) => {
      const f = GoDo.data.friends.find((x) => x.id === row.id);
      return (name && normalizeText(f.name).indexOf(name) !== -1) || (code.length >= 4 && matchesCode(f.code));
    });
    return {
      friends: friends,
      isOwnCode: !!own && code.length >= 4 && (own === code || own === 'GD' + code),
      isCodeQuery: isCodeQuery
    };
  }

  /* Amigos e ranking ---------------------------------------------------------- */

  // Amigos ganham o histórico diário (relativo a hoje) na primeira consulta
  const friendCache = {};

  function friend(id) {
    const base = GoDo.data.friends.find((f) => f.id === id);
    if (!base) return null;
    if (!friendCache[id]) {
      friendCache[id] = Object.assign({}, base, { log: GoDo.history.buildLog(base.history, Date.now()) });
    }
    return friendCache[id];
  }

  function ranking() {
    const user = currentUser();
    const userStats = stats();
    const rows = GoDo.data.friends.map((f) => ({ id: f.id, name: f.name, xp: f.xp, tone: f.tone, photo: null, isMe: false }));
    if (user && userStats) {
      rows.push({ id: user.id, name: user.nickname, xp: userStats.xp, tone: 'primary', photo: user.photo, isMe: true });
    }
    rows.sort((a, b) => b.xp - a.xp || (a.isMe ? -1 : b.isMe ? 1 : 0));
    return rows.map((row, i) => Object.assign(row, { position: i + 1 }));
  }

  /* Busca por ID ou nome --------------------------------------------------------- */

  /**
   * Procura amigos pelo ID do GoDo (com ou sem "GD-", maiúsculas ou minúsculas) ou pelo nome.
   * self = true quando a pessoa digitou o próprio ID.
   */
  function searchPeople(query) {
    const raw = String(query || '').trim();
    if (!raw) return { people: [], self: false, byCode: false };
    const rows = ranking().filter((row) => !row.isMe);
    const typed = normalizeCode(raw);
    const looksLikeCode = /\d/.test(raw) || /^#?gd[-\s]?[a-z0-9]{2,}/i.test(raw);
    if (looksLikeCode) {
      const matchCode = (code) => {
        const full = normalizeCode(code);
        const short = full.replace(/^GD/, '');
        return full === typed || short === typed ||
          (typed.length >= 4 && (full.indexOf(typed) === 0 || short.indexOf(typed) === 0));
      };
      const user = currentUser();
      return {
        people: rows.filter((row) => matchCode(GoDo.data.friends.find((f) => f.id === row.id).code)),
        self: !!(user && user.code && matchCode(user.code) && normalizeCode(user.code).replace(/^GD/, '').length === typed.replace(/^GD/, '').length),
        byCode: true
      };
    }
    const name = normalizeText(raw);
    return { people: rows.filter((row) => normalizeText(row.name).indexOf(name) !== -1), self: false, byCode: false };
  }

  /* Feed: publicações e curtidas -------------------------------------------- */

  // Semeia as publicações iniciais; dados de versões anteriores recebem só as que faltam
  function ensurePosts(now) {
    if (!Array.isArray(db.posts)) db.posts = [];
    const missing = GoDo.data.seedPosts.filter((seed) => !db.posts.some((p) => p.id === seed.id));
    if (!missing.length) return;
    db.posts = db.posts.concat(missing.map((p) => ({
      id: p.id,
      authorId: p.authorId,
      activityId: p.activityId,
      activityLabel: p.activityLabel,
      minutes: p.minutes,
      xp: p.xp,
      text: p.text,
      createdAt: now - p.minutesAgo * 60000,
      baseLikes: p.baseLikes,
      likedBy: [],
      friendLikes: (p.friendLikes || []).slice()
    })));
    save();
  }

  // Acrescenta autor, contagem e estado da curtida do ponto de vista de quem está logado
  function decoratePost(post, user) {
    const isMe = post.authorId === user.id;
    const author = isMe ? null : friend(post.authorId) || { name: 'Amigo', tone: 'brown' };
    return Object.assign({}, post, {
      isMe: isMe,
      authorName: isMe ? user.nickname : author.name,
      tone: isMe ? 'primary' : author.tone,
      photo: isMe ? user.photo : null,
      likes: post.baseLikes + post.likedBy.length + post.friendLikes.length,
      likedByMe: post.likedBy.indexOf(user.id) !== -1
    });
  }

  /** Publicações dos amigos e de quem está logado, da mais recente para a mais antiga. */
  function feedPosts() {
    const user = currentUser();
    if (!user) return [];
    ensurePosts(Date.now());
    return db.posts
      .filter((p) => p.authorId === user.id || friend(p.authorId))
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((p) => decoratePost(p, user));
  }

  /** Exclui uma publicação de quem está logado (sai do feed e do perfil; o XP continua). */
  function deletePost(postId) {
    const user = currentUser();
    const post = (db.posts || []).find((p) => p.id === postId);
    if (!user || !post || post.authorId !== user.id) return false;
    db.posts = db.posts.filter((p) => p.id !== postId);
    save();
    emit('posts', { postId: postId, deleted: true });
    return true;
  }

  /** Publicações de uma pessoa (perfil pessoal ou de amigo). */
  function postsBy(authorId) {
    return feedPosts().filter((p) => p.authorId === authorId);
  }

  function getPost(id) {
    const user = currentUser();
    const post = (db.posts || []).find((p) => p.id === id);
    return post && user ? decoratePost(post, user) : null;
  }

  function toggleLike(postId) {
    const user = currentUser();
    const post = (db.posts || []).find((p) => p.id === postId);
    if (!user || !post) return null;
    const i = post.likedBy.indexOf(user.id);
    if (i === -1) post.likedBy.push(user.id);
    else post.likedBy.splice(i, 1);
    save();
    emit('posts', { postId: postId });
    return decoratePost(post, user);
  }

  function canShareLastResult() {
    const r = db.lastResult;
    // Sessões abandonadas ou sem XP (encerradas no primeiro minuto) não viram publicação
    return !!r && r.outcome !== 'abandoned' && r.credited > 0 && !r.sharedPostId && r.userId === db.currentUserId;
  }

  /** Publica no feed o resultado da última sessão, com o texto escrito pela pessoa. */
  function shareLastResult(text) {
    if (!canShareLastResult()) return null;
    const r = db.lastResult;
    const user = currentUser();
    ensurePosts(Date.now());
    const post = {
      id: 'p_' + Date.now().toString(36) + randomHex(3),
      authorId: user.id,
      activityId: r.activity,
      activityLabel: r.activityLabel,
      minutes: r.outcome === 'completed' ? r.durationMin : Math.floor(r.elapsedMs / 60000),
      xp: r.credited,
      text: String(text || '').trim().slice(0, GoDo.data.maxPostLength),
      createdAt: Date.now(),
      baseLikes: 0,
      likedBy: [],
      friendLikes: []
    };
    db.posts.push(post);
    r.sharedPostId = post.id;
    save();
    emit('posts', { postId: post.id, created: true });
    scheduleSimulatedLikes(post.id, user.id);
    return post;
  }

  // Amigos curtem a publicação alguns segundos depois (dados simulados do protótipo)
  function scheduleSimulatedLikes(postId, userId) {
    GoDo.data.simulatedLikes.forEach((item) => {
      window.setTimeout(() => {
        const post = (db.posts || []).find((p) => p.id === postId);
        const liker = friend(item.friendId);
        if (!post || !liker || post.friendLikes.indexOf(liker.name) !== -1) return;
        post.friendLikes.push(liker.name);
        addNotification({ type: 'like', data: { friendName: liker.name, activityLabel: post.activityLabel } }, Date.now(), userId);
        save();
        emit('posts', { postId: postId });
      }, item.delayMs);
    });
  }

  /* Notificações -------------------------------------------------------------- */

  function notificationsList(userId) {
    const id = userId || db.currentUserId;
    if (!id) return [];
    if (!db.notifications[id]) db.notifications[id] = [];
    return db.notifications[id];
  }

  function seedNotificationsFor(userId, now) {
    if (db.notifications[userId]) return;
    const seeds = [{ type: 'welcome', data: {}, minutesAgo: 0, read: false }];
    db.notifications[userId] = seeds.map((n) => ({
      id: 'n_' + randomHex(5),
      type: n.type,
      data: clone(n.data),
      createdAt: now - n.minutesAgo * 60000,
      read: !!n.read
    }));
  }

  function addNotification(input, now, userId) {
    if (!notificationEnabled(input.type)) return null;
    const list = notificationsList(userId);
    const item = { id: 'n_' + randomHex(5), type: input.type, data: input.data, createdAt: now, read: false };
    list.unshift(item);
    if (list.length > MAX_NOTIFICATIONS) list.length = MAX_NOTIFICATIONS;
    save();
    emit('notifications');
    if ((userId || db.currentUserId) === db.currentUserId) emit('notification:new', item);
    return item;
  }

  /** Lembrete diário de ofensiva: criado uma vez por dia enquanto não houver sessão hoje. */
  function ensureDailyReminder(now) {
    const user = currentUser();
    const userStats = stats();
    if (!user || !userStats) return;
    const today = dayKey(new Date(now));
    if ((userStats.log[today] || 0) > 0) return;
    if (!notificationEnabled('streak')) return;
    const list = notificationsList();
    if (list.some((n) => n.type === 'streak' && n.data.day === today)) return;
    list.unshift({ id: 'n_' + randomHex(5), type: 'streak', data: { day: today, days: streak().count },
      createdAt: now, read: false });
    save();
    emit('notifications');
  }

  // Avisos de categorias desligadas em Configurações somem da lista e do contador
  function notifications() {
    return notificationsList().filter((n) => notificationEnabled(n.type)).sort((a, b) => b.createdAt - a.createdAt);
  }

  function unreadCount() {
    return notifications().filter((n) => !n.read).length;
  }

  function markNotificationRead(id) {
    const item = notificationsList().find((n) => n.id === id);
    if (!item || item.read) return;
    item.read = true;
    save();
    emit('notifications');
  }

  function markAllNotificationsRead() {
    notificationsList().forEach((n) => { n.read = true; });
    save();
    emit('notifications');
  }

  // Dados de versões anteriores do protótipo ganham feed, notificações e ID sem perder o resto
  ensureCodes();
  ensurePosts(Date.now());
  if (currentUser()) {
    seedNotificationsFor(db.currentUserId, Date.now());
    ensureDailyReminder(Date.now());
  }

  return {
    storageAvailable: () => storageOk,
    on: on,
    getSettings: getSettings,
    updateSettings: updateSettings,
    updateProfile: updateProfile,
    deleteAccount: deleteAccount,
    findPeople: findPeople,
    normalizeCode: normalizeCode,
    holdSession: holdSession,
    releaseHold: releaseHold,
    isLoggedIn: () => !!currentUser(),
    currentUser: currentUser,
    stats: stats,
    streak: streak,
    login: login,
    register: register,
    logout: logout,
    activities: activities,
    toggleFavoriteActivity: toggleFavoriteActivity,
    activityLabel: activityLabel,
    addCustomActivity: addCustomActivity,
    removeCustomActivity: removeCustomActivity,
    getSessionPrefs: getSessionPrefs,
    setSessionPrefs: setSessionPrefs,
    activeSession: activeSession,
    startSession: startSession,
    interruptSession: interruptSession,
    resumeSession: resumeSession,
    skipSessionTo: skipSessionTo,
    finishSession: finishSession,
    lastResult: lastResult,
    friend: friend,
    ranking: ranking,
    searchPeople: searchPeople,
    feedPosts: feedPosts,
    postsBy: postsBy,
    deletePost: deletePost,
    getPost: getPost,
    toggleLike: toggleLike,
    canShareLastResult: canShareLastResult,
    shareLastResult: shareLastResult,
    notifications: notifications,
    unreadCount: unreadCount,
    markNotificationRead: markNotificationRead,
    markAllNotificationsRead: markAllNotificationsRead,
    ensureDailyReminder: ensureDailyReminder
  };
})();
