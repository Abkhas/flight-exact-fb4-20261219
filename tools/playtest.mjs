// Playtest: drives the real game in headless Chrome with keyboard events, from the title screen
// through the board, the brief and a takeoff run, then reports the aircraft state and any page
// error. Usage: node tools/playtest.mjs

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9800 + Math.floor(Math.random() * 150);
const userDir = `C:/tmp/chrome-play-${port}`;
const url = process.argv[2] ?? 'http://127.0.0.1:45123/';

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForVersion() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await sleep(120);
  }
  throw new Error('Chrome did not open its debugging port');
}

class Cdp {
  constructor(socket) {
    this.socket = socket;
    this.next = 1;
    this.pending = new Map();
    this.errors = [];
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(JSON.stringify(message.error)));
        else resolve(message.result);
      } else if (message.method === 'Runtime.exceptionThrown') {
        this.errors.push(message.params.exceptionDetails.text ?? 'exception');
      }
    });
  }

  send(method, params = {}) {
    const id = this.next;
    this.next += 1;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }
}

async function key(cdp, code, keyName, type) {
  await cdp.send('Input.dispatchKeyEvent', {
    type,
    code,
    key: keyName,
    windowsVirtualKeyCode: keyName === ' ' ? 32 : keyName.toUpperCase().charCodeAt(0),
    nativeVirtualKeyCode: keyName === ' ' ? 32 : keyName.toUpperCase().charCodeAt(0),
  });
}

async function press(cdp, code, keyName) {
  await key(cdp, code, keyName, 'keyDown');
  await sleep(60);
  await key(cdp, code, keyName, 'keyUp');
  await sleep(220);
}

try {
  await waitForVersion();
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const cdp = new Cdp(socket);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 640, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url });
  await sleep(1200);

  const screenName = async () => {
    const probe = await cdp.send('Runtime.evaluate', { expression: 'window.__game ? window.__game.screen() : "boot"', returnByValue: true });
    return probe.result?.value;
  };

  console.log('screen', await screenName());
  await press(cdp, 'Space', ' ');
  console.log('screen', await screenName());
  await press(cdp, 'Enter', 'Enter');
  console.log('screen', await screenName());
  await press(cdp, 'Space', ' ');
  console.log('screen', await screenName());

  await key(cdp, 'KeyW', 'w', 'keyDown');
  await sleep(5000);
  await key(cdp, 'KeyR', 'r', 'keyDown');
  await sleep(1500);
  await key(cdp, 'KeyR', 'r', 'keyUp');
  await sleep(2500);
  await key(cdp, 'KeyW', 'w', 'keyUp');

  const state = await cdp.send('Runtime.evaluate', {
    expression: `(() => { const w = window.__game.world; return JSON.stringify({ screen: window.__game.screen(), speed: Math.round(w.plane.speedKt), alt: Math.round(w.plane.altFt), air: Math.round(w.plane.onWater ? 1 : 0), fuel: Math.round(w.plane.fuel), rings: w.ringsPassed, stage: w.stage?.name, result: w.stageResult }); })()`,
    returnByValue: true,
  });
  console.log('state', state.result?.value);

  const shot = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: 1024, height: 640, scale: 1 } });
  mkdirSync('shots', { recursive: true });
  writeFileSync('shots/playtest.jpg', Buffer.from(shot.data, 'base64'));

  const status = await cdp.send('Runtime.evaluate', { expression: 'document.getElementById("status").textContent', returnByValue: true });
  console.log('status', status.result?.value);
  if (cdp.errors.length) {
    console.error('page errors:', cdp.errors.join(' | '));
    process.exitCode = 1;
  } else {
    console.log('no page errors');
  }
  socket.close();
} catch (error) {
  console.error('playtest failed:', error.message);
  process.exitCode = 1;
} finally {
  chrome.kill();
}
