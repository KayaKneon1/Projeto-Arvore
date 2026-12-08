import test from 'node:test'
import assert from 'node:assert/strict'
import { request } from '../../client/src/api.js'

test('explica resposta vazia da API sem falhar ao interpretar JSON', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(null, { status: 502 })

  try {
    await assert.rejects(request('/api/state'), /resposta vazia \(HTTP 502\).*npm run server/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('explica quando a API responde com conteúdo que não é JSON', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response('<html>proxy error</html>', {
    status: 500,
    headers: { 'Content-Type': 'text/html' },
  })

  try {
    await assert.rejects(request('/api/state'), /conteúdo inválido em vez de JSON \(HTTP 500\).*npm run server/)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('retorna JSON válido e mantém mensagens de erro da API', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({ error: 'Assento ocupado.' }), {
    status: 409,
    headers: { 'Content-Type': 'application/json' },
  })

  try {
    await assert.rejects(request('/api/reservations'), /Assento ocupado\./)
  } finally {
    globalThis.fetch = originalFetch
  }
})
