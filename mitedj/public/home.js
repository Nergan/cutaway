(function () {
  function appPath(path) {
    return window.mitedjPath ? window.mitedjPath(path) : path;
  }

  var messages = {
    taken: 'That name is taken.',
    invalid: 'Use 1–63 characters: lowercase letters, numbers, and hyphens.',
    reserved: 'That name is reserved.',
    password: 'Type a password.',
    long: 'That password is too long.',
    missing: 'No such room.',
    bad: 'Wrong password.',
    rate: 'Too many attempts. Wait and try again.',
    down: 'The room store is down. Try again in a moment.',
    origin: 'Reload the page and try again.',
  };

  var createForm = document.getElementById('create');
  var enterForm = document.getElementById('enter');
  var created = document.getElementById('created');
  var shown = document.getElementById('shown');
  var reveal = document.getElementById('reveal');
  var copyBtn = document.getElementById('copy');
  var openBtn = document.getElementById('open');
  var copyState = document.getElementById('copy-state');
  var slugInput = document.getElementById('create-slug');
  var pair = document.getElementById('pair');
  var slug = '';
  var timer = 0;

  Array.prototype.forEach.call(document.querySelectorAll('.peek'), function (button) {
    button.addEventListener('click', function () {
      var input = document.getElementById(button.getAttribute('data-for'));
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.classList.toggle('open', show);
      var label = show ? 'Hide password' : 'Show password';
      button.setAttribute('aria-label', label);
      button.setAttribute('data-tip', label);
    });
  });

  var tip = document.createElement('div');
  tip.id = 'tip';
  tip.hidden = true;
  document.body.appendChild(tip);
  document.addEventListener('mousemove', function (event) {
    var control = event.target.closest ? event.target.closest('[data-tip]') : null;
    var text = control ? control.getAttribute('data-tip') : '';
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
  });

  function say(id, code) {
    document.getElementById(id).textContent = code ? (messages[code] || 'Something went wrong.') : '';
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, fallback);
    }
    return Promise.resolve(fallback());

    function fallback() {
      var area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      area.remove();
      return ok;
    }
  }

  function openRoom() {
    if (slug) location.replace(appPath('/' + encodeURIComponent(slug)));
  }

  createForm.addEventListener('submit', function (event) {
    event.preventDefault();
    say('create-error', '');
    var name = slugInput.value.trim() || slugInput.getAttribute('placeholder') || '';
    var password = document.getElementById('create-password').value;
    var copying = copyText(password);
    var button = createForm.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch(appPath('/api/rooms'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ slug: name, password: password }),
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        return { ok: response.ok, data: data };
      });
    }).then(function (result) {
      if (!result.ok || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(result.data.slug || '')) {
        say('create-error', result.data.error || 'down');
        return;
      }
      slug = result.data.slug;
      shown.value = password;
      createForm.hidden = true;
      enterForm.hidden = true;
      if (pair) pair.hidden = true;
      created.hidden = false;
      return copying.then(function (copied) {
        copyState.textContent = copied ? 'Copied. The room opens in a few seconds.' : 'Automatic copy was blocked. Use Copy, then open the room.';
        if (copied) timer = setTimeout(openRoom, 8000);
      });
    }).catch(function () {
      say('create-error', 'down');
    }).then(function () {
      button.disabled = false;
    });
  });

  reveal.addEventListener('click', function () {
    clearTimeout(timer);
    var hidden = shown.type === 'password';
    shown.type = hidden ? 'text' : 'password';
    reveal.textContent = hidden ? 'Hide' : 'Show';
    copyState.textContent = 'The room stays on this page until you open it.';
  });

  copyBtn.addEventListener('click', function () {
    copyText(shown.value).then(function (ok) {
      copyState.textContent = ok ? 'Copied.' : 'Could not copy.';
    });
  });

  openBtn.addEventListener('click', openRoom);

  enterForm.addEventListener('submit', function (event) {
    event.preventDefault();
    say('enter-error', '');
    var button = enterForm.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch(appPath('/api/enter'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        slug: document.getElementById('enter-slug').value,
        password: document.getElementById('enter-password').value,
      }),
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (data) {
        return { ok: response.ok, data: data };
      });
    }).then(function (result) {
      if (!result.ok || !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(result.data.slug || '')) {
        say('enter-error', result.data.error || 'down');
        return;
      }
      location.assign(appPath('/' + encodeURIComponent(result.data.slug)));
    }).catch(function () {
      say('enter-error', 'down');
    }).then(function () {
      button.disabled = false;
    });
  });
})();
