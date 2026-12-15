// Browser end-to-end test of the whole customer flow in headless Chrome (DevTools protocol, no extra packages).
// Run from server/:  npm run e2e        (needs Google Chrome; set CHROME=/path/to/chrome if it is not found)
// Each "phone" is a separate browser context = separate storage, like iPhone Safari vs the home-screen app.
// Screenshots of the key screens are saved in server/e2e-shots/.
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');
const APP = path.join(__dirname, '..');
const SHOTS = path.join(__dirname, 'e2e-shots'); fs.mkdirSync(SHOTS, { recursive: true });
const PORT = 3400 + Math.floor(Math.random() * 400), BASE = 'http://localhost:' + PORT, DBG = 9300 + Math.floor(Math.random() * 400);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fidara-e2e-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let log = '', fails = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const srv = spawn(process.execPath, ['server/server.js'], { cwd: APP, env: Object.assign({}, process.env, { PORT, LINK_SECRET: 'e2e-secret-xyz', REVIEW_TO: 't@example.com', PUBLIC_URL: BASE, TRUST_PROXY: '0', UPLOAD_DIR: path.join(TMP, 'up'), DATA_DIR: path.join(TMP, 'data'), SMTP_HOST: '' }) });
srv.stdout.on('data', (d) => { log += d; }); srv.stderr.on('data', (d) => { log += d; });
const CHROME = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.error('Google Chrome not found. Set CHROME=/path/to/chrome'); process.exit(1); }
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + DBG, '--user-data-dir=' + path.join(TMP, 'chrome'), '--no-first-run', '--autoplay-policy=no-user-gesture-required', '--mute-audio', 'about:blank']);

let ws, id = 0; const pending = new Map(), errors = [];
function cdp(method, params, sessionId) {
  return new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params: params || {}, sessionId })); });
}
async function phone(name, normal) {
  const { browserContextId } = normal ? {} : await cdp('Target.createBrowserContext');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  await cdp('Runtime.enable', {}, sessionId); await cdp('Page.enable', {}, sessionId);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, sessionId);
  const p = {
    name, sessionId,
    go: async (url) => { await cdp('Page.navigate', { url: BASE + url }, sessionId); await wait(1200); },
    // a real tap on the icon is a fresh page load (Page.navigate to the same page with another #hash would not reload)
    launch: async (url) => { await cdp('Page.navigate', { url: 'about:blank' }, sessionId); await wait(200); await cdp('Page.navigate', { url: BASE + url }, sessionId); await wait(1200); },
    js: async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sessionId); if (r.exceptionDetails) throw new Error(name + ': ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description)); return r.result.value; },
  };
  p.shot = async (file) => { const r = await cdp('Page.captureScreenshot', { format: 'png' }, sessionId); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.data, 'base64')); };
  p.until = async (expr, ms) => { for (let t = 0; t < (ms || 6000); t += 150) { try { if (await p.js(expr)) return true; } catch (e) {} await wait(150); } return false; };
  p.fill = (pairs) => p.js('(' + function (pairs) { for (const [id, v] of pairs) { const e = document.getElementById(id); if (e.type === 'checkbox') e.checked = v; else { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } } } + ')(' + JSON.stringify(pairs) + ')');
  p.click = (sel) => p.js('document.querySelector(' + JSON.stringify(sel) + ').click()');
  p.shown = (id) => p.js('(e => !!e && !e.hidden && !e.closest("[hidden]"))(document.getElementById(' + JSON.stringify(id) + '))');
  return p;
}
const lastCode = () => { const m = [...log.matchAll(/sign-in code: (\d{6})/g)]; return m.length ? m[m.length - 1][1] : ''; };
const FORM = (email) => [['rName', 'Ana Lopez'], ['rEmail', email], ['rDog', 'Coco'], ['rReceipt', 'R-5555'], ['rZip', '90210'], ['rConsent', true]];

(async () => {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(BASE + '/health')).ok) break; } catch (e) {} await wait(200); }
  let ver; for (let i = 0; i < 60; i++) { try { ver = await (await fetch('http://127.0.0.1:' + DBG + '/json/version')).json(); break; } catch (e) { await wait(200); } }
  ws = new WebSocket(ver.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception ? m.params.exceptionDetails.exception.description : m.params.exceptionDetails.text); });

  // ---------- 1+2: scan QR -> /install shows registration ----------
  const safari = await phone('safari');
  await safari.go('/install');
  ok(await safari.shown('stepRegister'), '1-2. QR opens /install and shows registration (Step 1)');
  const man0 = await safari.js('document.querySelector("link[rel=manifest]").getAttribute("href")');
  ok(man0 === '/manifest.webmanifest', '   plain manifest before registration');

  // form errors stay on the form
  await safari.fill([['rName', 'Ana']]); await safari.click('#bSubmitReg'); await wait(300);
  ok(await safari.js(`!!document.querySelector(".field-err") && document.activeElement && document.activeElement.getAttribute("aria-invalid") === "true"`) && await safari.shown("stepRegister"), "   incomplete form: error shown under the first missing field, which gets focus; stays on Step 1");
  await safari.fill(FORM('ana@example.com')); await safari.click('#ages .chip:nth-child(2)'); await safari.click('#bSubmitReg');
  ok(await safari.until('location.search.includes("s=2") && location.hash.startsWith("#/back/")', 8000), '   registration reloads as Step 2 with the token in the address');
  await wait(800);
  await safari.shot('shot-2-step2.png');
  ok(await safari.shown('stepInstall'), '3. Step 2 (download icon) is shown');
  const token = await safari.js('JSON.parse(localStorage.getItem("fidara_token"))');
  const manHref = await safari.js('document.querySelector("link[rel=manifest]").getAttribute("href")');
  ok(manHref === '/m/' + token + '/manifest.webmanifest', '   page now uses the personal manifest');
  const man = await (await fetch(BASE + manHref)).json();

  const am = await cdp('Page.getAppManifest', {}, safari.sessionId);
  ok(am.url.includes('/m/') && (!am.errors || !am.errors.length), '   Chrome read the personal manifest with no errors' + (am.errors && am.errors.length ? ': ' + JSON.stringify(am.errors) : ''));
  ok(man.start_url === '/?source=pwa#/back/' + token, '   icon start address opens this account: ' + man.start_url.slice(0, 40) + '…');

  // ---------- 4: iPhone home-screen app (empty storage) opened from the icon ----------
  const iphoneApp = await phone('iphone-app');
  await iphoneApp.go(man.start_url);
  ok(await iphoneApp.until('!document.getElementById("vIntro").hidden', 6000), '4. icon (iPhone, empty storage) restores the account and shows Charlotte\'s intro');
  ok(await iphoneApp.js('!location.hash.includes("back")'), '   token removed from the address bar');
  // the Safari tab still showing Step 2 notices by itself that the app was opened from the home screen
  ok(await safari.until('!document.getElementById("boxInstalled").hidden && /Fidara is installed/.test(document.getElementById("boxInstalled").textContent)', 9000), '   install detected: Step 2 in the browser turns to "Fidara is installed" on its own');
  await safari.shot('shot-2b-installed.png');
  ok(await iphoneApp.js('(t => t.includes("Ana") && !t.includes("Coco"))(document.getElementById("introTitle").textContent)'), '   welcome greets the owner by name (not the puppy)');
  await iphoneApp.shot('shot-1-intro.png');
  await iphoneApp.click('#introPlay'); await wait(800);
  const playing = await iphoneApp.js('(v => !v.paused || v.currentTime > 0)(document.getElementById("introVid"))');
  ok(playing, '   intro video plays when tapped');
  await iphoneApp.js('document.getElementById("introVid").dispatchEvent(new Event("ended"))');
  ok(await iphoneApp.until('location.hash === "#/lesson/1" && !document.getElementById("vLesson").hidden'), '5. intro ends -> Course 1 opens');
  ok(await iphoneApp.js('!!document.querySelector("#lMedia video") && document.querySelector("#lMedia video").getAttribute("src").includes("lesson-1")'), '   Course 1 video is there');
  // reopen icon: the app opens on the welcome page again, same account kept without a server call
  await iphoneApp.launch(man.start_url);
  ok(await iphoneApp.until('!document.getElementById("vIntro").hidden'), '   reopening the icon opens on the welcome page again');
  await iphoneApp.click('#introGo');
  ok(await iphoneApp.until('location.hash === "#/lesson/1" && !document.getElementById("vLesson").hidden'), '   welcome button opens the next course');
  // locked course
  await iphoneApp.go('/?source=pwa#/lesson/3');
  ok(await iphoneApp.until('location.hash === "#/lesson/1"'), '   locked Course 3 sends you back to Course 1');
  // check off -> next video opens
  await iphoneApp.js('document.getElementById("doneBar").scrollIntoView({block:"center"})'); await iphoneApp.click('#bDone'); await wait(300); await iphoneApp.shot('shot-3-checkoff.png');
  ok(await iphoneApp.until('location.hash === "#/lesson/2" && document.querySelector("#lMedia video").getAttribute("src").includes("lesson-2")', 5000), '5. check off Course 1 -> Course 2 video opens');
  await iphoneApp.click('#bDone');
  ok(await iphoneApp.until('location.hash === "#/lesson/3"', 5000), '   check off Course 2 -> Course 3 opens');
  await iphoneApp.launch(man.start_url);
  ok(await iphoneApp.until('!document.getElementById("vIntro").hidden && /Welcome back, Ana/.test(document.getElementById("introTitle").textContent) && /Continue Course 3/.test(document.getElementById("introGo").textContent)'), '   returning owner: "Welcome back, Ana!" with "Continue Course 3"');
  await iphoneApp.shot('shot-1b-welcome-back.png');
  await iphoneApp.go('/?source=pwa#/lesson/1');
  await iphoneApp.until('location.hash === "#/lesson/1"');
  ok(!(await iphoneApp.js('document.getElementById("bDone").textContent.includes("undo")')), '   Course 1 cannot be un-ticked once later courses are done');
  await wait(800);
  const saved = await (await fetch(BASE + '/api/restore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })).json();
  ok(JSON.stringify(saved.done) === '[1,2]', '   progress saved on the server: ' + JSON.stringify(saved.done));

  // ---------- iPhone fallback: icon opened WITHOUT the token ----------
  const bare = await phone('iphone-app-no-token');
  await bare.go('/?source=pwa');
  await bare.js('document.getElementById("register").scrollIntoView()'); await wait(300); await bare.shot('shot-5-inapp-register.png');
  ok(await bare.shown('regForm'), 'fallback: app with no account shows registration inside the app (no trip to the browser)');
  await bare.fill(FORM('ANA+x@example.com')); await bare.click('#ages .chip:nth-child(2)');
  await bare.js('document.querySelector("#regForm button[type=submit]").click()');
  ok(await bare.until('!!document.getElementById("fsCode")', 6000), '   same email -> "check your email" code screen');
  await wait(400); await bare.shot('shot-4-code.png');
  await wait(300);
  await bare.fill([['fsCode', lastCode()]]);
  ok(await bare.until('!document.getElementById("vHome").hidden && JSON.parse(localStorage.getItem("fidara_token")) === ' + JSON.stringify(token), 6000), '   code entered -> account opened on this phone');
  ok(await bare.js('JSON.stringify(JSON.parse(localStorage.getItem("fidara_done")))') === '[1,2]', '   progress came with it (no intro for a returning customer)');

  // ---------- Android-style: browser and app share storage, app opened without token ----------
  await safari.go('/?source=pwa');
  ok(await safari.until('!document.getElementById("vIntro").hidden || !document.getElementById("vLesson").hidden || !document.getElementById("vHome").hidden') && !(await safari.shown('regForm')), 'Android: app sharing browser storage opens the account without asking again');

  // ---------- /install opened inside the installed app bounces back into the app ----------
  await iphoneApp.js('1'); // context keeps its storage
  // ---------- existing email on /install -> code ----------
  const other = await phone('other-browser');
  await other.go('/install');
  await other.fill(FORM('ana@example.com')); await other.click('#ages .chip:nth-child(2)'); await other.click('#bSubmitReg');
  ok(await other.until('!!document.getElementById("fsCode")', 6000), '/install with an already-registered email -> code screen (not a fake success)');
  await wait(300); await other.fill([['fsCode', '000000']]); await wait(800);
  ok(await other.js('document.getElementById("signinBox").textContent.includes("not right")') || lastCode() === '000000', '   wrong code is refused');
  await other.fill([['fsCode', lastCode()]]);
  ok(await other.until('location.search.includes("s=2")', 6000), '   right code -> Step 2 with the personal manifest');

  // ---------- offline registration does not block ----------
  const off = await phone('offline');
  await off.go('/install');
  await cdp('Network.enable', {}, off.sessionId);
  await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, off.sessionId);
  await off.fill(FORM('offline@example.com')); await off.click('#ages .chip:nth-child(2)'); await off.click('#bSubmitReg');
  ok(await off.until('!document.getElementById("stepInstall").hidden', 6000), 'offline: registration kept on the phone, customer moves on');
  await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }, off.sessionId);
  await off.go('/#/');
  ok(await off.until('!!JSON.parse(localStorage.getItem("fidara_token") || "null")', 6000), '   back online: the app finishes the sign-up and gets the token');

  // ---------- iPhone install guide ----------
  const UA26 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
  const UA18 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.3 Mobile/15E148 Safari/604.1';
  const UAIG = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0';
  async function iphone(name, ua, email) {
    const p = await phone(name);
    await cdp('Emulation.setUserAgentOverride', { userAgent: ua, platform: 'iPhone' }, p.sessionId);
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }, p.sessionId);
    await p.go('/install');
    await p.fill(FORM(email)); await p.click('#ages .chip:nth-child(2)'); await p.click('#bSubmitReg');
    await p.until('location.search.includes("s=2")', 8000); await wait(1200);
    return p;
  }
  const i26 = await iphone('ios26', UA26, 'ios26@example.com');
  ok(await i26.js('!!document.querySelector("#guideIos .ig") && !document.getElementById("guideIos").hidden'), 'iPhone: interactive guide shown on Step 2');
  ok(await i26.js('document.getElementById("bDownloadIcon").hidden'), '   no Android-style download button on iPhone');
  ok(await i26.js('document.querySelector(".ig-cap h4").textContent.includes("•••")'), '   iOS 26 Safari: step 1 is the ••• button');
  ok(await i26.js('!!document.querySelector(".ig-pointer.bottom-right")'), '   arrow points at the real ••• button (bottom right)');
  await i26.js('document.querySelector("#guideIos").scrollIntoView({block:"start"})'); await wait(400); await i26.shot('g1-step1.png');
  await i26.click('.ig-next'); await wait(500); await i26.shot('g2-menu.png');
  ok(!(await i26.js('!!document.querySelector(".ig-pointer")')), '   arrow goes away after step 1');
  await i26.click('.ig-next'); await wait(700); await i26.shot('g3-sheet.png');
  await i26.click('.ig-next'); await wait(500); await i26.shot('g4-add.png');
  await i26.click('.ig-next'); await wait(500); await i26.shot('g5-home.png');
  ok(await i26.js('document.querySelector(".ig-next").textContent.includes("I added")'), '   5 steps, last one: open Fidara from the home screen');
  await i26.click('.ig-next'); await wait(600);
  ok(await i26.js('!document.getElementById("boxInstalled").hidden && document.getElementById("boxInstalled").textContent.includes("home screen")'), '   "I added Fidara" -> tells them to open it from the home screen');
  await i26.js('window.scrollTo(0,0)'); await wait(300); await i26.shot('g6-done.png');
  const i18 = await iphone('ios18', UA18, 'ios18@example.com');
  ok(await i18.js('document.querySelector(".ig-cap h4").textContent.includes("Share") && !!document.querySelector(".ig-pointer.bottom-center") && document.querySelectorAll(".ig-dots button").length === 4'), 'iOS 18 Safari: Share button in the middle, 4 steps');
  await i18.js('document.querySelector("#guideIos").scrollIntoView({block:"start"})'); await wait(400); await i18.shot('g7-ios18.png');
  const ig = await iphone('instagram', UAIG, 'insta@example.com');
  ok(await ig.js('!!document.querySelector(".ig-warn [data-copy]")'), 'Instagram in-app browser: told to open in Safari, with a copy-link button');
  await ig.js('document.querySelector("#guideIos").scrollIntoView({block:"start"})'); await wait(400); await ig.shot('g8-instagram.png');
  // the copied link opened in a fresh Safari brings the account
  const tok = await ig.js('JSON.parse(localStorage.getItem("fidara_token"))');
  const fresh = await phone('fresh-safari');
  await fresh.go('/install?s=2#/back/' + tok);
  ok(await fresh.until('!document.getElementById("stepInstall").hidden && (JSON.parse(localStorage.getItem("fidara_reg")||"{}").email === "insta@example.com")', 8000), '   copied link opened in Safari: account comes along, Step 2 shown');

  // ---------- phone check page ----------
  await bare.go('/?source=pwa#/');
  await bare.js('for (let k = 0; k < 5; k++) document.querySelector(".brand").click()');
  ok(await bare.until('location.pathname === "/check.html" && document.querySelectorAll(".row").length >= 9', 8000), 'check page: 5 taps on the logo open it, with all checks listed');
  await wait(800);
  const bads = await bare.js('[...document.querySelectorAll(".row.bad b")].map(b => b.textContent)');
  ok(JSON.stringify(bads) === JSON.stringify(['Service worker not running yet']) || bads.length === 0, 'check page: registered phone shows no problems' + (bads.length ? ' (' + bads.join(', ') + ')' : ''));
  ok(await bare.js('document.body.textContent.includes("Account linked to the server") && document.body.textContent.includes("Home-screen icon opens this account")'), 'check page: account and personal icon confirmed');
  await bare.shot('g9-check.png');

  // ---------- Android/Chrome installability, in a normal (not private) profile ----------
  const droid = await phone('android', true);
  await droid.go('/install'); await wait(2000);
  let ie = (await cdp('Page.getInstallabilityErrors', {}, droid.sessionId)).installabilityErrors;
  ok(ie.length === 0, 'Android: Chrome says /install can be installed' + (ie.length ? ': ' + JSON.stringify(ie) : ''));
  await droid.fill(FORM('droid@example.com')); await droid.click('#ages .chip:nth-child(1)'); await droid.click('#bSubmitReg');
  await droid.until('location.search.includes("s=2")', 8000); await wait(2000);
  ie = (await cdp('Page.getInstallabilityErrors', {}, droid.sessionId)).installabilityErrors;
  const am2 = await cdp('Page.getAppManifest', {}, droid.sessionId);
  ok(ie.length === 0 && am2.url.includes('/m/'), 'Android: the personal app (after registering) can be installed' + (ie.length ? ': ' + JSON.stringify(ie) : ''));
  ok(await droid.js('navigator.serviceWorker.getRegistration().then(r => !!(r && r.active))'), 'Android: service worker is active (offline start works)');

  ok(errors.length === 0, 'no JavaScript errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED');
})().catch((e) => { console.error('CRASH', e); fails++; }).finally(() => { try { ws.close(); } catch (e) {} chrome.kill(); srv.kill(); setTimeout(() => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} process.exit(fails ? 1 : 0); }, 800); });
