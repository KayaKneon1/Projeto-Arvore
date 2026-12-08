import { RedBlackTree } from './RedBlackTree.js'

const ROWS = 'ABCDEFGH'
const SEATS_PER_ROW = 10

export class CinemaManager {
  constructor() {
    this.available = new RedBlackTree()
    this.reserved = new Map()
    this.seats = []

    ROWS.split('').forEach((row, rowIndex) => {
      for (let number = 1; number <= SEATS_PER_ROW; number += 1) {
        const seat = {
          id: rowIndex * 100 + number,
          code: `${row}${String(number).padStart(2, '0')}`,
          row,
          number,
          category: rowIndex < 2 ? 'vip' : 'standard',
        }
        this.seats.push(seat)
        this.available.insert(seat.id, seat)
      }
    })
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
    this.available.remove(id)
    this.reserved.set(id, { ...seat, customer, reservedAt: new Date().toISOString() })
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
