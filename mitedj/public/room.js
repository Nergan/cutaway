(function () {
  var VIDEO = /^[a-zA-Z0-9_-]{11}$/;
  var TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h5v2H3V5h5zm-2 6h14l-1.2 12H8.2z"/><path class="bin-slot" fill="#1c1612" d="M10 11h1.6v7H10zm4.4 0H16v7h-1.6z"/></svg>';
  var EYE = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  var EYE_FILL = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="#1c1612"/></svg>';
  var EYE_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M4 5l16 14"/></svg>';
  var OPEN = '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/><path fill="currentColor" fill-rule="evenodd" d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0z"/></svg>';
  var orderMessages = {
    duplicate: 'That video is already in the queue.',
    frozen: 'The queue is paused.',
    full: 'The queue is full.',
    invalid: 'Paste a YouTube video link. A playlist link counts only when it points at one video.',
    rate: 'Too many orders. Wait a moment.',
    missing: 'This room is gone.',
    absent: 'This video does not exist.',
    down: 'The room store is down. Try again in a moment.',
    origin: 'Reload the page and try again.',
    owner: 'Enter this room from the home page with its password.',
  };

  var slug = document.body.dataset.slug || '';
  var list = document.getElementById('list');
  var stage = document.getElementById('stage');
  var orderForm = document.getElementById('order');
  var urlInput = orderForm.elements.url;
  var noteInput = orderForm.elements.note;
  var orderBtn = orderForm.querySelector('button');
  var errorEl = document.getElementById('order-error');
  var previewEl = document.getElementById('order-preview');
  function setOrderError(text) {
    errorEl.textContent = text || '';
    errorEl.hidden = !text;
  }
  var previewTimer = 0;
  var previewSeq = 0;
  var paused = document.getElementById('paused');
  var ownerBar = document.getElementById('owner');
  var freezeBtn = document.getElementById('freeze');
  var clearBtn = document.getElementById('clear-queue');
  var deleteBtn = document.getElementById('delete-room');
  var hideBtn = document.getElementById('hide');
  var skipBtn = document.getElementById('skip');
  var resizer = document.getElementById('resizer');
  var filmBar = document.getElementById('film-bar');
  var filmThumb = filmBar.querySelector('.film-bar-thumb');
  var items = [];
  var rendered = '';
  var currentId = '';
  var currentIndex = 0;
  var owner = false;
  var frozen = false;
  var player = null;
  var ready = false;
  var mounting = false;
  var apiFailed = false;
  var apiRequested = false;
  var playedAt = 0;
  var durations = {};
  var lengths = {};
  var stopped = false;
  var draggingId = '';
  var dragPoint = null;
  var ghost = null;
  var suppressClick = false;
  var started = false;
  var skipHold = false;
  var pendingDelete = {};
  var pendingWatch = {};
  var playingNow = false;
  var watchId = '';
  var watchSeconds = 0;
  var watchFrom = 0;
  var watchTimer = 0;
  var watchRetryAt = 0;
  var watchPaused = false;
  var playedThisCue = false;

  function storageGet(key) {
    try { return localStorage.getItem(key) || ''; } catch (err) { return ''; }
  }
  function storageSet(key, value) {
    try { localStorage.setItem(key, value); } catch (err) {}
  }

  noteInput.value = storageGet('mitedj:note:' + slug);
  noteInput.addEventListener('input', function () {
    storageSet('mitedj:note:' + slug, noteInput.value);
  });

  function dock() {
    return document.documentElement.dataset.dock || 'left';
  }

  function setSidebar(hidden) {
    document.documentElement.classList.toggle('noside', hidden);
    storageSet('mitedj:sidebar:' + slug, hidden ? '0' : '1');
    hideBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
    placeSkipDefault();
  }

  function setDock(place) {
    if (place !== 'right' && place !== 'bottom') place = 'left';
    document.documentElement.dataset.dock = place;
    storageSet('mitedj:dock:' + slug, place);
    if (document.documentElement.classList.contains('noside')) setSidebar(false);
    else placeSkipDefault();
    requestAnimationFrame(syncFilmBar);
  }

  function syncFilmBar() {
    if (dock() !== 'bottom') {
      filmBar.hidden = true;
      return;
    }
    var max = list.scrollWidth - list.clientWidth;
    if (max <= 1) {
      filmBar.hidden = true;
      return;
    }
    filmBar.hidden = false;
    var track = filmBar.clientWidth;
    if (track < 2) {
      filmBar.hidden = true;
      return;
    }
    var thumb = Math.max(28, Math.round(track * list.clientWidth / list.scrollWidth));
    if (thumb > track) thumb = track;
    var room = Math.max(1, track - thumb);
    filmThumb.style.width = thumb + 'px';
    filmThumb.style.left = Math.round((list.scrollLeft / max) * room) + 'px';
  }

  if (!document.documentElement.dataset.dock) document.documentElement.dataset.dock = 'left';
  hideBtn.addEventListener('click', function () { setSidebar(true); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-place]'), function (button) {
    button.addEventListener('click', function () { setDock(button.getAttribute('data-place')); });
  });
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'h' && event.key !== 'H') return;
    var tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    setSidebar(!document.documentElement.classList.contains('noside'));
  });
  setSidebar(document.documentElement.classList.contains('noside'));

  resizer.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    event.preventDefault();
    var mode = dock();
    var rect = resizer.parentElement.getBoundingClientRect();
    resizer.classList.add('drag');
    document.body.classList.add('resizing');
    try { resizer.setPointerCapture(event.pointerId); } catch (err) {}
    function size(ev) {
      if (mode === 'bottom') {
        var maxH = Math.min(480, window.innerHeight - 120);
        return Math.round(Math.min(Math.max(rect.bottom - ev.clientY, 136), maxH));
      }
      var edge = mode === 'right' ? rect.right - ev.clientX : ev.clientX - rect.left;
      var maxW = Math.min(560, window.innerWidth - 160);
      return Math.round(Math.min(Math.max(edge, 200), maxW));
    }
    function move(ev) {
      var value = size(ev) + 'px';
      if (mode === 'bottom') document.documentElement.style.setProperty('--side-h', value);
      else document.documentElement.style.setProperty('--side', value);
    }
    function up(ev) {
      resizer.classList.remove('drag');
      document.body.classList.remove('resizing');
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      storageSet(mode === 'bottom' ? 'mitedj:sideh' : 'mitedj:sidewidth', String(size(ev)));
      placeSkipDefault();
    }
    move(event);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });

  var tip = document.createElement('div');
  tip.id = 'tip';
  tip.hidden = true;
  document.body.appendChild(tip);

  function dropGhost() {
    if (!ghost) return;
    ghost.remove();
    ghost = null;
  }

  function liftGhost(row, event) {
    dropGhost();
    var rect = row.getBoundingClientRect();
    ghost = row.cloneNode(true);
    ghost.classList.remove('on', 'dragging', 'enter', 'leave');
    ghost.classList.add('drag-ghost');
    Array.prototype.forEach.call(ghost.querySelectorAll('button, a'), function (node) { node.remove(); });
    ghost.style.width = rect.width + 'px';
    ghost.dataset.dx = String(event.clientX - rect.left);
    ghost.dataset.dy = String(event.clientY - rect.top);
    document.body.appendChild(ghost);
    moveGhost(event);
  }

  function moveGhost(event) {
    if (!ghost) return;
    ghost.style.left = (event.clientX - Number(ghost.dataset.dx)) + 'px';
    ghost.style.top = (event.clientY - Number(ghost.dataset.dy)) + 'px';
  }

  function clearSlot() {
    var slot = list.querySelector('.slot');
    if (slot) slot.remove();
  }

  function placeSlot(row, after) {
    var slot = list.querySelector('.slot');
    if (!slot) {
      slot = document.createElement('div');
      slot.className = 'slot';
      slot.setAttribute('aria-hidden', 'true');
    }
    if (after) {
      var next = row.nextElementSibling;
      if (next !== slot) {
        if (next) list.insertBefore(slot, next);
        else list.appendChild(slot);
      }
    } else if (row.previousElementSibling !== slot) {
      list.insertBefore(slot, row);
    }
    placeSlotBox(slot, row, after);
  }

  function placeSlotBox(slot, row, after) {
    var rect = row.getBoundingClientRect();
    var box = list.getBoundingClientRect();
    var horizontal = dock() === 'bottom';
    slot.style.height = rect.height + 'px';
    if (horizontal) {
      slot.style.top = (rect.top - box.top + list.scrollTop) + 'px';
      slot.style.width = rect.width + 'px';
      slot.style.right = 'auto';
      slot.style.left = ((after ? rect.right : rect.left - rect.width) - box.left + list.scrollLeft) + 'px';
      return;
    }
    slot.style.left = '6px';
    slot.style.right = '6px';
    slot.style.width = 'auto';
    slot.style.top = ((after ? rect.bottom : rect.top - rect.height) - box.top + list.scrollTop) + 'px';
  }

  function slotIndex(id) {
    var slot = list.querySelector('.slot');
    if (!slot) return -1;
    var to = 0;
    var child = slot.previousElementSibling;
    while (child) {
      if (child.classList.contains('item') && child.dataset.id !== id) to += 1;
      child = child.previousElementSibling;
    }
    return to;
  }

  function placeFromPoint(x, y) {
    if (!draggingId) return;
    dragPoint = { x: x, y: y };
    var horizontal = dock() === 'bottom';
    var rows = list.querySelectorAll('.item');
    var target = null;
    var after = false;
    for (var i = 0; i < rows.length; i += 1) {
      var row = rows[i];
      if (row.dataset.id === draggingId) continue;
      var rect = row.getBoundingClientRect();
      var point = horizontal ? x : y;
      var mid = horizontal ? rect.left + rect.width / 2 : rect.top + rect.height / 2;
      if (point < mid) {
        target = row;
        after = false;
        break;
      }
      target = row;
      after = true;
    }
    if (target) placeSlot(target, after);
  }

  list.addEventListener('wheel', function (event) {
    var bottom = dock() === 'bottom';
    if (bottom && !draggingId) {
      var across = event.deltaY;
      if (event.deltaMode === 1) across *= 16;
      if (event.deltaMode === 2) across *= list.clientWidth;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) list.scrollLeft += event.deltaX;
      else list.scrollLeft += across;
      event.preventDefault();
      return;
    }
    if (!draggingId) return;
    var delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 16;
    if (event.deltaMode === 2) delta *= (bottom ? list.clientWidth : list.clientHeight);
    if (bottom) list.scrollLeft += delta;
    else list.scrollTop += delta;
    event.preventDefault();
    if (dragPoint) placeFromPoint(dragPoint.x, dragPoint.y);
  }, { passive: false });

  list.addEventListener('scroll', syncFilmBar);
  window.addEventListener('resize', syncFilmBar);
  if (window.ResizeObserver) new ResizeObserver(syncFilmBar).observe(list);
  filmThumb.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    var startX = event.clientX;
    var startLeft = list.scrollLeft;
    var max = list.scrollWidth - list.clientWidth;
    var room = Math.max(1, filmBar.clientWidth - filmThumb.getBoundingClientRect().width);
    filmThumb.classList.add('drag');
    function move(ev) {
      list.scrollLeft = startLeft + ((ev.clientX - startX) / room) * max;
    }
    function up() {
      filmThumb.classList.remove('drag');
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
    }
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  filmBar.addEventListener('pointerdown', function (event) {
    if (event.button !== 0 || event.target === filmThumb) return;
    var rect = filmBar.getBoundingClientRect();
    var max = list.scrollWidth - list.clientWidth;
    var thumb = filmThumb.getBoundingClientRect().width;
    var room = Math.max(1, rect.width - thumb);
    var left = Math.max(0, Math.min(room, event.clientX - rect.left - thumb / 2));
    list.scrollLeft = (left / room) * max;
  });

  function tipText(target) {
    if (skipBtn.classList.contains('drag')) return '';
    if (!target || !target.closest || draggingId) return '';
    var control = target.closest('button, .resizer, .repeat, .open-video');
    if (control) return control.getAttribute('data-tip') || '';
    var row = target.closest('.item');
    if (row && list.contains(row)) return row.dataset.title || '';
    return '';
  }

  function placeTip(event, text) {
    if (!text) {
      tip.hidden = true;
      return;
    }
    tip.textContent = text;
    tip.hidden = false;
    var x = event.clientX + 14;
    var y = event.clientY + 18;
    tip.style.left = '0px';
    tip.style.top = '0px';
    var width = tip.offsetWidth;
    var height = tip.offsetHeight;
    if (x + width > window.innerWidth - 8) x = event.clientX - width - 14;
    if (y + height > window.innerHeight - 8) y = event.clientY - height - 12;
    tip.style.left = Math.max(8, x) + 'px';
    tip.style.top = Math.max(8, y) + 'px';
  }

  document.addEventListener('mousemove', function (event) {
    placeTip(event, tipText(event.target));
  });
  document.addEventListener('mouseout', function (event) {
    if (!event.relatedTarget) tip.hidden = true;
  });
  list.addEventListener('scroll', function () { tip.hidden = true; });

  function post(path, body) {
    return fetch(window.mitedjPath ? window.mitedjPath(path) : path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body || {}),
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        return { ok: response.ok, data: data };
      });
    });
  }

  function markCurrent() {
    var index = items.findIndex(function (item) { return item.videoId === currentId; });
    if (index >= 0) currentIndex = index;
    var rows = list.children;
    for (var i = 0; i < rows.length; i += 1) rows[i].classList.toggle('on', rows[i].dataset.id === currentId);
  }

  function formatClock(seconds) {
    seconds = Math.round(Number(seconds));
    if (!seconds || seconds < 1 || seconds > 86400) return '';
    var h = Math.floor(seconds / 3600);
    var m = Math.floor((seconds % 3600) / 60);
    var s = seconds % 60;
    var ss = (s < 10 ? '0' : '') + s;
    if (h) return h + ':' + (m < 10 ? '0' : '') + m + ':' + ss;
    return m + ':' + ss;
  }

  var postedSeconds = {};

  function publishDuration(id, seconds) {
    var safe = Math.round(Number(seconds));
    if (!id || !(safe > 0) || safe >= 86400 || postedSeconds[id]) return;
    var known = 0;
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].videoId === id) known = Number(items[i].seconds) || 0;
    }
    if (known > 0) {
      postedSeconds[id] = true;
      return;
    }
    postedSeconds[id] = true;
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/seconds', { seconds: safe }).then(function (result) {
      if (!result.ok) postedSeconds[id] = false;
      else if (result.data && result.data.seconds) {
        for (var j = 0; j < items.length; j += 1) {
          if (items[j].videoId === id) items[j].seconds = result.data.seconds;
        }
      }
    });
  }

  function rememberDuration(id, seconds) {
    if (seconds > 0.4 && seconds < 86400) lengths[id] = seconds;
    var label = formatClock(seconds);
    if (!id || !label) return;
    publishDuration(id, seconds);
    if (durations[id] === label) return;
    durations[id] = label;
    storageSet('mitedj:len:' + id, String(Math.round(Number(seconds))));
    var rows = list.children;
    for (var i = 0; i < rows.length; i += 1) {
      if (rows[i].dataset.id !== id) continue;
      for (var j = 0; j < items.length; j += 1) {
        if (items[j].videoId === id) fill(rows[i], items[j]);
      }
    }
    paintPreviewTime(id);
  }

  function paintPreviewTime(id) {
    if (previewEl.hidden || previewEl.dataset.id !== id) return;
    var wrap = previewEl.querySelector('.thumb-wrap');
    var label = durations[id] || '';
    if (!wrap || !label) return;
    var time = wrap.querySelector('.time');
    if (!time) {
      time = document.createElement('span');
      time.className = 'time';
      wrap.appendChild(time);
    }
    time.textContent = label;
  }

  function readMainDuration() {
    var id = currentId;
    var tries = 0;
    function tick() {
      if (!id || currentId !== id || durations[id]) return;
      var seconds = 0;
      try { if (player && player.getDuration) seconds = player.getDuration(); } catch (err) {}
      if (seconds > 1 && seconds < 86400) {
        rememberDuration(id, seconds);
        return;
      }
      tries += 1;
      if (tries < 20) setTimeout(tick, 500);
    }
    tick();
  }

  function plain(id) {
    apiFailed = true;
    mounting = false;
    ready = false;
    player = null;
    var iframe = document.createElement('iframe');
    iframe.src = 'https://www.youtube.com/embed/' + id + '?rel=0&controls=1&fs=1';
    iframe.title = 'YouTube';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    stage.replaceChildren(iframe);
  }

  function onReady() {
    ready = true;
    mounting = false;
    playedAt = Date.now();
    readMainDuration();
    var playing = '';
    try { playing = player.getVideoData().video_id || ''; } catch (err) {}
    if (currentId && playing && playing !== currentId && typeof player.cueVideoById === 'function') player.cueVideoById(currentId);
  }

  var probe = null;
  var probing = '';
  var probeTries = 0;
  var probeTimer = 0;
  var probeSkip = {};
  var probeQueue = [];

  function queueDurations() {
    if (apiFailed) return;
    items.forEach(function (item) {
      var id = item.videoId;
      if (!id || durations[id] || probeSkip[id] || id === probing || id === currentId) return;
      if (probeQueue.indexOf(id) === -1) probeQueue.push(id);
    });
    startProbe();
  }

  var probeGen = 0;

  function dropProbePlayer() {
    probeGen += 1;
    if (probeTimer) { clearTimeout(probeTimer); probeTimer = 0; }
    var dying = probe;
    probe = null;
    try { if (dying && dying.destroy) dying.destroy(); } catch (err) {}
    var holder = document.getElementById('yt-length');
    if (holder) holder.remove();
  }

  function holdProbe() {
    if (probing) {
      if (probeQueue.indexOf(probing) === -1) probeQueue.unshift(probing);
      probing = '';
    }
    dropProbePlayer();
  }

  function startProbe() {
    if (playingNow || probing || !probeQueue.length || !window.YT || !YT.Player) return;
    var gen = probeGen;
    probing = probeQueue.shift();
    probeTries = 0;
    if (!probe) {
      var holder = document.createElement('div');
      holder.id = 'yt-length';
      holder.setAttribute('aria-hidden', 'true');
      holder.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:112px;opacity:0;pointer-events:none;z-index:0';
      document.body.appendChild(holder);
      probe = new YT.Player('yt-length', {
        host: 'https://www.youtube.com',
        videoId: probing,
        width: 200,
        height: 112,
        playerVars: { autoplay: 0, controls: 0, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: function () {
            if (gen !== probeGen) return;
            if (playingNow) { holdProbe(); return; }
            try { if (probe && probe.mute) probe.mute(); } catch (err) {}
            readProbe();
          },
          onStateChange: function () {
            if (gen !== probeGen) return;
            if (playingNow) { holdProbe(); return; }
            readProbe();
          },
          onError: function () {
            if (gen !== probeGen) return;
            missProbe();
          },
        },
      });
      return;
    }
    try { probe.cueVideoById(probing); } catch (err) { missProbe(); return; }
    setTimeout(readProbe, 400);
  }

  function readProbe() {
    if (probeTimer) { clearTimeout(probeTimer); probeTimer = 0; }
    if (playingNow) { holdProbe(); return; }
    if (!probing || !probe || typeof probe.getDuration !== 'function') return;
    var seconds = 0;
    try { seconds = Number(probe.getDuration()) || 0; } catch (err) {}
    if (seconds > 0.4 && seconds < 86400) {
      var id = probing;
      probing = '';
      rememberDuration(id, seconds);
      startProbe();
      return;
    }
    probeTries += 1;
    if (probeTries > 8) { missProbe(); return; }
    probeTimer = setTimeout(readProbe, 400);
  }

  function missProbe() {
    if (probeTimer) { clearTimeout(probeTimer); probeTimer = 0; }
    if (probing) probeSkip[probing] = true;
    probing = '';
    startProbe();
  }

  function knownLength() {
    var seconds = lengths[currentId] || 0;
    return seconds > 0.4 ? seconds : 0;
  }

  function watchNeed() {
    var seconds = knownLength();
    if (seconds > 0.4 && seconds < 10) return seconds;
    return 10;
  }

  function watchedEnough(atEnd) {
    var need = watchNeed();
    if (atEnd) return watchSeconds >= need - Math.min(0.35, need * 0.15);
    return watchSeconds >= need;
  }

  function settleWatch() {
    if (!watchFrom) return;
    var dt = (performance.now() - watchFrom) / 1000;
    watchFrom = performance.now();
    if (dt > 0 && dt < 2) watchSeconds += dt;
  }

  function paintWatch() {
    if (!owner || !currentId) return;
    var rows = list.children;
    for (var i = 0; i < rows.length; i += 1) {
      if (rows[i].dataset.id !== currentId) continue;
      var mark = rows[i].querySelector('.repeat');
      if (!mark) return;
      var need = watchNeed();
      mark.style.setProperty('--watch', String(need ? Math.max(0, Math.min(1, watchSeconds / need)) : 0));
      return;
    }
  }

  function ensureWatchLoop() {
    if (watchTimer) return;
    watchTimer = setInterval(function () {
      if (!playingNow || !currentId) return;
      var current = null;
      for (var i = 0; i < items.length; i += 1) {
        if (items[i].videoId === currentId) { current = items[i]; break; }
      }
      if (current && current.watched) return;
      settleWatch();
      if (watchedEnough(false)) {
        if (Date.now() >= watchRetryAt) markWatched(currentId);
        refreshEyes();
        return;
      }
      paintWatch();
    }, 100);
  }

  function dropWatch() {
    playingNow = false;
    watchPaused = false;
    watchFrom = 0;
    watchSeconds = 0;
    watchId = '';
    playedThisCue = false;
  }

  function onState(event) {
    if (event.data === 5) readMainDuration();
    if (event.data === 1) {
      if (watchId !== currentId) {
        watchId = currentId;
        watchSeconds = 0;
      }
      playingNow = true;
      watchPaused = false;
      playedThisCue = true;
      watchFrom = performance.now();
      holdProbe();
      readMainDuration();
      ensureWatchLoop();
      refreshEyes();
      return;
    }
    if (event.data === 3) {
      if (playingNow) settleWatch();
      watchFrom = 0;
      refreshEyes();
      return;
    }
    if (playingNow) settleWatch();
    playingNow = false;
    watchFrom = 0;
    if (event.data === 2) watchPaused = true;
    if (event.data === 0) {
      var early = !playedThisCue && Date.now() - playedAt < 1500;
      if (!early) {
        var done = watchedEnough(true);
        var id = currentId;
        var index = items.findIndex(function (item) { return item.videoId === id; });
        watchSeconds = 0;
        watchId = '';
        if (done) markWatched(id);
        else refreshEyes();
        var next = items[index + 1];
        if (next) show(next.videoId);
        startProbe();
        return;
      }
    }
    startProbe();
    refreshEyes();
  }

  function mount() {
    if (mounting) return;
    mounting = true;
    ready = false;
    stage.replaceChildren();
    var holder = document.createElement('div');
    holder.id = 'yt';
    stage.appendChild(holder);
    var start = function () {
      if (!window.YT || !YT.Player || !currentId) return;
      player = new YT.Player('yt', {
        host: 'https://www.youtube.com',
        videoId: currentId,
        width: '100%',
        height: '100%',
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1, controls: 1, fs: 1, autoplay: 0, origin: location.origin },
        events: { onReady: onReady, onStateChange: onState },
      });
    };
    ensureYt(function () {
      start();
      queueDurations();
    });
  }

  function syncSkip() {
    var showIt = !!(owner && currentId);
    var wasHidden = skipBtn.hidden;
    skipBtn.hidden = !showIt;
    if (showIt && wasHidden) requestAnimationFrame(placeSkipDefault);
  }

  function placeSkipDefault() {
    if (skipBtn.hidden || storageGet('mitedj:skip')) return;
    var rect = stage.getBoundingClientRect();
    var w = skipBtn.offsetWidth || 72;
    var h = skipBtn.offsetHeight || 34;
    var x = Math.round(rect.right - w - 16);
    var y = Math.round(rect.bottom - h - 16);
    if (dock() === 'bottom' && document.documentElement.classList.contains('noside')) x -= 134;
    x = Math.max(8, Math.min(window.innerWidth - w - 8, x));
    y = Math.max(8, Math.min(window.innerHeight - h - 8, y));
    skipBtn.style.left = x + 'px';
    skipBtn.style.top = y + 'px';
    skipBtn.style.right = 'auto';
    skipBtn.style.bottom = 'auto';
  }

  function show(id) {
    if (id) skipHold = false;
    if (!id) {
      currentId = '';
      dropWatch();
      mounting = false;
      ready = false;
      player = null;
      var empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = skipHold ? 'Pick a video' : 'Nothing queued';
      stage.replaceChildren(empty);
      markCurrent();
      refreshEyes();
      syncSkip();
      return;
    }
    if (id === currentId && (mounting || ready || stage.querySelector('iframe'))) {
      markCurrent();
      syncSkip();
      return;
    }
    dropWatch();
    playedAt = Date.now();
    currentId = id;
    markCurrent();
    refreshEyes();
    syncSkip();
    if (apiFailed) {
      plain(id);
      return;
    }
    if (player && ready && typeof player.cueVideoById === 'function') {
      player.cueVideoById(id);
      readMainDuration();
      return;
    }
    mount();
  }

  function setFreeze(value) {
    freezeBtn.setAttribute('aria-pressed', value ? 'true' : 'false');
    var label = value ? 'Resume the queue' : 'Pause the queue';
    freezeBtn.setAttribute('aria-label', label);
    freezeBtn.setAttribute('data-tip', label);
  }

  function positions() {
    var map = new Map();
    Array.prototype.forEach.call(list.children, function (row) {
      if (!row.classList.contains('item') || row.classList.contains('leave')) return;
      map.set(row, row.getBoundingClientRect());
    });
    return map;
  }

  function playFlip(before) {
    var horizontal = dock() === 'bottom';
    Array.prototype.forEach.call(list.children, function (row) {
      var start = before.get(row);
      if (!start) return;
      var next = row.getBoundingClientRect();
      var delta = horizontal ? start.left - next.left : start.top - next.top;
      if (!delta) return;
      row.style.transition = 'none';
      row.style.transform = (horizontal ? 'translateX(' : 'translateY(') + delta + 'px)';
      requestAnimationFrame(function () {
        row.style.transition = 'transform .18s ease';
        row.style.transform = '';
      });
    });
  }

  function eyeMode(item) {
    if (item.watched) return 'watched';
    if (!owner) return 'off';
    var active = item.videoId === currentId && watchId === item.videoId && !watchPaused;
    if (active && (playingNow || watchSeconds > 0)) return 'filling';
    return 'off';
  }

  function eyeLabel(mode) {
    if (mode === 'watched') return owner ? 'Watched. Click to clear.' : 'Watched.';
    if (mode === 'filling') return 'Watching';
    return owner ? 'Not watched. Click to mark.' : 'Not watched.';
  }

  function syncEye(row, item) {
    var mark = row.querySelector('.repeat');
    var want = owner ? 'BUTTON' : 'SPAN';
    if (!mark || mark.tagName !== want) {
      if (mark) mark.remove();
      mark = document.createElement(owner ? 'button' : 'span');
      mark.className = 'repeat';
      if (owner) {
        mark.type = 'button';
        mark.addEventListener('click', function (event) {
          event.preventDefault();
          event.stopPropagation();
          var id = row.dataset.id;
          if (mark.classList.contains('watched')) clearRepeat(id);
          else if (mark.classList.contains('off')) markWatched(id);
        });
      }
      row.appendChild(mark);
    }
    var mode = eyeMode(item);
    if (mark.dataset.state !== mode) {
      mark.dataset.state = mode;
      mark.classList.remove('off', 'filling', 'watched');
      mark.classList.add(mode);
      mark.innerHTML = '<span class="eye-base">' + (mode === 'off' ? EYE_OFF : EYE) + '</span><span class="eye-ink">' + EYE_FILL + '</span>';
    }
    if (mode === 'filling') {
      var need = watchNeed();
      mark.style.setProperty('--watch', String(need ? Math.max(0, Math.min(1, watchSeconds / need)) : 0));
    }
    var label = eyeLabel(mode);
    mark.setAttribute('data-tip', label);
    mark.setAttribute('aria-label', label);
  }

  function refreshEyes() {
    var rows = list.children;
    for (var i = 0; i < rows.length; i += 1) {
      var id = rows[i].dataset.id;
      if (!id || rows[i].classList.contains('leave')) continue;
      for (var j = 0; j < items.length; j += 1) {
        if (items[j].videoId === id) syncEye(rows[i], items[j]);
      }
    }
  }

  function fill(row, item) {
    row.classList.toggle('on', item.videoId === currentId);
    var title = row.querySelector('.title');
    row.dataset.title = item.title || item.videoId;
    title.textContent = item.title || item.videoId;
    syncEye(row, item);
    var sub = row.querySelector('.sub');
    if (!item.author && !item.note) {
      if (sub) sub.remove();
    } else {
      if (!sub) {
        sub = document.createElement('div');
        sub.className = 'sub';
        row.querySelector('.meta').appendChild(sub);
      }
      sub.textContent = '';
      if (item.author) sub.appendChild(document.createTextNode(item.author));
      if (item.author && item.note) sub.appendChild(document.createTextNode(' — '));
      if (item.note) {
        var note = document.createElement('em');
        note.className = 'note';
        note.textContent = item.note;
        sub.appendChild(note);
      }
    }
    var trash = row.querySelector('.trash');
    if (owner && !trash) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'trash';
      button.setAttribute('aria-label', 'Remove from queue');
      button.setAttribute('data-tip', 'Remove from queue');
      button.innerHTML = TRASH;
      button.addEventListener('click', function (event) { removeItem(item.videoId, event); });
      row.querySelector('.thumb-wrap').appendChild(button);
    } else if (!owner && trash) {
      trash.remove();
    }
    var time = row.querySelector('.time');
    var label = durations[item.videoId] || '';
    if (label) {
      if (!time) {
        time = document.createElement('span');
        time.className = 'time';
        row.querySelector('.thumb-wrap').appendChild(time);
      }
      time.textContent = label;
    } else if (time) {
      time.remove();
    }
  }

  function buildRow(item) {
    var row = document.createElement('div');
    row.className = 'item';
    row.dataset.id = item.videoId;
    row.addEventListener('click', function () {
      if (suppressClick) { suppressClick = false; return; }
      show(item.videoId);
    });
    row.addEventListener('pointerdown', function (event) {
      if (!owner || event.button !== 0) return;
      if (event.target.closest && event.target.closest('button, .repeat, a')) return;
      var startX = event.clientX;
      var startY = event.clientY;
      var moved = false;
      row.setPointerCapture(event.pointerId);
      function move(ev) {
        if (ev.pointerId !== event.pointerId) return;
        if (!moved && Math.abs(ev.clientY - startY) < 4 && Math.abs(ev.clientX - startX) < 4) return;
        if (!moved) {
          moved = true;
          draggingId = item.videoId;
          liftGhost(row, ev);
          row.classList.add('dragging');
        }
        placeFromPoint(ev.clientX, ev.clientY);
        moveGhost(ev);
      }
      function end(ev) {
        if (ev.pointerId !== event.pointerId) return;
        row.removeEventListener('pointermove', move);
        row.removeEventListener('pointerup', end);
        row.removeEventListener('pointercancel', end);
        dropGhost();
        if (!moved) return;
        var id = draggingId;
        var to = slotIndex(id);
        draggingId = '';
        dragPoint = null;
        row.classList.remove('dragging');
        clearSlot();
        suppressClick = true;
        tip.hidden = true;
        if (to >= 0) moveTo(id, to);
      }
      row.addEventListener('pointermove', move);
      row.addEventListener('pointerup', end);
      row.addEventListener('pointercancel', end);
    });
    var wrap = document.createElement('div');
    wrap.className = 'thumb-wrap';
    var img = document.createElement('img');
    img.className = 'thumb';
    img.alt = '';
    img.draggable = false;
    img.src = 'https://i.ytimg.com/vi/' + item.videoId + '/mqdefault.jpg';
    wrap.appendChild(img);
    var open = document.createElement('a');
    open.className = 'open-video';
    open.href = 'https://www.youtube.com/watch?v=' + item.videoId;
    open.target = '_blank';
    open.rel = 'noopener noreferrer';
    open.draggable = false;
    open.setAttribute('data-tip', 'Open on YouTube');
    open.setAttribute('aria-label', 'Open on YouTube');
    open.innerHTML = OPEN;
    open.addEventListener('click', function (event) { event.stopPropagation(); });
    var meta = document.createElement('div');
    meta.className = 'meta';
    var titleRow = document.createElement('div');
    titleRow.className = 'title-row';
    var title = document.createElement('div');
    title.className = 'title';
    titleRow.appendChild(title);
    meta.appendChild(titleRow);
    row.append(wrap, meta, open);
    fill(row, item);
    return row;
  }

  function renderList() {
    var key = JSON.stringify(items) + (owner ? ':owner' : ':view');
    if (key === rendered) {
      markCurrent();
      syncFilmBar();
      return;
    }
    var ids = [];
    Array.prototype.forEach.call(list.children, function (row) {
      if (row.classList.contains('item') && row.dataset.id) ids.push(row.dataset.id);
    });
    var same = ids.length === items.length && items.every(function (item, index) { return item.videoId === ids[index]; });
    rendered = key;
    if (same) {
      items.forEach(function (item) {
        var row = list.querySelector('.item[data-id="' + item.videoId + '"]');
        if (row) fill(row, item);
      });
      markCurrent();
      syncFilmBar();
      return;
    }
    var before = positions();
    var scrollTop = list.scrollTop;
    var scrollLeft = list.scrollLeft;
    var existing = {};
    Array.prototype.forEach.call(list.children, function (row) {
      if (row.dataset.id) existing[row.dataset.id] = row;
    });
    var seen = {};
    items.forEach(function (item) {
      seen[item.videoId] = true;
      var row = existing[item.videoId];
      if (!row) {
        row = buildRow(item);
        row.classList.add('enter');
      } else {
        row.classList.remove('leave');
        fill(row, item);
      }
      list.appendChild(row);
    });
    Object.keys(existing).forEach(function (id) {
      if (seen[id]) return;
      var row = existing[id];
      if (row.classList.contains('leave')) return;
      row.classList.add('leave');
      row.addEventListener('animationend', function (event) {
        if (event.target !== row) return;
        row.remove();
      });
    });
    list.scrollTop = scrollTop;
    list.scrollLeft = scrollLeft;
    playFlip(before);
    markCurrent();
    syncFilmBar();
  }

  function startVideoId() {
    for (var i = 0; i < items.length; i += 1) {
      if (!items[i].watched) return items[i].videoId;
    }
    return items.length ? items[0].videoId : '';
  }

  function syncPlayback() {
    if (!items.length) {
      skipHold = false;
      show('');
      return;
    }
    if (!started) {
      started = true;
      show(startVideoId());
      return;
    }
    if (currentId && items.some(function (item) { return item.videoId === currentId; })) {
      markCurrent();
      syncSkip();
      return;
    }
    if (skipHold) {
      syncSkip();
      return;
    }
    show(items[Math.min(currentIndex, items.length - 1)].videoId);
  }

  function markWatched(id) {
    if (!id || !owner || pendingWatch[id]) return;
    var found = items.find(function (item) { return item.videoId === id; });
    if (!found || found.watched) return;
    found.watched = true;
    pendingWatch[id] = true;
    refreshEyes();
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/watch', {}).then(function (result) {
      if (result.ok) {
        watchRetryAt = 0;
        return;
      }
      watchRetryAt = Date.now() + 3000;
      delete pendingWatch[id];
      found.watched = false;
      refreshEyes();
    }).catch(function () {
      watchRetryAt = Date.now() + 3000;
      delete pendingWatch[id];
      found.watched = false;
      refreshEyes();
    });
  }

  function clearRepeat(id) {
    var found = items.find(function (item) { return item.videoId === id; });
    if (found) {
      found.repeat = false;
      found.watched = false;
    }
    delete pendingWatch[id];
    if (id === currentId) {
      watchSeconds = 0;
      watchId = currentId;
      watchFrom = playingNow ? performance.now() : 0;
    }
    refreshEyes();
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/forget', {}).then(function (result) {
      if (!result.ok) {
        setOrderError(orderMessages[result.data.error] || 'Could not clear that mark.');
        return poll();
      }
      return poll();
    }).catch(function () {
      setOrderError(orderMessages.down);
    });
  }

  function skipCurrent() {
    if (!owner || !currentId) return;
    var id = currentId;
    var index = -1;
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].videoId === id) { index = i; break; }
    }
    if (index < 0) return;
    var next = items[index + 1];
    pendingDelete[id] = true;
    items.splice(index, 1);
    rendered = '';
    if (next) show(next.videoId);
    else {
      skipHold = items.length > 0;
      show('');
    }
    renderList();
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/delete').then(function (result) {
      if (!result.ok) {
        delete pendingDelete[id];
        skipHold = false;
        setOrderError(orderMessages[result.data.error] || 'Could not skip that video.');
        show(id);
      }
      return poll();
    }).catch(function () {
      delete pendingDelete[id];
      skipHold = false;
      setOrderError(orderMessages.down);
      show(id);
    });
  }

  function applySavedSkip() {
    var parts = storageGet('mitedj:skip').split(',');
    var x = Number(parts[0]);
    var y = Number(parts[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    skipBtn.style.left = x + 'px';
    skipBtn.style.top = y + 'px';
    skipBtn.style.right = 'auto';
    skipBtn.style.bottom = 'auto';
  }

  applySavedSkip();
  window.addEventListener('resize', function () {
    if (!storageGet('mitedj:skip')) {
      placeSkipDefault();
      return;
    }
    var w = skipBtn.offsetWidth || 72;
    var h = skipBtn.offsetHeight || 34;
    var rect = skipBtn.getBoundingClientRect();
    var x = Math.max(8, Math.min(window.innerWidth - w - 8, rect.left));
    var y = Math.max(8, Math.min(window.innerHeight - h - 8, rect.top));
    skipBtn.style.left = x + 'px';
    skipBtn.style.top = y + 'px';
  });
  var skipWasDrag = false;
  skipBtn.addEventListener('click', function (event) {
    if (!skipWasDrag) return;
    skipWasDrag = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  skipBtn.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    event.preventDefault();
    var startX = event.clientX;
    var startY = event.clientY;
    var origin = skipBtn.getBoundingClientRect();
    var dx = event.clientX - origin.left;
    var dy = event.clientY - origin.top;
    var prevLeft = skipBtn.style.left;
    var prevTop = skipBtn.style.top;
    var prevRight = skipBtn.style.right;
    var prevBottom = skipBtn.style.bottom;
    var moved = false;
    var done = false;
    try { skipBtn.setPointerCapture(event.pointerId); } catch (err) {}
    function place(ev) {
      var w = skipBtn.offsetWidth;
      var h = skipBtn.offsetHeight;
      var x = Math.max(8, Math.min(window.innerWidth - w - 8, ev.clientX - dx));
      var y = Math.max(8, Math.min(window.innerHeight - h - 8, ev.clientY - dy));
      skipBtn.style.left = x + 'px';
      skipBtn.style.top = y + 'px';
      skipBtn.style.right = 'auto';
      skipBtn.style.bottom = 'auto';
    }
    function movedPast(ev) {
      return Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 4;
    }
    function move(ev) {
      if (ev.pointerId !== event.pointerId) return;
      if (!movedPast(ev)) return;
      moved = true;
      skipBtn.classList.add('drag');
      tip.hidden = true;
      place(ev);
    }
    function finish(ev, cancelled) {
      if (done || ev.pointerId !== event.pointerId) return;
      done = true;
      skipBtn.removeEventListener('pointermove', move);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', finishUp);
      document.removeEventListener('pointercancel', finishCancel);
      skipBtn.classList.remove('drag');
      if (!cancelled && movedPast(ev)) moved = true;
      if (moved) {
        if (!cancelled) place(ev);
        skipWasDrag = true;
        storageSet('mitedj:skip', parseFloat(skipBtn.style.left) + ',' + parseFloat(skipBtn.style.top));
        return;
      }
      skipBtn.style.left = prevLeft;
      skipBtn.style.top = prevTop;
      skipBtn.style.right = prevRight;
      skipBtn.style.bottom = prevBottom;
      if (!cancelled) skipCurrent();
    }
    function finishUp(ev) { finish(ev, false); }
    function finishCancel(ev) { finish(ev, true); }
    skipBtn.addEventListener('pointermove', move);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', finishUp);
    document.addEventListener('pointercancel', finishCancel);
  });

  function removeItem(id, event) {
    event.stopPropagation();
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/delete').then(function (result) {
      if (!result.ok) {
        setOrderError(orderMessages[result.data.error] || 'Could not remove that video.');
        return;
      }
      return poll();
    }).catch(function () {
      setOrderError(orderMessages.down);
    });
  }

  function moveTo(id, index) {
    var from = items.findIndex(function (item) { return item.videoId === id; });
    if (from < 0 || from === index) return;
    var copy = items.slice();
    var moved = copy.splice(from, 1)[0];
    copy.splice(index, 0, moved);
    items = copy;
    rendered = '';
    renderList();
    post('/api/rooms/' + encodeURIComponent(slug) + '/queue/' + encodeURIComponent(id) + '/move', { index: index }).then(function (result) {
      if (!result.ok) setOrderError(orderMessages[result.data.error] || 'Could not move that video.');
      return poll();
    }).catch(function () {
      setOrderError(orderMessages.down);
    });
  }

  function poll() {
    var statePath = '/' + encodeURIComponent(slug) + '/state.json';
    return fetch(window.mitedjPath ? window.mitedjPath(statePath) : statePath, { cache: 'no-store', credentials: 'same-origin' }).then(function (response) {
      if (response.status === 404) {
        stopped = true;
        location.replace(location.pathname);
        return;
      }
      return response.json().catch(function () { return null; }).then(function (data) {
        if (!response.ok || !data) {
          markQueueLoadFailed();
          return;
        }
        frozen = !!data.frozen;
        owner = !!data.owner;
        document.body.classList.toggle('owner', owner);
        document.body.classList.toggle('queue-paused', frozen);
        paused.hidden = !frozen;
        ownerBar.hidden = !owner;
        setFreeze(frozen);
        urlInput.disabled = frozen;
        noteInput.disabled = frozen;
        if (!orderBtn.classList.contains('busy')) orderBtn.disabled = frozen;
        var raw = data.items || [];
        Object.keys(pendingDelete).forEach(function (id) {
          var present = false;
          for (var i = 0; i < raw.length; i += 1) {
            if (raw[i] && raw[i].videoId === id) present = true;
          }
          if (!present) delete pendingDelete[id];
        });
        items = raw.filter(function (item) { return item && VIDEO.test(item.videoId || '') && !pendingDelete[item.videoId]; }).map(function (item) {
          if (item.watched) delete pendingWatch[item.videoId];
          else if (pendingWatch[item.videoId]) item.watched = true;
          if (item.seconds) rememberDuration(item.videoId, item.seconds);
          else {
            var saved = Number(storageGet('mitedj:len:' + item.videoId));
            if (saved > 0) rememberDuration(item.videoId, saved);
          }
          return item;
        });
        renderList();
        syncPlayback();
        queueDurations();
      });
    });
  }

  function markQueueLoadFailed() {
    if (started || items.length) return;
    var empty = stage.querySelector('.empty');
    if (empty && empty.textContent === 'Loading queue') empty.textContent = 'Could not load the queue.';
  }

  function loop() {
    if (stopped) return;
    poll().catch(function () { markQueueLoadFailed(); }).then(function () {
      if (!stopped) setTimeout(loop, 3000);
    });
  }

  function linkId(value) {
    var raw = String(value || '').trim();
    if (VIDEO.test(raw)) return raw;
    var url;
    try { url = new URL(raw); } catch (err) { return ''; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    var host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') {
      var shortId = (url.pathname.split('/').filter(Boolean)[0] || '').split('&')[0];
      return VIDEO.test(shortId) ? shortId : '';
    }
    if (host !== 'youtube.com' && host !== 'm.youtube.com' && host !== 'music.youtube.com' && host !== 'youtube-nocookie.com') return '';
    var queryId = url.searchParams.get('v') || '';
    if (VIDEO.test(queryId)) return queryId;
    var parts = url.pathname.split('/').filter(Boolean);
    for (var i = 0; i < parts.length; i += 1) {
      if ((parts[i] === 'embed' || parts[i] === 'shorts' || parts[i] === 'live' || parts[i] === 'v') && VIDEO.test(parts[i + 1] || '')) return parts[i + 1];
    }
    return '';
  }

  var previewPlayer = null;
  var previewTries = 0;
  var previewClock = 0;

  function dropPreviewPlayer() {
    if (previewClock) { clearTimeout(previewClock); previewClock = 0; }
    var dying = previewPlayer;
    previewPlayer = null;
    try { if (dying && dying.destroy) dying.destroy(); } catch (err) {}
    var holder = document.getElementById('yt-preview-shell');
    if (holder) holder.remove();
  }

  function hidePreview() {
    previewSeq += 1;
    dropPreviewPlayer();
    previewEl.hidden = true;
    previewEl.textContent = '';
    previewEl.dataset.id = '';
    orderForm.classList.remove('previewing');
  }

  function ensureYt(done) {
    if (window.YT && YT.Player) {
      done();
      return;
    }
    var previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof previous === 'function') previous();
      done();
    };
    if (apiRequested) return;
    apiRequested = true;
    var script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = function () {
      mounting = false;
      apiFailed = true;
      if (currentId) plain(currentId);
    };
    document.head.appendChild(script);
  }

  function readPreviewPlayer(id, seq) {
    if (previewClock) { clearTimeout(previewClock); previewClock = 0; }
    if (seq !== previewSeq || previewEl.hidden || previewEl.dataset.id !== id || !previewPlayer) return;
    var seconds = 0;
    var info = {};
    try { seconds = Number(previewPlayer.getDuration()) || 0; } catch (err) {}
    try { info = previewPlayer.getVideoData() || {}; } catch (err) {}
    if (info.title) {
      var title = previewEl.querySelector('.title');
      if (title && (!title.textContent || title.textContent === id)) title.textContent = info.title;
    }
    if (info.author) {
      var meta = previewEl.querySelector('.meta');
      var sub = meta && meta.querySelector('.sub');
      if (meta && !sub) {
        sub = document.createElement('div');
        sub.className = 'sub';
        meta.appendChild(sub);
      }
      if (sub && !sub.textContent) sub.textContent = info.author;
    }
    if (seconds > 0.4 && seconds < 86400) {
      rememberDuration(id, seconds);
      paintPreviewTime(id);
      return;
    }
    previewTries += 1;
    if (previewTries > 8) return;
    previewClock = setTimeout(function () { readPreviewPlayer(id, seq); }, 400);
  }

  function askPreviewPlayer(id, seq) {
    if (apiFailed || !id) return;
    if (durations[id] && previewEl.querySelector('.title') && previewEl.querySelector('.title').textContent !== id) {
      paintPreviewTime(id);
      return;
    }
    ensureYt(function () {
      if (seq !== previewSeq || document.activeElement !== urlInput) return;
      dropPreviewPlayer();
      previewTries = 0;
      var shell = document.createElement('div');
      shell.id = 'yt-preview-shell';
      shell.setAttribute('aria-hidden', 'true');
      shell.style.cssText = 'position:fixed;left:-9999px;top:0;width:200px;height:112px;opacity:0;pointer-events:none;z-index:0';
      var holder = document.createElement('div');
      holder.id = 'yt-preview';
      shell.appendChild(holder);
      document.body.appendChild(shell);
      previewPlayer = new YT.Player('yt-preview', {
        host: 'https://www.youtube.com',
        videoId: id,
        width: 200,
        height: 112,
        playerVars: { autoplay: 0, controls: 0, rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: function () {
            try { if (previewPlayer && previewPlayer.mute) previewPlayer.mute(); } catch (err) {}
            readPreviewPlayer(id, seq);
          },
          onStateChange: function () { readPreviewPlayer(id, seq); },
        },
      });
    });
  }

  function showPreviewCard(id, data, missing) {
    previewEl.textContent = '';
    previewEl.dataset.id = missing ? '' : id;
    if (missing) dropPreviewPlayer();
    var wrap = document.createElement('div');
    wrap.className = 'thumb-wrap';
    if (!missing) {
      var img = document.createElement('img');
      img.className = 'thumb';
      img.alt = '';
      img.src = 'https://i.ytimg.com/vi/' + id + '/mqdefault.jpg';
      wrap.appendChild(img);
      var known = Number(data && data.seconds) || lengths[id] || Number(storageGet('mitedj:len:' + id)) || 0;
      if (known > 0) rememberDuration(id, known);
      var label = formatClock(known) || durations[id] || '';
      if (label) {
        var time = document.createElement('span');
        time.className = 'time';
        time.textContent = label;
        wrap.appendChild(time);
      }
    }
    var meta = document.createElement('div');
    meta.className = 'meta';
    var title = document.createElement('div');
    title.className = missing ? 'title preview-miss' : 'title';
    title.textContent = missing ? 'This video does not exist.' : ((data && data.title) || id);
    meta.appendChild(title);
    if (!missing && data && data.author) {
      var sub = document.createElement('div');
      sub.className = 'sub';
      sub.textContent = data.author;
      meta.appendChild(sub);
    }
    if (!missing) previewEl.appendChild(wrap);
    previewEl.appendChild(meta);
    previewEl.hidden = false;
    orderForm.classList.add('previewing');
  }

  function refreshPreview() {
    var active = document.activeElement === urlInput;
    var id = linkId(urlInput.value);
    if (!active || !id) {
      hidePreview();
      return;
    }
    var seq = ++previewSeq;
    showPreviewCard(id, { title: id, author: '', seconds: 0 }, false);
    fetch(window.mitedjPath ? window.mitedjPath('/api/preview?url=' + encodeURIComponent(urlInput.value)) : '/api/preview?url=' + encodeURIComponent(urlInput.value), {
      cache: 'no-store',
      credentials: 'same-origin',
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        if (seq !== previewSeq || document.activeElement !== urlInput) return;
        if (response.status === 404 || data.error === 'absent') {
          showPreviewCard(id, null, true);
          return;
        }
        if (!response.ok) return;
        showPreviewCard(id, data, false);
        if (!(Number(data.seconds) > 0) || !data.title) askPreviewPlayer(id, seq);
      });
    }).catch(function () {});
  }

  urlInput.addEventListener('focus', refreshPreview);
  urlInput.addEventListener('input', function () {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(refreshPreview, 250);
  });
  urlInput.addEventListener('blur', function () {
    clearTimeout(previewTimer);
    hidePreview();
  });

  orderForm.addEventListener('submit', function (event) {
    event.preventDefault();
    if (orderBtn.disabled || orderBtn.classList.contains('busy')) return;
    setOrderError('');
    orderBtn.classList.add('busy');
    orderBtn.disabled = true;
    orderBtn.setAttribute('aria-busy', 'true');
    post('/api/rooms/' + encodeURIComponent(slug) + '/order', {
      url: urlInput.value,
      note: noteInput.value,
    }).then(function (result) {
      if (!result.ok) {
        setOrderError(orderMessages[result.data.error] || 'Could not order that video.');
        return;
      }
      urlInput.value = '';
      noteInput.value = '';
      hidePreview();
      return poll();
    }).catch(function () {
      setOrderError(orderMessages.down);
    }).then(function () {
      orderBtn.classList.remove('busy');
      orderBtn.removeAttribute('aria-busy');
      orderBtn.disabled = frozen;
    });
  });

  freezeBtn.addEventListener('click', function () {
    var next = freezeBtn.getAttribute('aria-pressed') !== 'true';
    setOrderError('');
    document.body.classList.toggle('queue-paused', next);
    setFreeze(next);
    post('/api/rooms/' + encodeURIComponent(slug) + '/freeze', { frozen: next }).then(function (result) {
      if (!result.ok) {
        document.body.classList.toggle('queue-paused', frozen);
        setFreeze(frozen);
        setOrderError(orderMessages[result.data.error] || 'Could not change the queue.');
        return;
      }
      return poll();
    }).catch(function () {
      document.body.classList.toggle('queue-paused', frozen);
      setFreeze(frozen);
      setOrderError(orderMessages.down);
    });
  });

  clearBtn.addEventListener('click', function () {
    if (!window.confirm('Clear the whole queue? This cannot be undone.')) return;
    setOrderError('');
    post('/api/rooms/' + encodeURIComponent(slug) + '/clear', {}).then(function (result) {
      if (!result.ok) {
        setOrderError(orderMessages[result.data.error] || 'Could not clear the queue.');
        return;
      }
      return poll();
    }).catch(function () {
      setOrderError(orderMessages.down);
    });
  });

  deleteBtn.addEventListener('click', function () {
    if (!window.confirm('Delete this room and its queue? This cannot be undone.')) return;
    post('/api/rooms/' + encodeURIComponent(slug) + '/delete', {}).then(function (result) {
      if (result.ok) location.replace(window.mitedjPath ? window.mitedjPath('/') : '/');
      else setOrderError(orderMessages[result.data.error] || 'Could not delete the room.');
    }).catch(function () {
      setOrderError(orderMessages.down);
    });
  });

  setTimeout(function () {
    if (ready || !apiRequested || stage.querySelector('iframe')) return;
    apiFailed = true;
    mounting = false;
    if (currentId) plain(currentId);
  }, 8000);

  stage.addEventListener('pointerup', function () {
    setTimeout(function () {
      var active = document.activeElement;
      if (active && active.tagName === 'IFRAME') active.blur();
    }, 0);
  });

  document.addEventListener('keydown', function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    var el = event.target;
    var tag = el && el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (el && el.isContentEditable) return;
    if ((tag === 'BUTTON' || tag === 'A') && (event.key === ' ' || event.key === 'Enter')) return;
    if (playerKey(event)) event.preventDefault();
  });

  function playerAlive() {
    return !!(player && ready && !apiFailed);
  }

  function playerCall(method, args) {
    if (!playerAlive() || typeof player[method] !== 'function') return undefined;
    try { return player[method].apply(player, args || []); } catch (err) { return undefined; }
  }

  function seekTo(seconds) {
    var dur = Number(playerCall('getDuration')) || 0;
    var next = Math.max(0, seconds);
    if (dur > 0) next = Math.min(dur, next);
    playerCall('seekTo', [next, true]);
  }

  function seekBy(delta) {
    seekTo((Number(playerCall('getCurrentTime')) || 0) + delta);
  }

  function togglePlay() {
    var state = playerCall('getPlayerState');
    if (state === 1 || state === 3) playerCall('pauseVideo');
    else playerCall('playVideo');
  }

  function stepVolume(delta) {
    var next = Math.max(0, Math.min(100, (Number(playerCall('getVolume')) || 0) + delta));
    playerCall('setVolume', [next]);
    if (next > 0 && playerCall('isMuted')) playerCall('unMute');
  }

  function toggleMute() {
    if (playerCall('isMuted')) playerCall('unMute');
    else playerCall('mute');
  }

  function stepRate(dir) {
    var rates = playerCall('getAvailablePlaybackRates');
    if (!rates || !rates.length) rates = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
    var current = Number(playerCall('getPlaybackRate'));
    if (!current) current = 1;
    var index = 0;
    for (var i = 0; i < rates.length; i += 1) if (Math.abs(rates[i] - current) < 0.01) index = i;
    playerCall('setPlaybackRate', [rates[Math.max(0, Math.min(rates.length - 1, index + dir))]]);
  }

  function toggleFull() {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) document.exitFullscreen();
      return;
    }
    if (stage.requestFullscreen) stage.requestFullscreen();
  }

  function showOffset(delta) {
    var index = items.findIndex(function (item) { return item.videoId === currentId; });
    var next = items[index + delta];
    if (next) show(next.videoId);
  }

  function toggleCaptions() {
    if (!playerAlive()) return;
    try {
      if (player.loadModule) player.loadModule('captions');
      var tracks = player.getOption('captions', 'tracklist') || [];
      var current = player.getOption('captions', 'track') || {};
      if (current.languageCode) player.setOption('captions', 'track', {});
      else if (tracks.length) player.setOption('captions', 'track', tracks[0]);
    } catch (err) {}
  }

  var captionSize = 0;
  function stepCaption(delta) {
    if (!playerAlive()) return;
    captionSize = Math.max(-1, Math.min(3, captionSize + delta));
    try {
      if (player.loadModule) player.loadModule('captions');
      player.setOption('captions', 'fontSize', captionSize);
    } catch (err) {}
  }

  function playerKey(event) {
    var key = event.key;
    var code = event.code || '';
    if (code === 'MediaPlayPause') { if (playerAlive()) togglePlay(); return true; }
    if (code === 'MediaStop') { playerCall('pauseVideo'); return playerAlive(); }
    if (code === 'MediaTrackNext') { showOffset(1); return true; }
    if (code === 'MediaTrackPrevious') { showOffset(-1); return true; }
    if (key === 'f' || key === 'F') { toggleFull(); return true; }
    if (!playerAlive()) return false;
    if (event.shiftKey && (key === 'N' || key === 'n')) { if (!event.repeat) showOffset(1); return true; }
    if (event.shiftKey && (key === 'P' || key === 'p')) { if (!event.repeat) showOffset(-1); return true; }
    if (event.shiftKey && (key === '>' || code === 'Period')) { if (!event.repeat) stepRate(1); return true; }
    if (event.shiftKey && (key === '<' || code === 'Comma')) { if (!event.repeat) stepRate(-1); return true; }
    if (key === '+' || code === 'NumpadAdd') { if (!event.repeat) stepCaption(1); return true; }
    if (key === '-' || code === 'NumpadSubtract') { if (!event.repeat) stepCaption(-1); return true; }
    if (event.shiftKey) return false;
    if (key === 'k' || key === 'K' || key === ' ' || code === 'Space') { if (!event.repeat) togglePlay(); return true; }
    if (key === 'j' || key === 'J') { seekBy(-10); return true; }
    if (key === 'l' || key === 'L') { seekBy(10); return true; }
    if (key === 'ArrowLeft') { seekBy(-5); return true; }
    if (key === 'ArrowRight') { seekBy(5); return true; }
    if (key === 'ArrowUp') { stepVolume(5); return true; }
    if (key === 'ArrowDown') { stepVolume(-5); return true; }
    if (key === 'm' || key === 'M') { if (!event.repeat) toggleMute(); return true; }
    if (key === 'c' || key === 'C') { if (!event.repeat) toggleCaptions(); return true; }
    if (key === 'Home') { seekTo(0); return true; }
    if (key === 'End') {
      var dur = Number(playerCall('getDuration')) || 0;
      seekTo(dur > 1 ? dur - 1 : dur);
      return true;
    }
    if (key === ',' || code === 'Comma') {
      if (playerCall('getPlayerState') === 2) seekBy(-1 / 30);
      return true;
    }
    if (key === '.' || code === 'Period') {
      if (playerCall('getPlayerState') === 2) seekBy(1 / 30);
      return true;
    }
    if (key >= '0' && key <= '9' && key.length === 1) {
      var length = Number(playerCall('getDuration')) || 0;
      seekTo(length * (Number(key) / 10));
      return true;
    }
    return false;
  }

  if (slug) loop();
})();
