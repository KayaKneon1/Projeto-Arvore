import express from 'express'
import { CinemaManager } from './CinemaManager.js'

const app = express()
const cinema = new CinemaManager()
const port = Number(process.env.PORT) || 3001

app.use(express.json())

app.get('/api/state', (_request, response) => {
  response.json(cinema.getState())
})

app.post('/api/reservations', (request, response, next) => {
  const { id, customer } = request.body ?? {}
  if (!Number.isInteger(id)) {
    response.status(400).json({ error: 'Informe o ID numérico do assento.' })
    return
  }
  try {
    response.status(201).json(cinema.reserve(id, customer))
  } catch (error) {
    next(error)
  }
})

app.delete('/api/reservations/:id', (request, response, next) => {
  const id = Number(request.params.id)
  if (!Number.isInteger(id)) {
    response.status(400).json({ error: 'ID de assento inválido.' })
    return
  }
  try {
    response.json(cinema.cancel(id))
  } catch (error) {
    next(error)
  }
})

app.get('/api/suggestions/:id', (request, response, next) => {
  const id = Number(request.params.id)
  if (!Number.isInteger(id)) {
    response.status(400).json({ error: 'ID de assento inválido.' })
    return
  }
  try {
    response.json(cinema.suggest(id))
  } catch (error) {
    next(error)
  }
})

app.use((error, _request, response, _next) => {
  response.status(error.status || 500).json({ error: error.message || 'Erro interno no servidor.' })
})

app.listen(port, () => {
  console.log(`API do cinema disponível em http://localhost:${port}`)
})
