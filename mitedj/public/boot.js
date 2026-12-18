(function () {
  try {
    var slug = window.mitedjSlug ? window.mitedjSlug() : decodeURIComponent(location.pathname.replace(/\/+$/, '').slice(1));
    if (localStorage.getItem('mitedj:sidebar:' + slug) === '0') {
      document.documentElement.classList.add('noside');
    }
    var dock = localStorage.getItem('mitedj:dock:' + slug);
    document.documentElement.dataset.dock = dock === 'right' || dock === 'bottom' ? dock : 'left';
    var width = Number(localStorage.getItem('mitedj:sidewidth'));
    if (width >= 200 && width <= 560) {
      document.documentElement.style.setProperty('--side', width + 'px');
    }
    var height = Number(localStorage.getItem('mitedj:sideh'));
    if (height >= 136 && height <= 480) {
      document.documentElement.style.setProperty('--side-h', height + 'px');
    }
  } catch (err) {}
})();
