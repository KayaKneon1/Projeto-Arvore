import test from 'node:test'
import assert from 'node:assert/strict'
import { RedBlackTree } from '../RedBlackTree.js'

const value = (key) => ({ code: String(key) })

test('usa atributos em português sem alterar o formato do snapshot', () => {
  const tree = new RedBlackTree()
  tree.insert(10, value(10))

  assert.equal(tree.raiz.chave, 10)
  assert.equal(tree.raiz.valor.code, '10')
  assert.equal(tree.raiz.cor, 'BLACK')
  assert.equal(tree.raiz.pai, tree.nil)
  assert.equal(tree.validate().alturaPreto, 2)
  assert.deepEqual(Object.keys(tree.snapshot()), ['key', 'label', 'color', 'left', 'right'])
})

test('mantém as propriedades da árvore após inserções, remoções e recolorações', () => {
  const tree = new RedBlackTree()
  const keys = [41, 12, 63, 5, 28, 54, 72, 18, 33, 49, 59, 68, 80]

  for (const key of keys) {
    assert.equal(tree.insert(key, value(key)), true)
    assert.equal(tree.validate().valid, true)
  }

  for (const key of [41, 5, 72, 28, 63, 12, 80, 18, 33, 54, 49, 59, 68]) {
    assert.equal(tree.remove(key), true)
    assert.equal(tree.validate().valid, true)
  }

  assert.equal(tree.size, 0)
  assert.equal(tree.remove(999), false)
})

test('rejeita chaves duplicadas e encontra predecessor e sucessor', () => {
  const tree = new RedBlackTree()
  for (const key of [20, 10, 30, 5, 15, 25, 35]) tree.insert(key, value(key))

  assert.equal(tree.insert(20, value(20)), false)
  assert.equal(tree.predecessorSuccessor(20).predecessor.code, '15')
  assert.equal(tree.predecessorSuccessor(20).successor.code, '25')
  assert.equal(tree.predecessorSuccessor(22).predecessor.code, '20')
  assert.equal(tree.predecessorSuccessor(22).successor.code, '25')
  assert.equal(tree.predecessorSuccessor(1).predecessor, null)
  assert.equal(tree.predecessorSuccessor(40).successor, null)
  assert.deepEqual(tree.searchPath(22), [20, 30, 25])
})
