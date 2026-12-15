/* Fidara: sign in with a 6-digit code sent by email. Shared by index.html (the app) and install.html.
   Uses the pages' own classes (label.f, .in, .pill, .msg, .hint).
   FidaraSignin.mount(box, { email, autoSend, onDone(account), onCancel })
   account = { token, reg, done, reviewUsed } from POST /api/login/verify. */
(function () {
  const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  async function post(url, body) {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctl && setTimeout(() => ctl.abort(), 15000);
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl && ctl.signal });
      let j = {}; try { j = await r.json(); } catch (e) {}
      return { status: r.status, ok: r.ok, j };
    } catch (e) { return { status: 0, ok: false, j: { error: 'Could not reach Fidara. Check your internet connection and try again.' } }; }
    finally { if (timer) clearTimeout(timer); }
  }
  // Enter in a field presses the main button. Buttons are type=button so this never submits a form around it.
  const onEnter = (input, fn) => input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } });

  // links in the sign-in box: at least 44px tall so they are easy to tap
  const LINK = 'display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-weight:700';
  function mount(box, opts) {
    opts = opts || {};
    let email = opts.email || '', challenge = '';
    box.hidden = false;

    function showErr(where, msg) { where.innerHTML = ''; if (msg) where.appendChild(mk('div', 'msg err', msg)); }
    function busy(btn, on, label) { btn.disabled = on; btn.textContent = on ? 'Please wait…' : label; }

    function emailStep(note) {
      box.innerHTML = '';
      box.appendChild(mk('h3', '', 'Open your account on this phone'));
      box.appendChild(mk('p', 'hint', note || 'Enter the email you registered with. We will email you a 6-digit code.'));
      const lab = mk('label', 'f', 'Your email'); lab.htmlFor = 'fsEmail';
      const inp = mk('input', 'in'); inp.id = 'fsEmail'; inp.type = 'email'; inp.autocomplete = 'email'; inp.inputMode = 'email'; inp.value = email;
      const err = mk('div'); err.setAttribute('role', 'alert');
      inp.style.marginBottom = '14px';
      const btn = mk('button', 'pill sun', 'Email me a code'); btn.type = 'button'; btn.style.width = '100%';
      const go = async () => {
        email = inp.value.trim();
        if (!EMAIL_RE.test(email)) return showErr(err, 'Please enter a valid email address.');
        busy(btn, true); const r = await post('/api/login/start', { email }); busy(btn, false, 'Email me a code');
        if (!r.ok) return showErr(err, r.j.error || 'Something went wrong. Please try again.');
        challenge = r.j.challenge; codeStep();
      };
      btn.onclick = go; onEnter(inp, go);
      box.append(lab, inp, err, btn);
      addCancel();
      setTimeout(() => inp.focus(), 50);
    }

    function codeStep() {
      box.innerHTML = '';
      box.appendChild(mk('h3', '', 'Check your email'));
      box.appendChild(mk('p', 'hint', 'We sent a 6-digit code to ' + email + '. It works for 15 minutes. Not there? Check your spam or promotions folder.'));
      const lab = mk('label', 'f', '6-digit code'); lab.htmlFor = 'fsCode';
      const inp = mk('input', 'in'); inp.id = 'fsCode'; inp.inputMode = 'numeric'; inp.autocomplete = 'one-time-code'; inp.maxLength = 6;
      inp.style.cssText = 'font-size:24px;letter-spacing:8px;text-align:center;margin-bottom:14px';
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) go(); });
      const err = mk('div'); err.setAttribute('role', 'alert');
      const btn = mk('button', 'pill sun', 'Open my courses'); btn.type = 'button'; btn.style.width = '100%';
      let sending = false;
      const go = async () => {
        if (sending) return;
        if (inp.value.length !== 6) return showErr(err, 'Please enter the 6 digits from the email.');
        sending = true; busy(btn, true);
        const r = await post('/api/login/verify', { email, code: inp.value, challenge });
        sending = false; busy(btn, false, 'Open my courses');
        if (!r.ok || !r.j.token) { if (r.j.expired) return emailStep('That code expired. Ask for a new one.'); inp.value = ''; return showErr(err, r.j.error || 'Something went wrong. Please try again.'); }
        if (opts.onDone) opts.onDone(r.j);
      };
      btn.onclick = go; onEnter(inp, go);
      const again = mk('p', 'hint'); again.style.textAlign = 'center';
      const resend = mk('a', '', 'Send a new code'); resend.href = '#'; resend.style.cssText = LINK; resend.onclick = async (e) => {
        e.preventDefault(); const r = await post('/api/login/start', { email });
        if (r.ok) { challenge = r.j.challenge; showErr(err, ''); err.appendChild(mk('div', 'msg ok', 'A new code is on its way. Use the newest email.')); } else showErr(err, r.j.error || 'Could not send a new code.');
      };
      const other = mk('a', '', 'Use a different email'); other.href = '#'; other.style.cssText = LINK; other.onclick = (e) => { e.preventDefault(); emailStep(); };
      again.style.cssText += ';display:flex;flex-wrap:wrap;justify-content:center;gap:0 18px;margin:10px 0 0';
      again.append(resend, other);
      box.append(lab, inp, err, btn, again);
      addCancel();
      setTimeout(() => inp.focus(), 50);
    }

    function addCancel() {
      if (!opts.onCancel) return;
      const p = mk('p', 'hint'); p.style.textAlign = 'center';
      p.style.margin = '6px 0 0';
      const a = mk('a', '', 'Back to registration'); a.href = '#'; a.style.cssText = LINK; a.onclick = (e) => { e.preventDefault(); box.hidden = true; box.innerHTML = ''; opts.onCancel(); };
      p.appendChild(a); box.appendChild(p);
    }

    // Registering again with a known email: send the code straight away.
    if (opts.autoSend && EMAIL_RE.test(email)) {
      box.innerHTML = ''; box.appendChild(mk('p', 'hint', 'Sending your code…'));
      post('/api/login/start', { email }).then((r) => {
        if (r.ok) { challenge = r.j.challenge; codeStep(); } else emailStep(r.j.error);
      });
    } else emailStep(opts.note);
  }
  window.FidaraSignin = { mount };
})();
