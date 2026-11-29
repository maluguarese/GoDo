/*
 * Navegação por hash (#/feed, #/amigo/enzo …).
 * Funciona ao abrir o index.html direto do disco e permite usar o botão Voltar do navegador.
 *
 * Contrato de cada tela (js/screens/*.js):
 *   id, title, theme ('cream' | 'white'), tab (aba ativa ou null), auth (exige login),
 *   redirect(params) opcional → caminho para redirecionar,
 *   render(section, params) → função de limpeza opcional.
 * A cada troca a tela é recriada do zero, então ouvintes antigos somem junto com o DOM.
 */
window.GoDo = window.GoDo || {};

GoDo.router = (function () {
  const routes = [];
  let root = null;
  let onChange = null;
  let cleanup = null;
  let currentPath = null;
  let previousPath = null;
  let hasRendered = false;

  function register(pattern, screen) {
    const keys = [];
    const source = pattern.replace(/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    });
    routes.push({ regex: new RegExp('^' + source + '$'), keys: keys, screen: screen });
  }

  function pathFromHash() {
    return (window.location.hash.replace(/^#/, '') || '/').split('?')[0];
  }

  function match(path) {
    for (let i = 0; i < routes.length; i++) {
      const found = routes[i].regex.exec(path);
      if (found) {
        const params = {};
        routes[i].keys.forEach((key, k) => {
          params[key] = decodeURIComponent(found[k + 1]);
        });
        return { screen: routes[i].screen, params: params };
      }
    }
    return null;
  }

  function navigate(path, options) {
    const hash = '#' + path;
    if (window.location.hash === hash) {
      render();
    } else if (options && options.replace) {
      window.location.replace(hash);
    } else {
      window.location.hash = hash;
    }
  }

  function render() {
    const path = pathFromHash();
    const found = match(path);
    const loggedIn = GoDo.state.isLoggedIn();

    if (!found) return navigate(loggedIn ? '/feed' : '/', { replace: true });
    const screen = found.screen;
    if (screen.auth && !loggedIn) return navigate('/entrar', { replace: true });
    const redirect = screen.redirect ? screen.redirect(found.params) : null;
    if (redirect) return navigate(redirect, { replace: true });

    if (cleanup) {
      cleanup();
      cleanup = null;
    }
    previousPath = currentPath;
    currentPath = path;

    const section = document.createElement('section');
    // screen--enter dispara a entrada escalonada dos blocos (ver components.css)
    section.className = 'screen screen--enter screen--' + screen.id + (screen.tab ? ' screen--with-tabbar' : '');
    document.documentElement.setAttribute('data-screen', screen.theme || 'cream');
    root.replaceChildren(section);

    try {
      cleanup = screen.render(section, found.params) || null;
    } catch (err) {
      console.error(err);
      section.innerHTML = '<div class="screen__body"><h1 class="page-title">Algo deu errado</h1>' +
        '<p class="empty-state">Não foi possível abrir esta tela. <a class="text-link" href="#/feed">Voltar ao início</a></p></div>';
    }

    const title = typeof screen.title === 'function' ? screen.title(found.params) : screen.title;
    document.title = title === 'GoDo' ? 'GoDo' : title + ' · GoDo';
    if (onChange) onChange({ screen: screen, path: path });
    window.scrollTo(0, 0);

    // Na troca de tela, leva o foco ao título para leitores de tela (não na primeira carga)
    if (hasRendered) {
      const heading = section.querySelector('h1');
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus({ preventScroll: true });
      }
    }
    hasRendered = true;
  }

  function start(rootElement, changeCallback) {
    root = rootElement;
    onChange = changeCallback;
    window.addEventListener('hashchange', render);
    render();
  }

  return {
    register: register,
    start: start,
    navigate: navigate,
    currentPath: () => currentPath,
    previousPath: () => previousPath
  };
})();
