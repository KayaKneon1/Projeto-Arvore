import test from 'node:test'
import assert from 'node:assert/strict'
import { CinemaManager } from '../CinemaManager.js'

test('reserva e libera assentos sem quebrar a árvore disponível', () => {
  const cinema = new CinemaManager()
  assert.equal(cinema.getState().availableCount, 80)

  const reservation = cinema.reserve(1, 'Ana')
  assert.equal(reservation.seat.code, 'A01')
  assert.equal(reservation.state.availableCount, 79)
  assert.equal(reservation.state.reservedCount, 1)
  assert.equal(reservation.state.validation.valid, true)
  assert.throws(() => cinema.reserve(1), { status: 409 })

  const released = cinema.cancel(1)
  assert.equal(released.state.availableCount, 80)
  assert.equal(released.state.reservedCount, 0)
  assert.equal(released.state.validation.valid, true)
  assert.throws(() => cinema.cancel(1), { status: 404 })
})

test('sugere predecessor e sucessor disponíveis para uma posição ocupada', () => {
  const cinema = new CinemaManager()
  cinema.reserve(6)

  const suggestion = cinema.suggest(6)
  assert.equal(suggestion.available, false)
  assert.equal(suggestion.predecessor.code, 'A05')
  assert.equal(suggestion.successor.code, 'A07')
})

test('informa quando o assento consultado ainda está livre', () => {
  const cinema = new CinemaManager()

  assert.equal(cinema.suggest(6).available, true)
})
