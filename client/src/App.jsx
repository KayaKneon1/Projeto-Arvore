import { useCallback, useEffect, useMemo, useState } from 'react'
import { request } from './api.js'

const initialState = {
  seats: [],
  tree: null,
  availableCount: 0,
  reservedCount: 0,
  validation: { valid: true, blackHeight: 1, errors: [] },
  events: [],
}

function TreeDiagram({ tree, searchPath = [] }) {
  const diagram = useMemo(() => {
    if (!tree) return []
    const levels = []
    let nextLeafPosition = 0

    const collect = (node, depth = 0) => {
      if (!node) return
      if (!levels[depth]) levels[depth] = []
      levels[depth].push(node)
      collect(node.left, depth + 1)
      collect(node.right, depth + 1)
    }
    collect(tree)

    const positions = new Map()
    const assignLeaves = (node, depth = 0) => {
      if (!node) return
      assignLeaves(node.left, depth + 1)
      if (!node.left && !node.right) {
        positions.set(node.key, { x: nextLeafPosition, y: 28 + depth * 62 })
        nextLeafPosition += 1
      }
      assignLeaves(node.right, depth + 1)
    }

    const assignInternalNodes = (node, depth = 0) => {
      if (!node) return
      assignInternalNodes(node.left, depth + 1)
      assignInternalNodes(node.right, depth + 1)
      if (node.left && node.right) {
        const leftPosition = positions.get(node.left.key).x
        const rightPosition = positions.get(node.right.key).x
        positions.set(node.key, { x: (leftPosition + rightPosition) / 2, y: 28 + depth * 62 })
      } else if (node.left) {
        positions.set(node.key, { x: positions.get(node.left.key).x + 0.5, y: 28 + depth * 62 })
      } else if (node.right) {
        positions.set(node.key, { x: positions.get(node.right.key).x - 0.5, y: 28 + depth * 62 })
      }
    }

    assignLeaves(tree)
    assignInternalNodes(tree)

    const leafCount = nextLeafPosition
    const horizontalSpacing = 30
    const width = Math.max(720, leafCount * horizontalSpacing + 32)
    const levelHeight = 62
    const nodes = []
    const add = (node) => {
      if (!node) return
      const position = positions.get(node.key)
      nodes.push({
        ...node,
        x: 16 + position.x * horizontalSpacing,
        y: position.y,
        leftPoint: node.left ? {
          x: 16 + positions.get(node.left.key).x * horizontalSpacing,
          y: positions.get(node.left.key).y,
        } : null,
        rightPoint: node.right ? {
          x: 16 + positions.get(node.right.key).x * horizontalSpacing,
          y: positions.get(node.right.key).y,
        } : null,
      })
      add(node.left)
      add(node.right)
    }
    add(tree)
    return { nodes, width, height: levels.length * levelHeight + 4 }
  }, [tree])

  if (!tree) {
    return <div className="tree-empty">A árvore está vazia. Todos os assentos foram reservados.</div>
  }

  const searchPathKeys = new Set(searchPath)

  return (
    <div className="tree-scroll">
      <svg
        className="tree-svg"
        viewBox={`0 0 ${diagram.width} ${diagram.height}`}
        role="img"
        aria-label="Visualização completa da árvore rubro-negra"
      >
        {diagram.nodes.map((node) => (
          <g key={`edges-${node.key}`} className="tree-edges">
            {node.leftPoint && <line x1={node.x} y1={node.y + 10} x2={node.leftPoint.x} y2={node.leftPoint.y - 10} />}
            {node.rightPoint && <line x1={node.x} y1={node.y + 10} x2={node.rightPoint.x} y2={node.rightPoint.y - 10} />}
          </g>
        ))}
        {diagram.nodes.map((node) => (
          <g key={`search-edges-${node.key}`} className="tree-search-edges">
            {node.leftPoint && searchPathKeys.has(node.key) && searchPathKeys.has(node.left.key) && (
              <line className="search-path" x1={node.x} y1={node.y + 10} x2={node.leftPoint.x} y2={node.leftPoint.y - 10} />
            )}
            {node.rightPoint && searchPathKeys.has(node.key) && searchPathKeys.has(node.right.key) && (
              <line className="search-path" x1={node.x} y1={node.y + 10} x2={node.rightPoint.x} y2={node.rightPoint.y - 10} />
            )}
          </g>
        ))}
        {diagram.nodes.map((node) => (
          <g
            key={node.key}
            className={`tree-node ${node.color.toLowerCase()}${searchPathKeys.has(node.key) ? ' search-path' : ''}`}
            transform={`translate(${node.x}, ${node.y})`}
          >
            <title>{node.label} — {node.color === 'RED' ? 'vermelho' : 'preto'}</title>
            <circle r="10" />
            <text textAnchor="middle" dominantBaseline="central">{node.label}</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

function App() {
  const [state, setState] = useState(initialState)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [searchError, setSearchError] = useState('')
  const [suggestions, setSuggestions] = useState(null)
  const [highlightedSeatId, setHighlightedSeatId] = useState(null)

  const refresh = useCallback(async () => {
    const nextState = await request('/api/state')
    setState(nextState)
  }, [])

  useEffect(() => {
    refresh().catch((cause) => setError(cause.message))
  }, [refresh])

  const clearSearch = () => {
    setSearch('')
    setSearchError('')
    setSuggestions(null)
    setHighlightedSeatId(null)
  }

  const runOperation = async (operation, onSuccess) => {
    setBusy(true)
    setError('')
    try {
      const result = await operation()
      setState(result.state || result)
      onSuccess?.()
    } catch (cause) {
      setError(cause.message)
      await refresh().catch((refreshError) => setError(refreshError.message))
    } finally {
      setBusy(false)
    }
  }

  const handleSeatClick = (seat) => {
    if (seat.status === 'available') {
      runOperation(
        () => request('/api/reservations', { method: 'POST', body: JSON.stringify({ id: seat.id }) }),
        clearSearch,
      )
    } else {
      runOperation(
        () => request(`/api/reservations/${seat.id}`, { method: 'DELETE' }),
        clearSearch,
      )
    }
  }

  const findSuggestions = async (event) => {
    event.preventDefault()
    setError('')
    setSearchError('')
    setSuggestions(null)
    setHighlightedSeatId(null)
    const match = search.trim().toUpperCase().match(/^([A-H])(\d{1,2})$/)
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 10) {
      setSearchError('Assento inválido. Digite um código entre A01 e H10.')
      return
    }
    const id = 'ABCDEFGH'.indexOf(match[1]) * 100 + Number(match[2])
    try {
      const result = await request(`/api/suggestions/${id}`)
      setSuggestions({ requested: `${match[1]}${match[2].padStart(2, '0')}`, ...result })
      setHighlightedSeatId(id)
    } catch (cause) {
      setError(cause.message)
    }
  }

  const visibleSeats = state.seats

  const rows = 'ABCDEFGH'.split('').map((row) => ({
    row,
    seats: visibleSeats.filter((seat) => seat.row === row),
  }))

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Poltrona, início"><span className="brand-mark">P</span> poltrona<span className="brand-period">.</span></a>
      </header>

      {error && <div className="alert" role="alert">{error}<button onClick={() => setError('')} aria-label="Fechar mensagem">×</button></div>}

      <section className="intro">
        <div className="eyebrow"><span>ESTRUTURA DE DADOS</span><i /> ÁRVORE RUBRO-NEGRA</div>
        <h1>Seu lugar,<br /><span>em equilíbrio.</span></h1>
        <p>Escolha uma poltrona e veja a árvore rubro-negra<br className="desktop-break" /> reorganizar-se em tempo real.</p>
      </section>

      <section className="suggest-panel search-panel panel">
        <div className="section-heading">
          <div><span className="section-kicker">ENCONTRE SEU LUGAR</span><h2>Busca inteligente</h2></div>
          <span className="search-icon">⌕</span>
        </div>
        <p className="suggest-copy">Busque por uma poltrona. Se estiver ocupada, mostramos os assentos livres mais próximos usando predecessor e sucessor.</p>
        <form className="search-form" onSubmit={findSuggestions}>
          <label className="visually-hidden" htmlFor="seat-search">Código do assento</label>
          <div className="search-input-wrap">
            <input
              id="seat-search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setSearchError('')
                setSuggestions(null)
                setHighlightedSeatId(null)
              }}
              placeholder="Ex.: D06"
              maxLength={3}
              aria-invalid={Boolean(searchError)}
              aria-describedby={searchError ? 'seat-search-error' : undefined}
            />
            {search && (
              <button
                className="clear-search"
                type="button"
                onClick={clearSearch}
                aria-label="Limpar busca e marcação"
              >
                ×
              </button>
            )}
          </div>
          <button type="submit">Buscar <span>↗</span></button>
        </form>
        {searchError && <p className="search-error" id="seat-search-error" role="alert">{searchError}</p>}
        {suggestions && (
          <div className="suggest-result" aria-live="polite">
            <p className={`seat-status ${suggestions.available ? 'is-available' : 'is-reserved'}`}>
              {suggestions.requested} está {suggestions.available ? 'livre' : 'ocupado (reservado)'}.
            </p>
            <span className="result-label">ASSENTOS LIVRES MAIS PRÓXIMOS</span>
            <div className="suggest-options">
              <div><span>ANTERIOR</span><strong>{suggestions.predecessor?.code || '—'}</strong></div>
              <div><span>PRÓXIMO</span><strong>{suggestions.successor?.code || '—'}</strong></div>
            </div>
          </div>
        )}
      </section>

      <div className="intro-stats">
        <div><strong>{state.availableCount}</strong><span>lugares livres</span></div>
        <div className="stat-rule" />
        <div><strong>{state.reservedCount}</strong><span>reservados</span></div>
        <div className="stat-rule" />
        <div><strong>{state.validation.valid ? 'OK' : 'ERRO'}</strong><span>integridade da árvore</span></div>
      </div>

      <section className="workspace">
        <div className="cinema-panel panel">
          <div className="section-heading">
            <div><span className="section-kicker">01 — MAPA DA SALA</span><h2>Escolha seu assento</h2></div>
          </div>
          <div className="screen-wrap"><div className="screen-glow" /><div className="screen">TELA</div></div>
          <div className="seat-map" aria-label="Mapa interativo dos assentos">
            {rows.map(({ row, seats }) => (
              <div className="seat-row" key={row}>
                <span className="row-label">{row}</span>
                <div className="seat-group">
                  {seats.slice(0, 5).map((seat) => (
                    <button
                      id={`seat-${seat.id}`}
                      className={`seat ${seat.status}${highlightedSeatId === seat.id ? ' search-result' : ''}`}
                      key={seat.id}
                      disabled={busy}
                      onClick={() => handleSeatClick(seat)}
                      title={`${seat.code} — ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                      aria-label={`${seat.code}, ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                    >{seat.number}</button>
                  ))}
                </div>
                <span className="aisle" aria-hidden="true" />
                <div className="seat-group">
                  {seats.slice(5).map((seat) => (
                    <button
                      id={`seat-${seat.id}`}
                      className={`seat ${seat.status}${highlightedSeatId === seat.id ? ' search-result' : ''}`}
                      key={seat.id}
                      disabled={busy}
                      onClick={() => handleSeatClick(seat)}
                      title={`${seat.code} — ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                      aria-label={`${seat.code}, ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                    >{seat.number}</button>
                  ))}
                </div>
                <span className="row-label">{row}</span>
              </div>
            ))}
          </div>
          <div className="legend">
            <span><i className="legend-seat free" /> Livre</span>
            <span><i className="legend-seat reserved" /> Reservado</span>
            <span className="legend-hint">Clique para reservar / cancelar</span>
          </div>
        </div>
      </section>

      <section className="tree-panel panel">
        <div className="section-heading">
          <div><span className="section-kicker">ESTRUTURA EM TEMPO REAL</span><h2>Árvore PV</h2></div>
          <span className={`integrity ${state.validation.valid ? '' : 'invalid'}`}><i />{state.validation.valid ? 'VÁLIDA' : 'INVÁLIDA'}</span>
        </div>
        <div className="tree-meta">
          <span>CHAVE <b>ID DO ASSENTO</b></span>
          <span>ALTURA PRETA <b>{state.validation.blackHeight}</b></span>
        </div>
        <TreeDiagram
          tree={state.tree}
          searchPath={suggestions?.path || []}
        />
        <div className="tree-legend">
          <span><i className="node-key red-key" /> Nó vermelho</span>
          <span><i className="node-key black-key" /> Nó preto</span>
          <span><i className="node-key path-key" /> Caminho da busca</span>
        </div>
        {!state.validation.valid && <p className="validation-error">{state.validation.errors.join(' ')}</p>}
      </section>

    </main>
  )
}

export default App
