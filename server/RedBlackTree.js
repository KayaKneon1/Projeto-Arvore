const RED = 'RED'
const BLACK = 'BLACK'

class Node {
  constructor(key, value, color = RED) {
    this.key = key
    this.value = value
    this.color = color
    this.left = null
    this.right = null
    this.parent = null
  }
}

export class RedBlackTree {
  constructor() {
    this.nil = new Node(null, null, BLACK)
    this.nil.left = this.nil
    this.nil.right = this.nil
    this.root = this.nil
    this.size = 0
    this.events = []
  }

  find(key) {
    let node = this.root
    while (node !== this.nil && node.key !== key) {
      node = key < node.key ? node.left : node.right
    }
    return node === this.nil ? null : node.value
  }

  insert(key, value) {
    this.events = []
    let parent = this.nil
    let current = this.root
    while (current !== this.nil) {
      parent = current
      if (key === current.key) return false
      current = key < current.key ? current.left : current.right
    }

    const node = new Node(key, value)
    node.left = this.nil
    node.right = this.nil
    node.parent = parent
    if (parent === this.nil) this.root = node
    else if (key < parent.key) parent.left = node
    else parent.right = node

    this.size += 1
    this.events.push(`Inserido ${key} (vermelho).`)
    this.fixInsert(node)
    return true
  }

  remove(key) {
    this.events = []
    const target = this.findNode(key)
    if (target === this.nil) return false

    let moved = target
    let originalColor = moved.color
    let fixNode

    if (target.left === this.nil) {
      fixNode = target.right
      this.transplant(target, target.right)
    } else if (target.right === this.nil) {
      fixNode = target.left
      this.transplant(target, target.left)
    } else {
      moved = this.minimum(target.right)
      originalColor = moved.color
      fixNode = moved.right
      if (moved.parent === target) {
        fixNode.parent = moved
      } else {
        this.transplant(moved, moved.right)
        moved.right = target.right
        moved.right.parent = moved
      }
      this.transplant(target, moved)
      moved.left = target.left
      moved.left.parent = moved
      moved.color = target.color
    }

    this.size -= 1
    this.events.push(`Removido ${key}.`)
    if (originalColor === BLACK) this.fixDelete(fixNode)
    return true
  }

  predecessorSuccessor(key) {
    let predecessor = null
    let successor = null
    let current = this.root

    while (current !== this.nil) {
      if (current.key < key) {
        predecessor = current
        current = current.right
      } else if (current.key > key) {
        successor = current
        current = current.left
      } else {
        if (current.left !== this.nil) predecessor = this.maximum(current.left)
        if (current.right !== this.nil) successor = this.minimum(current.right)
        break
      }
    }

    return {
      predecessor: predecessor ? predecessor.value : null,
      successor: successor ? successor.value : null,
    }
  }

  searchPath(key) {
    const path = []
    let node = this.root
    while (node !== this.nil) {
      path.push(node.key)
      if (key === node.key) break
      node = key < node.key ? node.left : node.right
    }
    return path
  }

  validate() {
    if (this.root === this.nil) {
      return { valid: true, blackHeight: 1, count: 0, errors: [] }
    }

    const errors = []
    if (this.root.color !== BLACK) errors.push('A raiz deve ser preta.')
    if (this.root.parent !== this.nil) errors.push('A raiz deve apontar para NIL como pai.')
    const seen = new Set()

    const inspect = (node, min, max) => {
      if (node === this.nil) return { blackHeight: 1, count: 0 }
      if (seen.has(node)) {
        errors.push(`Ciclo detectado no nó ${node.key}.`)
        return { blackHeight: 0, count: 0 }
      }
      seen.add(node)

      if (min !== null && node.key <= min) errors.push(`Ordem BST inválida no nó ${node.key}.`)
      if (max !== null && node.key >= max) errors.push(`Ordem BST inválida no nó ${node.key}.`)
      if (node.left !== this.nil && node.left.parent !== node) errors.push(`Pai incorreto à esquerda do nó ${node.key}.`)
      if (node.right !== this.nil && node.right.parent !== node) errors.push(`Pai incorreto à direita do nó ${node.key}.`)
      if (node.color === RED && (node.left.color === RED || node.right.color === RED)) {
        errors.push(`O nó vermelho ${node.key} tem um filho vermelho.`)
      }

      const left = inspect(node.left, min, node.key)
      const right = inspect(node.right, node.key, max)
      if (left.blackHeight !== right.blackHeight) {
        errors.push(`Altura preta divergente no nó ${node.key}.`)
      }
      return {
        blackHeight: left.blackHeight + (node.color === BLACK ? 1 : 0),
        count: left.count + right.count + 1,
      }
    }

    const result = inspect(this.root, null, null)
    if (result.count !== this.size) errors.push('A quantidade de nós não corresponde ao tamanho da árvore.')
    return { valid: errors.length === 0, blackHeight: result.blackHeight, count: result.count, errors }
  }

  snapshot() {
    const serialize = (node) => {
      if (node === this.nil) return null
      return {
        key: node.key,
        label: node.value.code,
        color: node.color,
        left: serialize(node.left),
        right: serialize(node.right),
      }
    }
    return serialize(this.root)
  }

  findNode(key) {
    let node = this.root
    while (node !== this.nil && node.key !== key) {
      node = key < node.key ? node.left : node.right
    }
    return node
  }

  minimum(node) {
    while (node.left !== this.nil) node = node.left
    return node
  }

  maximum(node) {
    while (node.right !== this.nil) node = node.right
    return node
  }

  transplant(from, to) {
    if (from.parent === this.nil) this.root = to
    else if (from === from.parent.left) from.parent.left = to
    else from.parent.right = to
    to.parent = from.parent
  }

  rotateLeft(node) {
    const pivot = node.right
    node.right = pivot.left
    if (pivot.left !== this.nil) pivot.left.parent = node
    pivot.parent = node.parent
    if (node.parent === this.nil) this.root = pivot
    else if (node === node.parent.left) node.parent.left = pivot
    else node.parent.right = pivot
    pivot.left = node
    node.parent = pivot
    this.events.push(`Rotação à esquerda em ${node.key}.`)
  }

  rotateRight(node) {
    const pivot = node.left
    node.left = pivot.right
    if (pivot.right !== this.nil) pivot.right.parent = node
    pivot.parent = node.parent
    if (node.parent === this.nil) this.root = pivot
    else if (node === node.parent.right) node.parent.right = pivot
    else node.parent.left = pivot
    pivot.right = node
    node.parent = pivot
    this.events.push(`Rotação à direita em ${node.key}.`)
  }

  recolor(node, color) {
    if (node !== this.nil && node.color !== color) {
      this.events.push(`Recoloração do nó ${node.key}: ${color === RED ? 'vermelho' : 'preto'}.`)
      node.color = color
    }
  }

  fixInsert(node) {
    while (node.parent.color === RED) {
      if (node.parent === node.parent.parent.left) {
        let uncle = node.parent.parent.right
        if (uncle.color === RED) {
          this.recolor(node.parent, BLACK)
          this.recolor(uncle, BLACK)
          this.recolor(node.parent.parent, RED)
          node = node.parent.parent
        } else {
          if (node === node.parent.right) {
            node = node.parent
            this.rotateLeft(node)
          }
          this.recolor(node.parent, BLACK)
          this.recolor(node.parent.parent, RED)
          this.rotateRight(node.parent.parent)
        }
      } else {
        let uncle = node.parent.parent.left
        if (uncle.color === RED) {
          this.recolor(node.parent, BLACK)
          this.recolor(uncle, BLACK)
          this.recolor(node.parent.parent, RED)
          node = node.parent.parent
        } else {
          if (node === node.parent.left) {
            node = node.parent
            this.rotateRight(node)
          }
          this.recolor(node.parent, BLACK)
          this.recolor(node.parent.parent, RED)
          this.rotateLeft(node.parent.parent)
        }
      }
    }
    this.recolor(this.root, BLACK)
  }

  fixDelete(node) {
    while (node !== this.root && node.color === BLACK) {
      if (node === node.parent.left) {
        let sibling = node.parent.right
        if (sibling.color === RED) {
          this.recolor(sibling, BLACK)
          this.recolor(node.parent, RED)
          this.rotateLeft(node.parent)
          sibling = node.parent.right
        }
        if (sibling.left.color === BLACK && sibling.right.color === BLACK) {
          this.recolor(sibling, RED)
          node = node.parent
        } else {
          if (sibling.right.color === BLACK) {
            this.recolor(sibling.left, BLACK)
            this.recolor(sibling, RED)
            this.rotateRight(sibling)
            sibling = node.parent.right
          }
          this.recolor(sibling, node.parent.color)
          this.recolor(node.parent, BLACK)
          this.recolor(sibling.right, BLACK)
          this.rotateLeft(node.parent)
          node = this.root
        }
      } else {
        let sibling = node.parent.left
        if (sibling.color === RED) {
          this.recolor(sibling, BLACK)
          this.recolor(node.parent, RED)
          this.rotateRight(node.parent)
          sibling = node.parent.left
        }
        if (sibling.right.color === BLACK && sibling.left.color === BLACK) {
          this.recolor(sibling, RED)
          node = node.parent
        } else {
          if (sibling.left.color === BLACK) {
            this.recolor(sibling.right, BLACK)
            this.recolor(sibling, RED)
            this.rotateLeft(sibling)
            sibling = node.parent.left
          }
          this.recolor(sibling, node.parent.color)
          this.recolor(node.parent, BLACK)
          this.recolor(sibling.left, BLACK)
          this.rotateRight(node.parent)
          node = this.root
        }
      }
    }
    this.recolor(node, BLACK)
  }
}
