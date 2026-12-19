// Screenshot tool: drives headless Chrome over the DevTools protocol, so the frame is exactly
// 1024x640 and comes back as a JPEG. Usage:
//   node tools/shot.mjs "http://127.0.0.1:45123/?shot=cover" screenshots/1-cover.jpg
// It waits for window.__shotReady, prints any page error, and exits non-zero on failure.

import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [, , url, out, widthArg = '1024', heightArg = '640'] = process.argv;
if (!url || !out) {
  console.error('usage: node tools/shot.mjs <url> <out.jpg>');
  process.exit(2);
}
const width = Number(widthArg);
const height = Number(heightArg);
const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const port = 9400 + Math.floor(Math.random() * 400);
const userDir = `C:/tmp/chrome-cdp-${port}`;

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDir}`,
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForVersion() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return response.json();
    } catch {
      // Chrome is not up yet.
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
      } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        this.errors.push(message.params.args.map((arg) => arg.value ?? arg.description).join(' '));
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

try {
  await waitForVersion();
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' }).then((response) => response.json());
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const cdp = new Cdp(socket);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url });

  let ready = false;
  for (let i = 0; i < 120; i += 1) {
    await sleep(100);
    const probe = await cdp.send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    if (probe.result?.value === true) {
      ready = true;
      break;
    }
  }
  if (!ready) throw new Error('window.__shotReady never became true');

  const shot = await cdp.send('Page.captureScreenshot', {
    format: 'jpeg',
    quality: 88,
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(shot.data, 'base64'));
  if (cdp.errors.length > 0) {
    console.error(`page errors: ${cdp.errors.join(' | ')}`);
    process.exitCode = 1;
  }
  console.log(`wrote ${out} ${width}x${height}`);
  socket.close();
} catch (error) {
  console.error(`shot failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  chrome.kill();
}
