#!/usr/bin/env node
/**
 * openai-proxy-demo
 *
 * Points the OpenAI-compatible client at whatever OPENAI_BASE_URL says, so the
 * same code can talk to the hosted API or to a local proxy. Reads configuration
 * from .env (no dependency on dotenv: the file is parsed inline).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

function loadEnv() {
  const out = { ...process.env };
  try {
    const raw = readFileSync(join(root, '.env'), 'utf8');
    for (const line of raw.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
      if (!(key in out)) out[key] = value;
    }
  } catch {
    /* no .env, fall back to the process environment */
  }
  return out;
}

const env = loadEnv();
const baseUrl = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
const apiKey = env.OPENAI_API_KEY || '';
const model = env.DEFAULT_MODEL || 'gpt-4o-mini';
const timeout = Number(env.REQUEST_TIMEOUT_MS || 20000);

async function call(path, body) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(baseUrl + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text.slice(0, 400) };
    }
    return { status: res.status, body: parsed };
  } finally {
    clearTimeout(timer);
  }
}

async function listModels() {
  const { status, body } = await call('/models');
  if (status !== 200) {
    console.error('models request failed:', status, body?.error?.message || body);
    process.exitCode = 1;
    return;
  }
  for (const item of body.data || []) console.log('-', item.id);
}

async function chat() {
  const { status, body } = await call('/chat/completions', {
    model,
    messages: [
      { role: 'system', content: 'You are a concise assistant.' },
      { role: 'user', content: 'Summarise what a session token is in one sentence.' },
    ],
    temperature: 0.2,
  });
  if (status !== 200) {
    console.error('chat request failed:', status, body?.error?.message || body);
    process.exitCode = 1;
    return;
  }
  const choice = (body.choices || [])[0] || {};
  console.log(choice.message?.content || JSON.stringify(body).slice(0, 400));
}

const flag = process.argv[2];
if (flag === '--list-models') await listModels();
else if (flag === '--chat') await chat();
else {
  console.log('base url:', baseUrl);
  console.log('model:', model);
  console.log('usage: npm run list-models | npm run chat');
}
