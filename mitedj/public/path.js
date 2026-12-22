(function () {
  function root() {
    var base = document.querySelector('base');
    if (!base || !base.href) return '';
    var path = new URL(base.href, location.origin).pathname;
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    return path === '/' ? '' : path;
  }

  window.mitedjPath = function (path) {
    return root() + path;
  };

  window.mitedjSlug = function () {
    var path = location.pathname.replace(/\/+$/, '');
    var prefix = root();
    if (prefix && path.indexOf(prefix) === 0) path = path.slice(prefix.length);
    return decodeURIComponent(path.replace(/^\//, ''));
  };

  if (window.parent !== window) {
    var slug = window.mitedjSlug();
    var path = slug ? '/' + encodeURIComponent(slug) : '/';
    try {
      window.parent.postMessage({ source: 'mitedj', path: path }, '*');
    } catch (err) {}
  }
})();
