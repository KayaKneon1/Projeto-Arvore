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

function TreeDiagram({ tree }) {
  const diagram = useMemo(() => {
    if (!tree) return []
    const levels = []
    const collect = (node, depth = 0) => {
      if (!node) return
      if (!levels[depth]) levels[depth] = []
      levels[depth].push(node)
      collect(node.left, depth + 1)
      collect(node.right, depth + 1)
    }
    collect(tree)

    const maxNodesInLevel = Math.max(...levels.map((level) => level.length))
    const width = Math.max(720, maxNodesInLevel * 30 + 32)
    const levelHeight = 62
    const positions = new Map()
    levels.forEach((level, depth) => {
      level.forEach((node, index) => {
        positions.set(node.key, {
          x: ((index + 1) * width) / (level.length + 1),
          y: 28 + depth * levelHeight,
        })
      })
    })
    const nodes = []
    const add = (node) => {
      if (!node) return
      nodes.push({
        ...node,
        ...positions.get(node.key),
        leftPoint: node.left ? positions.get(node.left.key) : null,
        rightPoint: node.right ? positions.get(node.right.key) : null,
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

  return (
    <div className="tree-scroll">
      <svg
        className="tree-svg"
        viewBox={`0 0 ${diagram.width} ${diagram.height}`}
        role="img"
        aria-label="Visualização completa da árvore rubro-negra"
      >
        {diagram.nodes.map((node) => (
          <g key={`edges-${node.key}`}>
            {node.leftPoint && <line x1={node.x} y1={node.y + 10} x2={node.leftPoint.x} y2={node.leftPoint.y - 10} />}
            {node.rightPoint && <line x1={node.x} y1={node.y + 10} x2={node.rightPoint.x} y2={node.rightPoint.y - 10} />}
          </g>
        ))}
        {diagram.nodes.map((node) => (
          <g key={node.key} className={`tree-node ${node.color.toLowerCase()}`} transform={`translate(${node.x}, ${node.y})`}>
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
  const [suggestions, setSuggestions] = useState(null)
  const [filter, setFilter] = useState('all')

  const refresh = useCallback(async () => {
    const nextState = await request('/api/state')
    setState(nextState)
  }, [])

  useEffect(() => {
    refresh().catch((cause) => setError(cause.message))
  }, [refresh])

  const runOperation = async (operation) => {
    setBusy(true)
    setError('')
    try {
      const result = await operation()
      setState(result.state || result)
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
      )
    } else {
      runOperation(
        () => request(`/api/reservations/${seat.id}`, { method: 'DELETE' }),
      )
    }
  }

  const findSuggestions = async (event) => {
    event.preventDefault()
    setError('')
    setSuggestions(null)
    const match = search.trim().toUpperCase().match(/^([A-H])(\d{1,2})$/)
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 10) {
      setError('Digite um assento válido, por exemplo A05 ou H10.')
      return
    }
    const id = 'ABCDEFGH'.indexOf(match[1]) * 100 + Number(match[2])
    try {
      const result = await request(`/api/suggestions/${id}`)
      setSuggestions({ requested: `${match[1]}${match[2].padStart(2, '0')}`, ...result })
    } catch (cause) {
      setError(cause.message)
    }
  }

  const visibleSeats = state.seats.filter((seat) => {
    if (filter === 'available') return seat.status === 'available'
    if (filter === 'reserved') return seat.status === 'reserved'
    return true
  })

  const rows = 'ABCDEFGH'.split('').map((row) => ({
    row,
    seats: visibleSeats.filter((seat) => seat.row === row),
  }))

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Poltrona, início"><span className="brand-mark">P</span> poltrona<span className="brand-period">.</span></a>
        <div className="topbar-note"><span className="live-dot" /> SESSÃO AO VIVO <span className="topbar-divider">/</span> SALA 01</div>
        <a className="readme-link" href="https://github.com/KayaKneon1/Estudos-IF" target="_blank" rel="noreferrer">Projeto de EDD ↗</a>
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
          <input id="seat-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Ex.: D06" maxLength={3} />
          <button type="submit">Buscar <span>↗</span></button>
        </form>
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
            <span className="room-label">SALA 01 <span>·</span> 80 LUGARES</span>
          </div>
          <div className="screen-wrap"><div className="screen-glow" /><div className="screen">TELA</div></div>
          <div className="seat-map" aria-label="Mapa interativo dos assentos">
            {rows.map(({ row, seats }) => (
              <div className="seat-row" key={row}>
                <span className="row-label">{row}</span>
                <div className="seat-group">
                  {seats.slice(0, 5).map((seat) => (
                    <button
                      className={`seat ${seat.status} ${seat.category}`}
                      key={seat.id}
                      disabled={busy}
                      onClick={() => handleSeatClick(seat)}
                      title={`${seat.code} — ${seat.category === 'vip' ? 'VIP' : 'padrão'} — ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                      aria-label={`${seat.code}, ${seat.status === 'available' ? 'livre' : 'reservado'}`}
                    >{seat.number}</button>
                  ))}
                </div>
                <span className="aisle" aria-hidden="true" />
                <div className="seat-group">
                  {seats.slice(5).map((seat) => (
                    <button
                      className={`seat ${seat.status} ${seat.category}`}
                      key={seat.id}
                      disabled={busy}
                      onClick={() => handleSeatClick(seat)}
                      title={`${seat.code} — ${seat.category === 'vip' ? 'VIP' : 'padrão'} — ${seat.status === 'available' ? 'livre' : 'reservado'}`}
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
            <span><i className="legend-seat vip" /> VIP</span>
            <span className="legend-hint">Clique para reservar / cancelar</span>
          </div>
          <div className="cinema-footer">
            <div className="filter-tabs" role="group" aria-label="Filtrar assentos">
              {[['all', 'Todos'], ['available', 'Livres'], ['reserved', 'Reservados']].map(([value, label]) => (
                <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
            <span>FILEIRAS A—H <i>·</i> {visibleSeats.length} ASSENTOS</span>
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
        <TreeDiagram tree={state.tree} />
        <div className="tree-legend"><span><i className="node-key red-key" /> Nó vermelho</span><span><i className="node-key black-key" /> Nó preto</span></div>
        {!state.validation.valid && <p className="validation-error">{state.validation.errors.join(' ')}</p>}
      </section>

      <footer className="footer"><span>POLTRONA<span className="brand-period">.</span> — PROJETO DE ESTRUTURAS DE DADOS</span><span>ÁRVORE RUBRO-NEGRA <i>·</i> REACT + NODE.JS</span></footer>
    </main>
  )
}

export default App
