/*
 * Componentes de interface e utilitários de formatação.
 * As funções que devolvem HTML escapam todo texto vindo de dados.
 */
window.GoDo = window.GoDo || {};

GoDo.ui = (function () {
  const numberFormat = new Intl.NumberFormat('pt-BR');
  const icon = (name, cls) => GoDo.icons.icon(name, cls);

  /* Formatação --------------------------------------------------------------- */

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  }

  function formatNumber(n) {
    return numberFormat.format(n);
  }

  function formatXp(n) {
    return formatNumber(n) + ' XP';
  }

  /** mm:ss arredondando para cima (00:01 até o último segundo). */
  function formatClock(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(total / 60);
    const seconds = total % 60;
    return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
  }

  function formatMinutes(ms) {
    const minutes = Math.floor(ms / 60000);
    return minutes < 1 ? 'menos de 1 min' : minutes + ' min';
  }

  function formatHours(totalMinutes) {
    if (totalMinutes < 60) return totalMinutes + ' min';
    return Math.floor(totalMinutes / 60) + ' h';
  }

  /** 45 → "45 min"; 90 → "1h 30min"; 120 → "2h". */
  function formatDuration(minutes) {
    if (minutes < 1) return 'menos de 1 min';
    if (minutes < 60) return minutes + ' min';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? h + 'h ' + m + 'min' : h + 'h';
  }

  function timeAgo(timestamp, now) {
    const minutes = Math.floor(((now || Date.now()) - timestamp) / 60000);
    if (minutes < 1) return 'agora';
    if (minutes < 60) return 'há ' + minutes + ' min';
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return 'há ' + hours + ' h';
    if (hours < 48) return 'ontem';
    return 'há ' + Math.floor(hours / 24) + ' dias';
  }

  function plural(n, singular, pluralForm) {
    return n === 1 ? singular : pluralForm;
  }

  function initial(name) {
    return (String(name || '?').trim().charAt(0) || '?').toUpperCase();
  }

  function clamp01(value) {
    return Math.min(1, Math.max(0, value));
  }

  // Preferência do sistema ou a chave "Reduzir animações" em Configurações
  function prefersReducedMotion() {
    if (document.documentElement.classList.contains('reduce-motion')) return true;
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* Componentes (HTML) ----------------------------------------------------- */

  function avatar(options) {
    const classes = ['avatar', 'avatar--tone-' + (options.tone || 'orange')];
    if (options.size) classes.push('avatar--' + options.size);
    const content = options.photo ? '<img src="' + esc(options.photo) + '" alt="">' : esc(initial(options.name));
    return '<span class="' + classes.join(' ') + '" aria-hidden="true">' + content + '</span>';
  }

  function progress(fraction, options) {
    const pct = Math.round(clamp01(fraction) * 100);
    return '<div class="progress' + (options.onDark ? ' progress--on-dark' : '') + '" role="progressbar" ' +
      'aria-label="' + esc(options.label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
      '<div class="progress__bar" style="--progress:' + pct + '%"></div></div>';
  }

  /** Anel de progresso: preenche no sentido horário a partir das 12 h. */
  function ring(options) {
    const size = options.size;
    const stroke = options.stroke;
    const center = size / 2;
    const radius = (size - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference * (1 - clamp01(options.fraction));
    return '<svg class="dial__svg ring' + (options.variant ? ' ' + options.variant : '') + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" focusable="false">' +
      '<circle class="ring__track" cx="' + center + '" cy="' + center + '" r="' + radius + '" stroke-width="' + stroke + '"/>' +
      '<circle class="ring__value" cx="' + center + '" cy="' + center + '" r="' + radius + '" stroke-width="' + stroke + '" ' +
      'stroke-dasharray="' + circumference.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" ' +
      'transform="rotate(-90 ' + center + ' ' + center + ')" data-circumference="' + circumference + '"/></svg>';
  }

  function setRing(svg, fraction) {
    const value = svg.querySelector('.ring__value');
    const circumference = Number(value.getAttribute('data-circumference'));
    value.style.strokeDashoffset = (circumference * (1 - clamp01(fraction))).toFixed(2);
  }

  /* Calendário de ofensiva (navegável por mês) ------------------------------- */

  function calendarTable(year, month, log, streakDays, todayKey) {
    const data = GoDo.data;
    const H = GoDo.history;
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);

    let rows = '';
    for (let r = 0; r < cells.length; r += 7) {
      rows += '<tr>' + cells.slice(r, r + 7).map((day) => {
        if (!day) return '<td></td>';
        const key = H.dayKey(new Date(year, month, day));
        let mod = '';
        let srText = '';
        if (streakDays.has(key)) {
          mod = ' calendar__day--streak';
          srText = ', dia da ofensiva atual';
        } else if (log[key] > 0) {
          mod = ' calendar__day--marked';
          srText = ', dia com foco (' + log[key] + ' min)';
        }
        if (key === todayKey) {
          mod += ' calendar__day--today';
          srText += ', hoje';
        }
        const content = day + (srText ? '<span class="visually-hidden">' + srText + '</span>' : '');
        // Dias com foco (e hoje) são tocáveis e mostram os minutos logo abaixo do calendário
        if (log[key] > 0 || key === todayKey) {
          return '<td><button type="button" class="calendar__day calendar__day--button' + mod + '" data-day="' + key + '">' +
            content + '</button></td>';
        }
        return '<td><span class="calendar__day' + mod + '">' + content + '</span></td>';
      }).join('') + '</tr>';
    }

    const head = data.weekdayInitials.map((letter, i) =>
      '<th scope="col"><span aria-hidden="true">' + letter + '</span><span class="visually-hidden">' + data.weekdayNames[i] + '</span></th>'
    ).join('');

    return '<table class="calendar"><caption class="visually-hidden">' + data.monthNames[month] + ' de ' + year + '</caption>' +
      '<thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  function periodNav(prevLabel, nextLabel) {
    return '<div class="period-nav">' +
      '<button type="button" class="icon-button icon-button--soft period-nav__btn" data-nav="-1" aria-label="' + prevLabel + '">' +
        icon('chevronLeft', 'icon--sm') + '</button>' +
      '<span class="period-nav__label" data-period aria-live="polite"></span>' +
      '<button type="button" class="icon-button icon-button--soft period-nav__btn" data-nav="1" aria-label="' + nextLabel + '">' +
        icon('chevronRight', 'icon--sm') + '</button>' +
    '</div>';
  }

  function calendarCard() {
    return '<section class="card" aria-labelledby="calendar-title" data-calendar>' +
      '<div class="card__header"><h2 class="card__title" id="calendar-title">' + icon('flameFilled', 'icon--sm') +
        'Calendário de ofensiva</h2></div>' +
      periodNav('Mês anterior', 'Próximo mês') +
      '<div data-grid></div>' +
      '<p class="calendar__info" data-day-info aria-live="polite">Toque em um dia marcado para ver o tempo de foco.</p>' +
      // Legenda: explica as cores dos dias
      '<ul class="legend" role="list">' +
        '<li><span class="legend__swatch legend__swatch--streak" aria-hidden="true"></span>Ofensiva atual</li>' +
        '<li><span class="legend__swatch legend__swatch--marked" aria-hidden="true"></span>Dia com foco</li>' +
        '<li><span class="legend__swatch legend__swatch--today" aria-hidden="true"></span>Hoje</li>' +
      '</ul>' +
    '</section>';
  }

  /** Liga a navegação entre meses do calendário (do primeiro mês com registro até o mês atual). */
  function mountCalendar(root, log) {
    const card = root.querySelector('[data-calendar]');
    if (!card) return;
    const H = GoDo.history;
    const now = Date.now();
    const today = new Date(now);
    const current = new Date(today.getFullYear(), today.getMonth(), 1);
    const first = H.firstMonth(log, now);
    const streakDays = H.streak(log, now).days;
    const todayKey = H.dayKey(today);
    const grid = card.querySelector('[data-grid]');
    const label = card.querySelector('[data-period]');
    const prev = card.querySelector('[data-nav="-1"]');
    const next = card.querySelector('[data-nav="1"]');
    let shown = current;

    function draw() {
      grid.innerHTML = calendarTable(shown.getFullYear(), shown.getMonth(), log, streakDays, todayKey);
      label.textContent = GoDo.data.monthNames[shown.getMonth()] + ' ' + shown.getFullYear();
      prev.disabled = shown <= first;
      next.disabled = shown >= current;
    }

    const info = card.querySelector('[data-day-info]');

    card.addEventListener('click', (event) => {
      const dayButton = event.target.closest('[data-day]');
      if (dayButton) {
        grid.querySelectorAll('.is-selected').forEach((el) => el.classList.remove('is-selected'));
        dayButton.classList.add('is-selected');
        info.innerHTML = dayDescription(dayButton.dataset.day, log, streakDays, todayKey);
        return;
      }
      const button = event.target.closest('[data-nav]');
      if (!button || button.disabled) return;
      shown = new Date(shown.getFullYear(), shown.getMonth() + Number(button.dataset.nav), 1);
      draw();
    });
    draw();
  }

  function dayDescription(key, log, streakDays, todayKey) {
    const date = new Date(key + 'T00:00:00');
    const data = GoDo.data;
    const weekday = data.weekdayNames[date.getDay()];
    const label = (key === todayKey ? 'Hoje' : weekday.charAt(0).toUpperCase() + weekday.slice(1)) + ', ' +
      date.getDate() + ' de ' + data.monthNames[date.getMonth()].toLowerCase();
    const minutes = log[key] || 0;
    const detail = minutes > 0
      ? '<strong>' + formatDuration(minutes) + '</strong> de foco' + (streakDays.has(key) ? ' · faz parte da ofensiva' : '')
      : 'ainda sem foco hoje';
    return label + ': ' + detail;
  }

  /* Dados de foco (gráfico semanal navegável) ---------------------------------- */

  function weekLabel(start) {
    const months = GoDo.data.monthShort;
    const end = GoDo.history.addDays(start, 6);
    return start.getMonth() === end.getMonth()
      ? start.getDate() + ' – ' + end.getDate() + ' ' + months[end.getMonth()]
      : start.getDate() + ' ' + months[start.getMonth()] + ' – ' + end.getDate() + ' ' + months[end.getMonth()];
  }

  function chartCard() {
    return '<section class="card" aria-labelledby="chart-title" data-week-chart>' +
      '<div class="card__header"><h2 class="card__title" id="chart-title">' + icon('clock', 'icon--sm') + 'Dados de foco</h2></div>' +
      periodNav('Semana anterior', 'Próxima semana') +
      '<div data-grid></div>' +
    '</section>';
  }

  /** Liga a navegação por semana (segunda a domingo) do gráfico de foco. */
  function mountWeekChart(root, log) {
    const card = root.querySelector('[data-week-chart]');
    if (!card) return;
    const H = GoDo.history;
    const data = GoDo.data;
    const now = Date.now();
    const today = H.startOfDay(new Date(now));
    const current = H.weekStart(today);
    const first = H.weekStart(H.firstMonth(log, now));
    const grid = card.querySelector('[data-grid]');
    const label = card.querySelector('[data-period]');
    const prev = card.querySelector('[data-nav="-1"]');
    const next = card.querySelector('[data-nav="1"]');
    let shown = current;
    let shownDays = [];

    function draw() {
      const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const date = H.addDays(shown, i);
        return { date: date, minutes: H.minutesOn(log, date), future: date > today, isToday: date.getTime() === today.getTime() };
      });
      const max = Math.max(60, Math.max.apply(null, days.map((d) => d.minutes)));
      const total = days.reduce((sum, d) => sum + d.minutes, 0);
      // Na semana atual, a média considera só os dias que já passaram
      const counted = days.filter((d) => !d.future).length || 1;
      const cols = days.map((d, i) => {
        let bar = '';
        if (!d.future) {
          bar = d.minutes === 0
            ? '<div class="bar-chart__bar bar-chart__bar--zero"></div>'
            : '<div class="bar-chart__bar' + (d.isToday ? ' bar-chart__bar--today' : '') + '" style="--bar-h:' +
              Math.max(6, Math.round((d.minutes / max) * 100)) + '%"></div>';
        }
        const cls = 'bar-chart__col' + (d.isToday ? ' bar-chart__col--today' : '') + (d.future ? ' bar-chart__col--future' : '');
        const inner = '<span class="bar-chart__plot">' + bar.replace(/<div/g, '<span').replace(/<\/div>/g, '</span>') + '</span>' +
          '<span class="bar-chart__label" aria-hidden="true">' + data.chartInitials[i] + '</span>' +
          '<span class="visually-hidden">' + data.chartNames[i] + (d.isToday ? ' (hoje)' : '') + ': ' +
            (d.future ? 'ainda não chegou' : d.minutes + ' min') + '</span>';
        // Cada dia que já passou é tocável e mostra os minutos na legenda
        return '<li>' + (d.future
          ? '<span class="' + cls + '">' + inner + '</span>'
          : '<button type="button" class="' + cls + '" data-bar="' + i + '">' + inner + '</button>') + '</li>';
      }).join('');
      shownDays = days;
      grid.innerHTML = '<ul class="bar-chart" role="list" aria-label="Minutos de foco por dia, de segunda a domingo">' + cols + '</ul>' +
        '<p class="bar-chart__caption" data-bar-caption aria-live="polite">Média de <strong>' + Math.round(total / counted) + ' min</strong> de foco por dia' +
        (total ? ' · ' + formatDuration(total) + ' na semana' : '') + '</p>';
      label.textContent = shown.getTime() === current.getTime() ? 'Esta semana · ' + weekLabel(shown) : weekLabel(shown);
      prev.disabled = shown <= first;
      next.disabled = shown >= current;
    }

    card.addEventListener('click', (event) => {
      const bar = event.target.closest('[data-bar]');
      if (bar) {
        const d = shownDays[Number(bar.dataset.bar)];
        grid.querySelectorAll('.is-selected').forEach((el) => el.classList.remove('is-selected'));
        bar.classList.add('is-selected');
        const name = data.chartNames[Number(bar.dataset.bar)];
        grid.querySelector('[data-bar-caption]').innerHTML = (d.isToday ? 'Hoje' : name.charAt(0).toUpperCase() + name.slice(1)) +
          ', ' + d.date.getDate() + ' ' + data.monthShort[d.date.getMonth()] + ': ' +
          (d.minutes ? '<strong>' + formatDuration(d.minutes) + '</strong> de foco' : 'sem foco');
        return;
      }
      const button = event.target.closest('[data-nav]');
      if (!button || button.disabled) return;
      shown = H.addDays(shown, 7 * Number(button.dataset.nav));
      draw();
    });
    draw();
  }

  /* Seletor de tempo com roda giratória (Nova sessão) ------------------------------ */

  // Cada volta de 60 min tem um tom: laranja, marrom, amarelo do mascote e laranja escuro
  const LAP_COLORS = ['var(--color-primary)', 'var(--color-brown)', 'var(--color-yellow)', 'var(--color-primary-deep)'];

  function durationDial(size, stroke) {
    const c = size / 2;
    const r = (size - stroke) / 2;
    const circumference = 2 * Math.PI * r;
    return '<svg class="dial__svg" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" focusable="false">' +
      '<circle class="ring__track" data-track cx="' + c + '" cy="' + c + '" r="' + r + '" stroke-width="' + stroke + '"/>' +
      '<circle class="ring__value" data-value cx="' + c + '" cy="' + c + '" r="' + r + '" stroke-width="' + stroke + '" ' +
        'stroke-dasharray="' + circumference.toFixed(2) + '" transform="rotate(-90 ' + c + ' ' + c + ')" ' +
        'data-circumference="' + circumference + '"/>' +
      '<circle class="dial__knob" data-knob r="' + (stroke / 2 + 4) + '" cx="' + c + '" cy="' + (c - r) + '" ' +
        'data-center="' + c + '" data-radius="' + r + '"/>' +
    '</svg>';
  }

  /** Desenha o valor na roda: volta atual, cor da volta e posição do botão de arrastar. */
  function setDurationDial(svg, minutes) {
    const lapMinutes = GoDo.data.duration.lapMinutes;
    const lap = Math.max(0, Math.ceil(minutes / lapMinutes) - 1);
    const within = minutes - lap * lapMinutes;
    const fraction = within / lapMinutes;
    const track = svg.querySelector('[data-track]');
    const value = svg.querySelector('[data-value]');
    const knob = svg.querySelector('[data-knob]');
    const circumference = Number(value.getAttribute('data-circumference'));
    track.style.stroke = lap === 0 ? '' : LAP_COLORS[(lap - 1) % LAP_COLORS.length];
    value.style.stroke = LAP_COLORS[lap % LAP_COLORS.length];
    value.style.strokeDashoffset = (circumference * (1 - fraction)).toFixed(2);
    const c = Number(knob.getAttribute('data-center'));
    const r = Number(knob.getAttribute('data-radius'));
    const angle = fraction * 2 * Math.PI;
    knob.setAttribute('cx', (c + r * Math.sin(angle)).toFixed(2));
    knob.setAttribute('cy', (c - r * Math.cos(angle)).toFixed(2));
    knob.style.stroke = LAP_COLORS[lap % LAP_COLORS.length];
  }

  /* Publicações de uma pessoa (perfis) ------------------------------------------- */

  function postsSection(options) {
    const posts = options.posts;
    return '<section class="profile-posts" aria-labelledby="' + options.id + '" data-posts-section>' +
      '<div class="section-header"><h2 class="card__title" id="' + options.id + '" tabindex="-1">' + icon('share', 'icon--sm') +
        esc(options.title) + '</h2>' +
        (posts.length ? '<span class="card__meta">' + posts.length + ' ' + plural(posts.length, 'sessão', 'sessões') + '</span>' : '') +
      '</div>' +
      (posts.length
        ? '<ul class="feed-list" role="list">' + posts.map((p) => postCard(p, { deletable: options.deletable })).join('') + '</ul>'
        : '<div class="card empty-state empty-state--card"><p>' + esc(options.emptyText) + '</p>' + (options.emptyAction || '') + '</div>') +
    '</section>';
  }

  /** Ranking: cada amigo leva ao perfil dele; o pódio ganha medalhas coloridas. */
  function rankingList(rows) {
    return '<ol class="ranking" role="list">' + rows.map((row) => {
      const medal = row.position <= 3 ? ' ranking__pos--' + row.position : '';
      const inner =
        '<span class="ranking__pos' + medal + '">' + row.position + '<span class="visually-hidden">º lugar:</span></span>' +
        avatar({ name: row.name, photo: row.photo, size: 'sm', tone: row.tone }) +
        '<span class="ranking__name">' + esc(row.isMe ? row.name + ' (você)' : row.name) + '</span>' +
        '<span class="ranking__xp">' + formatXp(row.xp) + '</span>';
      // A seta indica que o nome abre o perfil do amigo (recomendação 2 do relatório)
      return '<li>' + (row.isMe
        ? '<div class="ranking__row ranking__row--me" aria-current="true">' + inner + '<span></span></div>'
        : '<a class="ranking__row" href="#/amigo/' + encodeURIComponent(row.id) + '">' + inner +
          icon('chevronRight', 'icon--xs ranking__chevron') + '<span class="visually-hidden">, ver perfil</span></a>') + '</li>';
    }).join('') + '</ol>';
  }

  function bellLink() {
    const count = GoDo.state.unreadCount();
    return '<a class="icon-button" href="#/notificacoes" data-notif-link aria-label="' + bellLabel(count) + '">' +
      icon('bell', 'icon--sm') +
      '<span class="notif-badge" data-notif-badge aria-hidden="true"' + (count ? '' : ' hidden') + '>' + badgeText(count) + '</span></a>';
  }

  function bellLabel(count) {
    return count ? 'Notificações, ' + count + ' não ' + plural(count, 'lida', 'lidas') : 'Notificações';
  }

  function badgeText(count) {
    return count > 9 ? '9+' : String(count);
  }

  /** Atualiza o contador do sino em qualquer tela aberta. */
  function updateBadges(shouldRing) {
    const count = GoDo.state.unreadCount();
    document.querySelectorAll('[data-notif-link]').forEach((link) => {
      link.setAttribute('aria-label', bellLabel(count));
      const badge = link.querySelector('[data-notif-badge]');
      if (badge) {
        badge.textContent = badgeText(count);
        badge.hidden = count === 0;
      }
      if (shouldRing && !prefersReducedMotion()) {
        const bell = link.querySelector('.icon');
        bell.classList.remove('is-ringing');
        void bell.getBoundingClientRect(); // reinicia a animação
        bell.classList.add('is-ringing');
      }
    });
  }

  /** Cabeçalho com avatar, nome, ofensiva e notificações (feed e meu perfil). */
  function topbar(options) {
    const user = options.user;
    const userInner = avatar({ name: user.nickname, photo: user.photo, size: 'lg', tone: 'primary' }) +
      // Nome em cima e nível embaixo (pedido da usuária)
      '<span class="topbar__text"><span class="topbar__name">' + esc(user.nickname) + '</span>' +
      '<span class="topbar__eyebrow">' + esc(options.eyebrow) + '</span></span>';
    const userBlock = options.linkToProfile
      ? '<a class="topbar__user" href="#/perfil">' + userInner + '<span class="visually-hidden">, ver meu perfil</span></a>'
      : '<div class="topbar__user">' + userInner + '</div>';
    return '<header class="topbar">' + userBlock +
      '<div class="topbar__actions">' +
        // A chama abre o resumo da ofensiva (antes não respondia ao toque)
        '<button type="button" class="streak-chip" data-open-streak aria-haspopup="dialog">' + icon('flameFilled', 'icon--sm') +
          '<span aria-hidden="true">' + options.streak + '</span>' +
          '<span class="visually-hidden">Ofensiva de ' + options.streak + ' ' + plural(options.streak, 'dia', 'dias') + '. Ver detalhes</span></button>' +
        bellLink() +
        (options.settings
          ? '<a class="icon-button" href="#/configuracoes" aria-label="Configurações">' + icon('settings', 'icon--sm') + '</a>'
          : '') +
      '</div></header>';
  }

  /* Publicações do feed ------------------------------------------------------- */

  function profileLink(post) {
    return post.isMe ? '#/perfil' : '#/amigo/' + encodeURIComponent(post.authorId);
  }

  function likersText(post) {
    const names = (post.likedByMe ? ['você'] : []).concat(post.friendLikes);
    if (!names.length) return post.likes ? '' : (post.isMe ? 'Ainda sem curtidas' : 'Seja a primeira pessoa a curtir');
    const others = post.likes - names.length;
    const shown = names.slice(0, 2);
    let text = shown.length === 2 && others <= 0 ? shown[0] + ' e ' + shown[1] : shown.join(', ');
    if (others > 0) text += ' e mais ' + others;
    return 'Curtido por ' + text;
  }

  function likeLabel(post) {
    return 'Curtir a sessão de ' + (post.isMe ? 'você' : post.authorName) + ', ' + post.likes + ' ' + plural(post.likes, 'curtida', 'curtidas');
  }

  function postCard(post, options) {
    const isNew = options && options.isNew;
    const deletable = options && options.deletable && post.isMe;
    const author = post.isMe ? post.authorName + ' (você)' : post.authorName;
    const authorId = 'post-' + esc(post.id) + '-author';
    return '<li data-name="' + esc(normalizeName(post.authorName)) + '" data-author="' + esc(post.authorId) + '" data-post-id="' + esc(post.id) + '">' +
      '<article class="card post' + (isNew ? ' post--new' : '') + '" aria-labelledby="' + authorId + '">' +
        '<header class="post__head">' +
          '<a class="post__avatar-link" href="' + profileLink(post) + '" tabindex="-1" aria-hidden="true">' +
            avatar({ name: post.authorName, photo: post.photo, tone: post.tone }) + '</a>' +
          '<div class="post__who">' +
            '<a class="post__author" id="' + authorId + '" href="' + profileLink(post) + '">' + esc(author) + '</a>' +
            '<p class="post__time"><time datetime="' + new Date(post.createdAt).toISOString() + '">' + timeAgo(post.createdAt) + '</time></p>' +
          '</div>' +
          '<span class="post__tag">' + esc(post.activityLabel) + '</span>' +
        '</header>' +
        (post.text ? '<p class="post__text">' + esc(post.text) + '</p>' : '') +
        '<div class="post__stats">' +
          '<span class="post__duration">' + icon('clock', 'icon--sm') + formatDuration(post.minutes) + ' de foco</span>' +
          '<span class="post__xp">+' + formatNumber(post.xp) + ' XP</span>' +
        '</div>' +
        '<footer class="post__footer">' +
          '<button type="button" class="like-button" data-like="' + esc(post.id) + '" aria-pressed="' + post.likedByMe + '" ' +
            'aria-label="' + esc(likeLabel(post)) + '">' +
            icon(post.likedByMe ? 'heartFilled' : 'heart', 'icon--sm') + '<span data-like-count>' + post.likes + '</span></button>' +
          '<span class="post__likers" data-likers>' + esc(likersText(post)) + '</span>' +
          (deletable
            ? '<button type="button" class="post__delete" data-delete-post="' + esc(post.id) + '" aria-label="Excluir esta publicação do feed">' +
              icon('trash', 'icon--sm') + '</button>'
            : '') +
        '</footer>' +
      '</article></li>';
  }

  /** Atualiza só a parte de curtidas de uma publicação já na tela. */
  function updatePostLikes(root, post, pop) {
    const item = root.querySelector('[data-post-id="' + post.id + '"]');
    if (!item) return;
    const button = item.querySelector('[data-like]');
    button.setAttribute('aria-pressed', String(post.likedByMe));
    button.setAttribute('aria-label', likeLabel(post));
    button.querySelector('.icon').outerHTML = icon(post.likedByMe ? 'heartFilled' : 'heart', 'icon--sm');
    button.querySelector('[data-like-count]').textContent = post.likes;
    item.querySelector('[data-likers]').textContent = likersText(post);
    if (pop && !prefersReducedMotion()) {
      button.classList.remove('is-popping');
      void button.offsetWidth;
      button.classList.add('is-popping');
    }
  }

  /** Um único ouvinte por tela para todos os botões de curtir. */
  function bindLikes(root) {
    root.addEventListener('click', (event) => {
      const button = event.target.closest('[data-like]');
      if (!button) return;
      const post = GoDo.state.toggleLike(button.dataset.like);
      if (post) updatePostLikes(root, post, post.likedByMe);
    });
  }

  function normalizeName(text) {
    return String(text).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  /* Notificações ---------------------------------------------------------------- */

  function notificationContent(n) {
    const d = n.data || {};
    const name = '<strong>' + esc(d.friendName || '') + '</strong>';
    switch (n.type) {
      case 'rank-passed':
        return { icon: 'trendingUp', tone: 'coral', link: '#/perfil',
          html: name + ' passou você no ranking. Uma sessão de foco pode virar o jogo!' };
      case 'you-passed':
        return { icon: 'trophy', tone: 'yellow', link: '#/perfil',
          html: 'Você passou ' + name + ' no ranking. Continue assim!' };
      case 'streak':
        return { icon: 'flameFilled', tone: 'orange', link: '#/nova-sessao',
          html: d.days > 0
            ? 'Não perca sua ofensiva de <strong>' + d.days + ' ' + plural(d.days, 'dia', 'dias') + '</strong>! Faça uma sessão hoje para manter a sequência.'
            : 'Comece sua ofensiva hoje: <strong>uma sessão de foco</strong> já conta.' };
      case 'like':
        return { icon: 'heartFilled', tone: 'coral', link: '#/feed',
          html: name + ' curtiu sua sessão de ' + esc(d.activityLabel || 'foco') + '.' };
      case 'friend-post':
        return { icon: 'share', tone: 'brown', link: '#/feed',
          html: name + ' compartilhou uma sessão de ' + esc(d.activityLabel || 'foco') + '.' };
      case 'level-up':
        return { icon: 'starFilled', tone: 'yellow', link: '#/perfil',
          html: 'Você chegou ao <strong>nível ' + d.level + '</strong>! Mais XP, mais conquistas.' };
      case 'level-near':
        return { icon: 'star', tone: 'orange', link: '#/nova-sessao',
          html: 'Faltam só <strong>' + formatNumber(d.remaining) + ' XP</strong> para o nível ' + d.level + '. Bora focar?' };
      default:
        return { icon: 'sparkle', tone: 'orange', link: '#/nova-sessao',
          html: 'Boas-vindas ao GoDo! Comece sua primeira sessão de foco e ganhe XP.' };
    }
  }

  function notificationText(n) {
    const el = document.createElement('span');
    el.innerHTML = notificationContent(n).html;
    return el.textContent;
  }

  function notificationItem(n) {
    const c = notificationContent(n);
    const tone = c.tone === 'orange' ? '' : ' notif__icon--' + c.tone;
    return '<li><a class="notif' + (n.read ? '' : ' notif--unread') + '" href="' + c.link + '" data-notif-id="' + esc(n.id) + '">' +
      '<span class="notif__icon' + tone + '" aria-hidden="true">' + icon(c.icon, 'icon--sm') + '</span>' +
      '<span class="notif__text">' + c.html +
        '<time class="notif__time" datetime="' + new Date(n.createdAt).toISOString() + '">' + timeAgo(n.createdAt) + '</time></span>' +
      (n.read ? '<span></span>' : '<span class="notif__dot" aria-hidden="true"></span><span class="visually-hidden">Não lida</span>') +
    '</a></li>';
  }

  /* Resumo em blocos (topo do perfil) ------------------------------------------ */

  /**
   * Três blocos com os números principais. Recomendação 2 do relatório: reunir ofensiva e
   * métricas no topo do perfil. Itens com `action` viram botões (abrem ou rolam até a seção).
   */
  function statTiles(items) {
    return '<ul class="stat-tiles" role="list">' + items.map((item) => {
      const inner = '<span class="stat-tile__icon stat-tile__icon--' + (item.tone || 'orange') + '" aria-hidden="true">' +
          icon(item.icon, 'icon--sm') + '</span>' +
        '<span class="stat-tile__value">' + esc(item.value) + '</span>' +
        '<span class="stat-tile__label">' + esc(item.label) + '</span>';
      return '<li>' + (item.action
        ? '<button type="button" class="stat-tile stat-tile--button" data-tile="' + item.action + '"' +
          (item.ariaLabel ? ' aria-label="' + esc(item.ariaLabel) + '"' : '') + '>' + inner + '</button>'
        : '<div class="stat-tile">' + inner + '</div>') + '</li>';
    }).join('') + '</ul>';
  }

  /** Rola até uma seção da tela e leva o foco ao título dela. */
  function scrollToSection(root, selector) {
    const target = root.querySelector(selector);
    if (!target) return;
    target.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    const heading = target.querySelector('h2');
    if (heading) {
      heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
    target.classList.remove('is-flash');
    void target.offsetWidth;
    target.classList.add('is-flash');
  }

  /** Faixa de amigos no feed: deixa claro que cada amigo abre um perfil. */
  function friendsStrip(rows) {
    const friends = rows.filter((row) => !row.isMe);
    return '<section class="friends-strip" aria-labelledby="friends-title">' +
      '<div class="section-header"><h2 class="card__title" id="friends-title">' + icon('users', 'icon--sm') + 'Seus amigos</h2>' +
        '<a class="text-link text-link--sm" href="#/perfil" data-goto-ranking>Ver ranking' + icon('chevronRight', 'icon--xs') + '</a></div>' +
      '<ul class="friends-strip__list" role="list">' + friends.map((row) =>
        '<li><a class="friend-chip" href="#/amigo/' + encodeURIComponent(row.id) + '">' +
          '<span class="friend-chip__avatar">' + avatar({ name: row.name, size: 'lg', tone: row.tone }) +
            '<span class="friend-chip__pos' + (row.position <= 3 ? ' ranking__pos--' + row.position : '') + '" aria-hidden="true">' + row.position + 'º</span></span>' +
          '<span class="friend-chip__name">' + esc(row.name) + '</span>' +
          '<span class="visually-hidden">, ' + row.position + 'º no ranking com ' + formatXp(row.xp) + '. Ver perfil</span>' +
        '</a></li>').join('') +
      '</ul></section>';
  }

  /** Copia um texto. Usa a área de transferência e, se o navegador bloquear, a cópia antiga. */
  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* segue para a alternativa */ }
    try {
      const field = document.createElement('textarea');
      field.value = text;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const ok = document.execCommand('copy');
      field.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  /* Toast --------------------------------------------------------------------- */

  function toast(message, options) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast';
    if (options && options.icon) el.innerHTML = icon(options.icon, 'icon--sm');
    const text = document.createElement('span');
    text.textContent = message;
    el.appendChild(text);
    region.appendChild(el);
    window.setTimeout(() => el.remove(), (options && options.duration) || 4000);
  }

  /* Modal ---------------------------------------------------------------------- */

  const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  /**
   * Abre um modal acessível: prende o foco dentro dele, deixa o resto da página
   * inerte e devolve o foco ao elemento de origem ao fechar.
   * options.sheet abre como folha que sobe do rodapé; onBackdrop fecha ao tocar fora.
   */
  function openDialog(options) {
    const app = document.getElementById('app');
    const previouslyFocused = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'modal' + (options.solid ? ' modal--solid' : '') + (options.sheet ? ' modal--sheet' : '');
    overlay.innerHTML = '<div class="modal__panel" role="' + (options.role || 'dialog') + '" aria-modal="true" ' +
      'aria-labelledby="' + options.labelledBy + '"' + (options.describedBy ? ' aria-describedby="' + options.describedBy + '"' : '') + '>' +
      (options.sheet ? '<span class="sheet__handle" aria-hidden="true"></span>' : '') + options.html + '</div>';
    const panel = overlay.querySelector('.modal__panel');
    document.body.appendChild(overlay);
    app.inert = true;
    app.setAttribute('aria-hidden', 'true');

    const focusables = () => Array.prototype.slice.call(panel.querySelectorAll(FOCUSABLE));

    overlay.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && options.onEscape) {
        event.preventDefault();
        options.onEscape();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    if (options.onBackdrop) {
      overlay.addEventListener('click', (event) => {
        if (event.target === overlay) options.onBackdrop();
      });
    }

    const initial = options.initialFocus ? panel.querySelector(options.initialFocus) : focusables()[0];
    if (initial) initial.focus();

    let closed = false;
    function close(closeOptions) {
      if (closed) return;
      closed = true;
      overlay.remove();
      if (!document.querySelector('.modal')) {
        app.inert = false;
        app.removeAttribute('aria-hidden');
      }
      const restore = !closeOptions || closeOptions.restoreFocus !== false;
      if (restore && previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    }

    return { el: panel, close: close };
  }

  /* Animações de celebração ---------------------------------------------------- */

  /** Conta de 0 até o valor final (respeita movimento reduzido). */
  function countUp(el, to, options) {
    const format = (options && options.format) || ((n) => formatNumber(n));
    const duration = (options && options.duration) || 900;
    if (prefersReducedMotion() || to <= 0) {
      el.textContent = format(to);
      return () => {};
    }
    const start = performance.now();
    let frame = 0;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = format(Math.round(to * eased));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }

  /** Confete com as cores da marca (sem emojis); some sozinho. */
  function confetti() {
    if (prefersReducedMotion()) return () => {};
    const colors = ['#E8611A', '#FDCD1A', '#C24A0E', '#F6C9A9', '#4A2C1D', '#F38A4C'];
    const layer = document.createElement('div');
    layer.className = 'confetti';
    layer.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 42; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti__piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--drift', Math.round(Math.random() * 140 - 70) + 'px');
      piece.style.setProperty('--spin', Math.round(360 + Math.random() * 540) + 'deg');
      piece.style.setProperty('--delay', Math.round(Math.random() * 350) + 'ms');
      piece.style.setProperty('--fall', Math.round(1500 + Math.random() * 900) + 'ms');
      if (i % 3 === 0) piece.style.borderRadius = '50%';
      layer.appendChild(piece);
    }
    document.body.appendChild(layer);
    const timeoutId = window.setTimeout(() => layer.remove(), 3000);
    return () => {
      window.clearTimeout(timeoutId);
      layer.remove();
    };
  }

  /* Imagem de perfil ----------------------------------------------------------- */

  /** Recorta a imagem no centro em formato quadrado e reduz para caber no armazenamento local. */
  function resizeImage(file, size) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        canvas.getContext('2d').drawImage(
          img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size
        );
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Imagem inválida'));
      };
      img.src = url;
    });
  }

  return {
    esc: esc,
    icon: icon,
    formatNumber: formatNumber,
    formatXp: formatXp,
    formatClock: formatClock,
    formatMinutes: formatMinutes,
    formatHours: formatHours,
    formatDuration: formatDuration,
    timeAgo: timeAgo,
    plural: plural,
    normalizeName: normalizeName,
    avatar: avatar,
    progress: progress,
    ring: ring,
    setRing: setRing,
    calendarCard: calendarCard,
    mountCalendar: mountCalendar,
    chartCard: chartCard,
    mountWeekChart: mountWeekChart,
    durationDial: durationDial,
    setDurationDial: setDurationDial,
    postsSection: postsSection,
    rankingList: rankingList,
    statTiles: statTiles,
    scrollToSection: scrollToSection,
    friendsStrip: friendsStrip,
    topbar: topbar,
    updateBadges: updateBadges,
    postCard: postCard,
    updatePostLikes: updatePostLikes,
    bindLikes: bindLikes,
    notificationItem: notificationItem,
    notificationText: notificationText,
    toast: toast,
    copyText: copyText,
    openDialog: openDialog,
    countUp: countUp,
    confetti: confetti,
    resizeImage: resizeImage,
    prefersReducedMotion: prefersReducedMotion
  };
})();
