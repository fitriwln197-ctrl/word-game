// Dev-only screenshot + play-test tool (NOT shipped in game/): serves game/, plays a full
// round with real mouse clicks over CDP, collects console errors, and captures the staged
// screenshots from shots.json. Usage: node scripts/cdp.mjs
// Chrome needs the dev-only WebGL policy file beside this script (Hatch hardening switch),
// and localhost navigation goes through a file:// redirector (Local Network Access).
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('..', import.meta.url));
const port = 8080;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];

function redirectorFor(url, tag) {
  const path = join('/tmp', `fusewords-redirect-${tag}.html`);
  writeFileSync(path, `<!doctype html><meta charset="utf-8"><script>location.replace(${JSON.stringify(url)});</script>\n`);
  return `file://${path}`;
}

async function getJson(url) {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error(`DevTools did not answer at ${url}`);
}

const server = spawn(process.execPath, ['serve.ts', '--port', String(port)], { cwd: here, stdio: 'ignore' });
const policyPath = join(here, 'scripts', 'webgl-policy.txt');
const policySha = createHash('sha256').update(readFileSync(policyPath)).digest('hex');
const chrome = spawn('/opt/meta-chromium/chrome', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--no-proxy-server',
  '--window-size=1280,720', '--remote-debugging-port=9222',
  '--user-data-dir=/tmp/fusewords-chrome',
  `--hatch-webgl-allowed-domains-file=${policyPath}`,
  `--hatch-webgl-allowed-domains-sha256=${policySha}`,
  'about:blank',
], { stdio: 'ignore' });

let failed = false;
try {
  const version = await getJson('http://127.0.0.1:9222/json/version');
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let nextId = 1;
  const pending = new Map();
  const sessionHandlers = new Map();
  ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    if (data.id !== undefined && pending.has(data.id)) {
      pending.get(data.id)(data);
      pending.delete(data.id);
    } else if (data.method) {
      if (data.sessionId && sessionHandlers.has(data.sessionId)) sessionHandlers.get(data.sessionId)(data);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = nextId;
    nextId += 1;
    pending.set(id, (data) => {
      if (data.error) reject(new Error(`${method}: ${data.error.message}`));
      else resolve(data.result);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });

  async function openTarget(url) {
    const { targetId } = await send('Target.createTarget', { url });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const sessionSend = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId;
      nextId += 1;
      pending.set(id, (data) => {
        if (data.error) reject(new Error(`${method}: ${data.error.message}`));
        else resolve(data.result);
      });
      ws.send(JSON.stringify({ id, sessionId, method, params }));
    });
    sessionHandlers.set(sessionId, (data) => {
      if (data.method === 'Runtime.exceptionThrown') {
        errors.push(`EXCEPTION: ${data.params.exceptionDetails.text} ${data.params.exceptionDetails.exception?.description || ''}`);
      } else if (data.method === 'Runtime.consoleAPICalled' && data.params.type === 'error') {
        errors.push(`CONSOLE ERROR: ${data.params.args.map((a) => a.value ?? a.description ?? '').join(' ')}`);
      } else if (data.method === 'Log.entryAdded' && data.params.entry.level === 'error') {
        errors.push(`LOG ERROR: ${data.params.entry.text} ${data.params.entry.url || ''}`);
      }
    });
    await sessionSend('Page.enable');
    await sessionSend('Runtime.enable');
    await sessionSend('Log.enable');
    await sessionSend('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    return { targetId, sessionSend };
  }

  async function evalJs(sessionSend, expression) {
    const r = await sessionSend('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`eval failed: ${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description || ''}`);
    return r.result.value;
  }

  async function waitFor(sessionSend, expression, timeoutMs = 15000) {
    for (let i = 0; i < timeoutMs / 250; i += 1) {
      await sleep(250);
      try {
        if (await evalJs(sessionSend, expression)) return true;
      } catch { /* still loading */ }
    }
    return false;
  }

  async function clickAt(sessionSend, x, y) {
    await sessionSend('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await sessionSend('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }

  async function clickTile(sessionSend, index) {
    const t = await evalJs(sessionSend, `(() => { const tile = window.__game.tiles[${index}]; return { x: tile.x + tile.w / 2, y: tile.y + tile.h / 2 }; })()`);
    await clickAt(sessionSend, Math.round(t.x), Math.round(t.y));
    await sleep(150);
  }

  // ---- PLAY TEST: a full round, start to finish, with real clicks ----
  console.log('== play test ==');
  const play = await openTarget(redirectorFor(`http://127.0.0.1:${port}/?seed=7`, 'playtest'));
  if (!await waitFor(play.sessionSend, 'window.__game && document.readyState === "complete"')) throw new Error('game did not load');
  await sleep(500);
  console.log('title screen:', await evalJs(play.sessionSend, 'window.__game.screen'));
  await clickAt(play.sessionSend, 640, 400);
  await sleep(300);
  console.log('after start:', await evalJs(play.sessionSend, 'window.__game.screen'));

  // Wrong pair first: two tiles from different pairs.
  const tiles = await evalJs(play.sessionSend, 'window.__game.tiles.map(t => ({ pairId: t.pairId }))');
  const wrongA = tiles.findIndex((t) => t.pairId === 0);
  const wrongB = tiles.findIndex((t) => t.pairId === 1);
  const timeBefore = await evalJs(play.sessionSend, 'window.__game.timeLeft');
  await clickTile(play.sessionSend, wrongA);
  await clickTile(play.sessionSend, wrongB);
  await sleep(300);
  console.log('wrong pair message:', await evalJs(play.sessionSend, 'window.__game.message.text'));
  console.log('time penalty applied:', (await evalJs(play.sessionSend, 'window.__game.timeLeft')) < timeBefore - 1);

  // Fuse all four pairs correctly.
  for (let pairId = 0; pairId < 4; pairId += 1) {
    const now = await evalJs(play.sessionSend, 'window.__game.tiles.map(t => ({ pairId: t.pairId, fused: t.fused }))');
    const idx = now.map((t, i) => (t.pairId === pairId && !t.fused ? i : -1)).filter((i) => i >= 0);
    if (idx.length === 2) {
      await clickTile(play.sessionSend, idx[0]);
      await clickTile(play.sessionSend, idx[1]);
      await sleep(350);
    }
    console.log(`pair ${pairId} fused, total:`, await evalJs(play.sessionSend, 'window.__game.fusedWords.length'), 'score:', await evalJs(play.sessionSend, 'window.__game.score'));
  }
  await sleep(400);
  console.log('screen after round 1:', await evalJs(play.sessionSend, 'window.__game.screen'));
  await clickAt(play.sessionSend, 640, 560);
  await sleep(300);
  console.log('round 2:', await evalJs(play.sessionSend, 'window.__game.screen'), 'roundIndex:', await evalJs(play.sessionSend, 'window.__game.roundIndex'));
  await send('Target.closeTarget', { targetId: play.targetId });

  // ---- SCREENSHOTS ----
  console.log('== screenshots ==');
  const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));
  mkdirSync(join(here, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    const target = await openTarget(redirectorFor(`http://127.0.0.1:${port}/${shot.query}`, shot.name));
    if (!await waitFor(target.sessionSend, 'window.__shotReady === true')) throw new Error(`${shot.name}: __shotReady never became true`);
    await sleep(400);
    let quality = 88;
    let data;
    for (;;) {
      const r = await target.sessionSend('Page.captureScreenshot', { format: 'jpeg', quality });
      data = Buffer.from(r.data, 'base64');
      if (data.length <= 250 * 1024 || quality <= 50) break;
      quality -= 12;
    }
    writeFileSync(join(here, 'screenshots', shot.name), data);
    console.log(`${shot.name}: ${data.length} bytes (quality ${quality})`);
    await send('Target.closeTarget', { targetId: target.targetId });
  }
  ws.close();

  console.log('== console errors ==');
  console.log(errors.length === 0 ? 'NONE — zero console errors/exceptions' : errors.join('\n'));
  if (errors.length > 0) failed = true;
} catch (err) {
  failed = true;
  console.error('FAILED:', err.message);
} finally {
  chrome.kill();
  server.kill();
}
process.exit(failed ? 1 : 0);
