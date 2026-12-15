/* Fidara: interactive "Add to Home Screen" guide for iPhone and iPad.
   FidaraIosGuide.mount(box, { onAdded(), copyUrl })
   - Works out the browser (Safari, Chrome, other, in-app browser) and the Safari layout (iOS 26 "•••" menu,
     iOS 18 and older Share button, iPad), with a "my screen looks different" switch in case it guesses wrong.
   - Each step shows a small drawn phone with the exact button to tap, pulsing; on iPhone Safari a bouncing
     arrow also points at the real Safari button for step 1.
   - When the customer leaves Safari (to the share sheet / home screen) and comes back, it moves to the last step. */
(function () {
  const ua = navigator.userAgent;
  const isIPad = /iPad/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOS = /iPhone|iPod/.test(ua) || isIPad;
  const inAppBrowser = /FBAN|FBAV|Instagram|Line\/|Twitter|LinkedInApp|Snapchat|TikTok|musical_ly|GSA\/|Pinterest|MicroMessenger|WhatsApp/.test(ua);
  const browser = !isIOS ? 'other-device' : inAppBrowser ? 'inapp' : /CriOS/.test(ua) ? 'chrome' : /FxiOS|EdgiOS|OPiOS|DuckDuckGo|YaBrowser/.test(ua) ? 'other' : 'safari';
  const safariMajor = +((ua.match(/Version\/(\d+)/) || [])[1] || 0);
  const autoVariant = browser === 'chrome' ? 'chrome' : isIPad ? 'ipad' : (safariMajor && safariMajor < 26) ? 'ios18' : 'ios26';

  const VARIANTS = {
    ios26: { label: 'iOS 26 Safari: ••• at the bottom', pointer: 'bottom-right' },
    ios18: { label: 'iOS 18 or older: Share at the bottom', pointer: 'bottom-center' },
    ipad: { label: 'iPad Safari: Share at the top', pointer: 'top-right' },
    chrome: { label: 'Chrome on iPhone: Share at the top', pointer: 'top-right' }
  };
  const SHARE_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  const ADD_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  const icon = (h) => '<span class="ig-ic">' + h + '</span>';

  function steps(v) {
    const add = {
      screen: 'add', title: 'Tap <b>Add</b>',
      text: v === 'ios26' ? 'Leave <b>Open as Web App</b> switched on, then tap <b>Add</b> at the top right.' : 'The name says <b>Fidara</b>. Tap <b>Add</b> at the top right.'
    };
    const sheet = {
      screen: 'sheet', title: 'Tap <b>Add to Home Screen</b> ' + icon(ADD_SVG),
      text: 'Scroll down the list to find it. Not there? Tap <b>More</b> or <b>Edit Actions</b> at the bottom of the list and pick it.'
    };
    const home = { screen: 'home', title: 'Open <b>Fidara</b> from your home screen', text: 'Go to your home screen and tap the new <b>Fidara</b> icon. Your courses open there, with Charlotte’s welcome first.' };
    if (v === 'ios26') return [
      { screen: 'bar', title: 'Tap the <b>•••</b> button', text: 'It is at the <b>bottom right</b> of Safari, next to the web address.' },
      { screen: 'menu', title: 'Tap <b>Share</b> ' + icon(SHARE_SVG), text: 'It is at the top of the menu that opens.' },
      sheet, add, home];
    if (v === 'ios18') return [
      { screen: 'bar', title: 'Tap the <b>Share</b> button ' + icon(SHARE_SVG), text: 'It is in the <b>middle of the bar at the bottom</b> of Safari. Can’t see the bar? Scroll up a little and it comes back.' },
      sheet, add, home];
    return [
      { screen: 'bar', title: 'Tap the <b>Share</b> button ' + icon(SHARE_SVG), text: v === 'chrome' ? 'It is at the <b>top right</b>, inside the address bar.' : 'It is at the <b>top right</b> of Safari.' },
      sheet, add, home];
  }

  /* ---------- the little drawn phone ---------- */
  const HIT = ' ig-hit';
  function bar(v, hit) {
    if (v === 'ios26') return '<div class="ig-bar26"><span class="ig-round">‹</span><span class="ig-url">fidaratraining.com</span><span class="ig-round' + (hit ? HIT : '') + '">•••</span></div>';
    if (v === 'ios18') return '<div class="ig-bar18"><div class="ig-url ig-url18">fidaratraining.com</div><div class="ig-tools"><span>‹</span><span>›</span><span class="ig-share' + (hit ? HIT : '') + '">' + SHARE_SVG + '</span><span><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg></span><span><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg></span></div></div>';
    return '';
  }
  function topBar(v, hit) {
    if (v !== 'ipad' && v !== 'chrome') return '';
    return '<div class="ig-top"><span class="ig-url">fidaratraining.com</span><span class="ig-share' + (hit ? HIT : '') + '">' + SHARE_SVG + '</span></div>';
  }
  function page() {
    return '<div class="ig-page"><div class="ig-pg-head"><span><svg width="10" height="10" viewBox="0 0 64 64" fill="#FFC93C" aria-hidden="true"><ellipse cx="14" cy="26" rx="7" ry="9"/><ellipse cx="27" cy="14" rx="7" ry="10"/><ellipse cx="42" cy="14" rx="7" ry="10"/><ellipse cx="53" cy="27" rx="7" ry="9"/><path d="M32 30c-9 0-17 9-17 17 0 6 5 9 10 8 4-1 5-2 7-2s3 1 7 2c5 1 10-2 10-8 0-8-8-17-17-17z"/></svg></span> Fidara</div><div class="ig-pg-line w80"></div><div class="ig-pg-line w60"></div><div class="ig-pg-card"></div><div class="ig-pg-line w70"></div></div>';
  }
  function screen(kind, v, iconUrl) {
    let h = '<div class="ig-status"><span>9:41</span><span>●●● ▮</span></div>';
    if (kind === 'home') {
      h += '<div class="ig-home">';
      for (let i = 0; i < 11; i++) h += '<span class="ig-app" style="--h:' + (i * 33) + '"></span>';
      h += '<span class="ig-app ig-fidara' + HIT + '"><img src="' + iconUrl + '" alt=""></span><span class="ig-lbl">Fidara</span></div>';
      return h;
    }
    if (kind === 'add') {
      return h + '<div class="ig-add"><div class="ig-add-top"><span>Cancel</span><b>Add to Home Screen</b><span class="ig-addbtn' + HIT + '">Add</span></div>' +
        '<div class="ig-add-row"><img src="' + iconUrl + '" alt=""><div><div class="ig-add-name">Fidara</div><div class="ig-add-url">fidaratraining.com</div></div></div>' +
        (v === 'ios26' ? '<div class="ig-add-toggle"><span>Open as Web App</span><span class="ig-switch"></span></div>' : '') + '</div>';
    }
    h += topBar(v, kind === 'bar') + page() + bar(v, kind === 'bar');
    if (kind === 'menu') h += '<div class="ig-dim"></div><div class="ig-menu"><div class="ig-mi' + HIT + '">' + SHARE_SVG + ' Share</div><div class="ig-mi"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z"/></svg> Add to Favorites</div><div class="ig-mi"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/></svg> Add Bookmark</div><div class="ig-mi"><svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg> Find on Page</div></div>';
    if (kind === 'sheet') h += '<div class="ig-dim"></div><div class="ig-sheet"><div class="ig-sh-head"><img src="' + iconUrl + '" alt=""><div><b>Fidara Puppy Training</b><small>fidaratraining.com</small></div></div>' +
      '<div class="ig-sh-apps"><span style="--h:120"></span><span style="--h:210"></span><span style="--h:40"></span><span style="--h:280"></span></div>' +
      '<div class="ig-sh-list"><div class="ig-sh-scroll"><div>Copy</div><div>Add to Reading List</div><div>Add Bookmark</div><div>Add to Favorites</div><div class="ig-sh-target' + HIT + '">Add to Home Screen <span>' + ADD_SVG + '</span></div><div>Markup</div></div></div></div>';
    return h;
  }

  /* ---------- styles (scoped with ig-) ---------- */
  const CSS = `
.ig{text-align:left;margin-top:2px}
.ig-stage{display:grid;grid-template-columns:170px 1fr;gap:22px;align-items:center;background:var(--mint);border-radius:20px;padding:20px}
@media (max-width:560px){.ig-stage{grid-template-columns:1fr;gap:16px;justify-items:center;text-align:center;padding:18px 16px 20px}.ig-stage .ig-phone{width:min(172px,46vw)}}
.ig-phone{width:100%;aspect-ratio:9/18.5;background:#111;border-radius:26px;padding:6px;box-shadow:0 14px 30px -12px rgba(15,51,37,.5);position:relative}
.ig-screen{position:relative;width:100%;height:100%;border-radius:21px;overflow:hidden;background:#F4F6F5;font-family:-apple-system,system-ui,sans-serif;font-size:9px;color:#111;animation:igIn .35s ease}
@keyframes igIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}
.ig-status{display:flex;justify-content:space-between;padding:6px 12px 2px;font-weight:700;font-size:8px}
.ig-page{padding:6px 9px}
.ig-pg-head{background:#0F3325;color:#FFC93C;border-radius:8px;padding:8px;font-weight:800;font-size:11px;margin-bottom:7px}
.ig-pg-line{height:6px;border-radius:4px;background:#D9E2DC;margin:5px 0}.w80{width:80%}.w60{width:60%}.w70{width:70%}
.ig-pg-card{height:58px;border-radius:8px;background:#E3ECE6;margin:7px 0}
.ig-bar26{position:absolute;left:6px;right:6px;bottom:10px;display:flex;align-items:center;gap:5px}
.ig-round{width:24px;height:24px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 2px 8px rgba(0,0,0,.18);display:grid;place-items:center;font-weight:800;font-size:9px;flex:none}
.ig-url{flex:1;background:rgba(255,255,255,.95);border-radius:14px;padding:6px 8px;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.15);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ig-bar18{position:absolute;left:0;right:0;bottom:0;background:#F7F7F7;border-top:1px solid #ddd;padding:5px 6px 9px}
.ig-url18{box-shadow:none;background:#E6E6E9;margin-bottom:5px}
.ig-tools{display:flex;justify-content:space-around;align-items:center;font-size:11px;color:#0A7AFF}
.ig-share{display:inline-grid;place-items:center;font-size:13px;color:#0A7AFF;border-radius:6px;padding:1px}
.ig-top{display:flex;gap:5px;align-items:center;padding:3px 7px 6px;background:#F7F7F7;border-bottom:1px solid #ddd}
.ig-top .ig-url{box-shadow:none;background:#E6E6E9}
.ig-dim{position:absolute;inset:0;background:rgba(0,0,0,.28);animation:igIn .3s}
.ig-menu{position:absolute;right:8px;bottom:44px;width:72%;background:rgba(250,250,250,.98);border-radius:12px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.3);animation:igUp .35s ease}
.ig-mi{display:flex;align-items:center;gap:6px;padding:7px 9px;border-bottom:1px solid #eee}
.ig-sheet{position:absolute;left:0;right:0;bottom:0;height:80%;background:#F2F2F7;border-radius:14px 14px 0 0;animation:igUp .4s ease;padding:8px}
@keyframes igUp{from{transform:translateY(40%);opacity:0}to{transform:none;opacity:1}}
.ig-sh-head{display:flex;gap:6px;align-items:center;margin-bottom:6px}.ig-sh-head img{width:22px;height:22px;border-radius:6px}
.ig-sh-head b{display:block;font-size:8.5px}.ig-sh-head small{color:#888;font-size:7.5px}
.ig-sh-apps{display:flex;gap:7px;margin-bottom:6px}.ig-sh-apps span{width:20px;height:20px;border-radius:50%;background:hsl(var(--h),55%,60%)}
.ig-sh-list{background:#fff;border-radius:9px;height:calc(100% - 64px);overflow:hidden}
.ig-sh-scroll{animation:igScroll 3.2s ease-in-out infinite alternate}
.ig-sh-scroll div{padding:6px 8px;border-bottom:1px solid #eee;display:flex;justify-content:space-between}
.ig-sh-scroll .ig-sh-target{background:#FFF1C2;font-weight:700;outline:none;animation:none}
.ig-sh-scroll .ig-sh-target::after{right:6px;bottom:-12px}
@keyframes igScroll{0%,20%{transform:translateY(0)}70%,100%{transform:translateY(-26px)}}
.ig-add{position:absolute;inset:14px 0 0;background:#F2F2F7;border-radius:12px 12px 0 0;animation:igUp .4s;padding:0 8px}
.ig-add-top{display:grid;grid-template-columns:auto 1fr auto;gap:4px;align-items:center;padding:9px 2px;color:#0A7AFF}.ig-add-top b{color:#111;font-size:7.5px;text-align:center;white-space:nowrap}
.ig-addbtn{font-weight:800;border-radius:6px;padding:1px 3px}
.ig-add-row{display:flex;gap:8px;align-items:center;background:#fff;border-radius:9px;padding:8px}
.ig-add-row img{width:34px;height:34px;border-radius:8px}.ig-add-name{font-weight:700;font-size:10px}.ig-add-url{color:#888;font-size:7.5px}
.ig-add-toggle{display:flex;justify-content:space-between;align-items:center;background:#fff;border-radius:9px;padding:8px;margin-top:8px}
.ig-switch{width:24px;height:14px;border-radius:9px;background:#34C759;position:relative}.ig-switch::after{content:"";position:absolute;right:2px;top:2px;width:10px;height:10px;border-radius:50%;background:#fff}
.ig-home{position:absolute;inset:18px 0 0;background:linear-gradient(160deg,#3A7BD5,#8E54E9 60%,#F7797D);display:grid;grid-template-columns:repeat(4,1fr);gap:10px 6px;padding:14px 10px;align-content:start}
.ig-app{aspect-ratio:1;border-radius:9px;background:hsl(var(--h),45%,78%)}
.ig-fidara{overflow:visible;background:none}.ig-fidara img{width:100%;height:100%;border-radius:9px;display:block}
.ig-lbl{grid-column:4;margin-top:-8px;text-align:center;color:#fff;font-size:7.5px;font-weight:700;position:relative;z-index:3}
.ig-hit{position:relative;z-index:2;outline:2.5px solid #FFC93C;outline-offset:2px;animation:igPulse 1.3s ease-in-out infinite}
.ig-hit::after{content:"";position:absolute;left:50%;top:50%;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:rgba(15,51,37,.28);border:2px solid #0F3325;animation:igTap 1.3s ease-out infinite;pointer-events:none}
.ig-mi.ig-hit{outline:none;background:#FFF1C2;animation:none}.ig-mi.ig-hit::after{left:auto;right:16px}
@keyframes igPulse{0%,100%{box-shadow:0 0 0 0 rgba(255,201,60,.9)}60%{box-shadow:0 0 0 9px rgba(255,201,60,0)}}
@keyframes igTap{0%{transform:scale(.55);opacity:1}80%,100%{transform:scale(1.5);opacity:0}}
.ig-cap{max-width:34ch}
.ig-cap .ig-n{font-size:14px;font-weight:700;color:var(--leaf);font-family:'Poppins',sans-serif}
.ig-cap h4{font-family:'Poppins',sans-serif;font-size:20px;line-height:1.25;margin:2px 0 6px;color:var(--deep)}
.ig-cap p{margin:0;font-size:15px;line-height:1.45;color:var(--ink)}
.ig-ic{display:inline-grid;place-items:center;width:1.5em;height:1.5em;border-radius:7px;background:var(--mint);color:#0A7AFF;vertical-align:-4px;font-size:15px}
.ig-dots{display:flex;justify-content:center;margin:8px 0 6px}
.ig-dots button{width:28px;height:32px;border:0;padding:0;background:none;cursor:pointer;display:grid;place-items:center}
.ig-dots button::before{content:"";width:9px;height:9px;border-radius:50%;background:#C3CEC6;transition:width .2s}
.ig-dots button[aria-current=true]::before{width:22px;border-radius:6px;background:var(--forest)}
.ig-nav{display:flex;gap:10px}
.ig-nav button{flex:1;min-height:54px;border-radius:999px;font-weight:700;font-family:'Poppins',sans-serif;font-size:16.5px;cursor:pointer;border:2px solid var(--forest)}
.ig-back{background:#fff;color:var(--forest);flex:0 0 104px!important}
.ig-next{background:var(--forest);color:#fff}
.ig-next.done{background:var(--sun);border-color:var(--sun);color:var(--deep)}
.ig-alt{margin-top:14px}
.ig-alt label{display:block;font-size:14px;font-weight:600;color:var(--muted);margin-bottom:6px}
.ig-alt select{display:block;width:100%;min-height:46px;font-size:15px;padding:8px 36px 8px 12px;border-radius:12px;border:2px solid var(--field,#C9D2C6);background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%231F5C45' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 12px center;-webkit-appearance:none;appearance:none;color:var(--ink);text-overflow:ellipsis}
.ig-warn{background:#FFF7E6;border:2px solid #F5B942;border-radius:16px;padding:14px;margin-bottom:12px;color:#5E3800;font-size:14.5px}
.ig-warn .ig-wt{display:block;font-family:'Poppins',sans-serif;font-size:16px;margin-bottom:4px}
.ig-warn button{margin-top:10px;width:100%;min-height:50px;border-radius:999px;border:0;background:var(--forest);color:#fff;font-weight:800;font-size:15px;cursor:pointer}
.ig-pointer{position:fixed;z-index:60;pointer-events:none;display:flex;flex-direction:column;align-items:center;gap:2px;font-family:'Poppins',sans-serif;font-weight:800;font-size:14px;color:var(--deep)}
.ig-pointer span{background:var(--sun);border-radius:12px;padding:6px 10px;box-shadow:0 8px 20px -6px rgba(0,0,0,.4)}
.ig-pointer i{font-style:normal;font-size:34px;line-height:1;animation:igBounce .9s ease-in-out infinite;filter:drop-shadow(0 3px 3px rgba(0,0,0,.3))}
.ig-pointer.bottom-center{left:50%;transform:translateX(-50%);bottom:calc(8px + env(safe-area-inset-bottom,0px))}
.ig-pointer.bottom-right{right:10px;bottom:calc(8px + env(safe-area-inset-bottom,0px));align-items:flex-end}
.ig-pointer.top-right{right:10px;top:8px;flex-direction:column-reverse;align-items:flex-end}
.ig-pointer.top-right i{transform:rotate(180deg);animation-name:igBounceUp}
@keyframes igBounce{0%,100%{transform:translateY(0)}50%{transform:translateY(8px)}}
@keyframes igBounceUp{0%,100%{transform:rotate(180deg) translateY(0)}50%{transform:rotate(180deg) translateY(8px)}}
@media (prefers-reduced-motion:reduce){.ig *{animation:none!important}.ig-pointer i{animation:none!important}}`;

  function mount(box, opts) {
    opts = opts || {};
    if (!document.getElementById('igCss')) { const st = document.createElement('style'); st.id = 'igCss'; st.textContent = CSS; document.head.appendChild(st); }
    const iconUrl = '/icons/icon-192.png';
    let variant = autoVariant, i = 0, list = steps(variant), leftAt = 0;
    let pointer = null;

    const root = document.createElement('div'); root.className = 'ig';
    box.innerHTML = ''; box.appendChild(root);

    function warnHtml() {
      if (browser === 'inapp') return '<div class="ig-warn"><b class="ig-wt">Open this page in Safari first</b>You are inside another app’s browser, which cannot add Fidara to your home screen. Tap the <b>•••</b> or <b>compass</b> button of this app and choose <b>Open in Safari</b> (or Open in browser). Or copy the link and paste it into Safari.<button type="button" data-copy>Copy my Fidara link</button></div>';
      if (browser === 'other') return '<div class="ig-warn"><b class="ig-wt">Best in Safari</b>This browser may not offer “Add to Home Screen”. Copy the link, open <b>Safari</b>, paste it in the address bar, and follow the steps there.<button type="button" data-copy>Copy my Fidara link</button></div>';
      return '';
    }
    function render() {
      list = steps(variant); if (i >= list.length) i = list.length - 1;
      const s = list[i], last = i === list.length - 1;
      if (browser === 'inapp') { root.innerHTML = warnHtml(); const c = root.querySelector('[data-copy]'); if (c) c.onclick = () => copy(c); return paintPointer(); } // steps only work once in Safari
      root.innerHTML = warnHtml() +
        '<div class="ig-stage"><div class="ig-phone" aria-hidden="true"><div class="ig-screen">' + screen(s.screen, variant, iconUrl) + '</div></div>' +
        '<div class="ig-cap" aria-live="polite"><div class="ig-n">Step ' + (i + 1) + ' of ' + list.length + (browser === 'chrome' ? ' in Chrome' : '') + '</div><h4>' + s.title + '</h4><p>' + s.text + '</p></div></div>' +
        '<div class="ig-dots">' + list.map((x, k) => '<button type="button" aria-label="Step ' + (k + 1) + '"' + (k === i ? ' aria-current="true"' : '') + ' data-step="' + k + '"></button>').join('') + '</div>' +
        '<div class="ig-nav">' + (i ? '<button type="button" class="ig-back">‹ Back</button>' : '') +
        '<button type="button" class="ig-next' + (last ? ' done' : '') + '">' + (last ? 'I added Fidara' : 'Next step') + '</button></div>' +
        '<div class="ig-alt"><label for="igVariant">Screen looks different? Pick yours:</label><select id="igVariant">' +
        Object.keys(VARIANTS).map((k) => '<option value="' + k + '"' + (k === variant ? ' selected' : '') + '>' + VARIANTS[k].label + '</option>').join('') + '</select></div>';
      root.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => { i = +b.dataset.step; render(); }; });
      const back = root.querySelector('.ig-back'); if (back) back.onclick = () => { i--; render(); };
      root.querySelector('.ig-next').onclick = () => { if (last) { if (opts.onAdded) opts.onAdded(); } else { i++; render(); } };
      root.querySelector('select').onchange = (e) => { variant = e.target.value; i = 0; render(); };
      const cp = root.querySelector('[data-copy]'); if (cp) cp.onclick = () => copy(cp);
      paintPointer();
    }
    async function copy(btn) {
      const url = (opts.copyUrl && opts.copyUrl()) || location.href;
      try { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied. Now open Safari and paste it'; }
      catch (e) { window.prompt('Copy this link, then open Safari and paste it:', url); }
    }
    // Bouncing arrow at the real Safari button (only on a real iPhone/iPad, only for step 1, only while the guide is showing).
    function paintPointer() {
      const want = isIOS && (browser === 'safari' || browser === 'chrome') && i === 0 && !box.hidden && !box.closest('[hidden]');
      if (!want) { if (pointer) { pointer.remove(); pointer = null; } return; }
      const pos = VARIANTS[variant].pointer;
      if (!pointer) { pointer = document.createElement('div'); document.body.appendChild(pointer); }
      pointer.className = 'ig-pointer ' + pos;
      pointer.innerHTML = '<span>' + (variant === 'ios26' ? 'Tap ••• here' : 'Tap Share here') + '</span><i><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#0F3325" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v15"/><path d="m5 13 7 7 7-7"/></svg></i>';
    }
    // Back from the share sheet / home screen: jump to the last step ("open Fidara from your home screen").
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { leftAt = Date.now(); return; }
      if (leftAt && Date.now() - leftAt > 1500 && i >= 1 && i < list.length - 1) { i = list.length - 1; render(); }
    });
    render();
    return { refresh: paintPointer };
  }
  window.FidaraIosGuide = { mount, isIOS, browser, variant: autoVariant };
})();
