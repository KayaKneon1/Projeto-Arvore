export async function request(path, options = {}) {
  const response = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const body = await response.text()

  if (!body.trim()) {
    throw new Error(
      `A API retornou uma resposta vazia (HTTP ${response.status}). Confirme que o servidor Node.js está rodando com "npm run server".`,
    )
  }

  let data
  try {
    data = JSON.parse(body)
  } catch {
    throw new Error(
      `A API retornou conteúdo inválido em vez de JSON (HTTP ${response.status}). Confirme que o servidor Node.js está rodando com "npm run server".`,
    )
  }

  if (!response.ok) throw new Error(data.error || `A API respondeu com erro HTTP ${response.status}.`)
  return data
}
