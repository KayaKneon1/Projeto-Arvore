import { RedBlackTree } from './RedBlackTree.js'
import { openDatabase } from './database.js'

const ROWS = 'ABCDEFGH'
const SEATS_PER_ROW = 10

export class CinemaManager {
  constructor({ database = openDatabase(':memory:') } = {}) {
    this.database = database
    this.available = new RedBlackTree()
    this.reserved = new Map()
    this.seats = []

    const reservations = new Map(
      this.database.prepare('SELECT seat_id, customer, reserved_at FROM reservations').all()
        .map((reservation) => [reservation.seat_id, reservation]),
    )

    ROWS.split('').forEach((row, rowIndex) => {
      for (let number = 1; number <= SEATS_PER_ROW; number += 1) {
        const seat = {
          id: rowIndex * 100 + number,
          code: `${row}${String(number).padStart(2, '0')}`,
          row,
          number,
        }
        this.seats.push(seat)
        const reservation = reservations.get(seat.id)
        if (reservation) {
          this.reserved.set(seat.id, {
            ...seat,
            customer: reservation.customer,
            reservedAt: reservation.reserved_at,
          })
          reservations.delete(seat.id)
        } else {
          this.available.insert(seat.id, seat)
        }
      }
    })
    if (reservations.size > 0) {
      throw new Error(`O banco contém IDs de assento inválidos: ${[...reservations.keys()].join(', ')}.`)
    }
    this.available.events = []
  }

  getState() {
    return {
      seats: this.seats.map((seat) => ({
        ...seat,
        status: this.reserved.has(seat.id) ? 'reserved' : 'available',
      })),
      tree: this.available.snapshot(),
      availableCount: this.available.size,
      reservedCount: this.reserved.size,
      validation: this.available.validate(),
      events: [...this.available.events],
    }
  }

  reserve(id, customer = 'Cliente') {
    const seat = this.available.find(id)
    if (!seat) {
      const error = new Error('Este assento não está disponível.')
      error.status = 409
      throw error
    }
    const customerName = typeof customer === 'string' && customer.trim() ? customer.trim() : 'Cliente'
    const reservedAt = new Date().toISOString()
    this.database
      .prepare('INSERT INTO reservations (seat_id, customer, reserved_at) VALUES (?, ?, ?)')
      .run(id, customerName, reservedAt)
    this.available.remove(id)
    this.reserved.set(id, { ...seat, customer: customerName, reservedAt })
    this.assertTreeIsValid()
    return { seat, state: this.getState() }
  }

  cancel(id) {
    const reservation = this.reserved.get(id)
    if (!reservation) {
      const error = new Error('Não existe uma reserva para este assento.')
      error.status = 404
      throw error
    }
    const result = this.database.prepare('DELETE FROM reservations WHERE seat_id = ?').run(id)
    if (result.changes !== 1) throw new Error(`Não foi possível remover do banco a reserva do assento ${id}.`)
    this.reserved.delete(id)
    this.available.insert(id, reservation)
    this.assertTreeIsValid()
    return { seat: reservation, state: this.getState() }
  }

  suggest(id) {
    const seat = this.seats.find((item) => item.id === id)
    if (!seat) {
      const error = new Error('Assento inválido.')
      error.status = 400
      throw error
    }
    return {
      available: Boolean(this.available.find(id)),
      path: this.available.searchPath(id),
      ...this.available.predecessorSuccessor(id),
    }
  }

  assertTreeIsValid() {
    const validation = this.available.validate()
    if (!validation.valid) {
      throw new Error(`A árvore rubro-negra ficou inválida: ${validation.errors.join(' ')}`)
    }
  }
}
