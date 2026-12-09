const RED = 'RED'
const BLACK = 'BLACK'

class Node {
  constructor(chave, valor, cor = RED) {
    this.chave = chave
    this.valor = valor
    this.cor = cor
    this.left = null
    this.right = null
    this.pai = null
  }
}

export class RedBlackTree {
  constructor() {
    this.nil = new Node(null, null, BLACK)
    this.nil.left = this.nil
    this.nil.right = this.nil
    this.raiz = this.nil
    this.size = 0
    this.events = []
  }

// MÉTODOS BÁSICOS 1
  // Procura uma chave percorrendo a árvore e retorna seu valor ou null; é usado pelo gerenciador para consultar assentos disponíveis.
  find(chave) {
    let no = this.raiz
    while (no !== this.nil && no.chave !== chave) {
      no = chave < no.chave ? no.left : no.right
    }
    return no === this.nil ? null : no.valor
  }

  // Insere a chave na posição ordenada e reequilibra a árvore; é chamado ao carregar ou liberar assentos disponíveis.
  insert(chave, valor) {
    this.events = []
    let pai = this.nil
    let atual = this.raiz
    while (atual !== this.nil) {
      pai = atual
      if (chave === atual.chave) return false
      atual = chave < atual.chave ? atual.left : atual.right
    }

    const no = new Node(chave, valor)
    no.left = this.nil
    no.right = this.nil
    no.pai = pai
    if (pai === this.nil) this.raiz = no
    else if (chave < pai.chave) pai.left = no
    else pai.right = no

    this.size += 1
    this.events.push(`Inserido ${chave} (vermelho).`)
    this.fixInsert(no)
    return true
  }

  // Remove a chave, reorganiza os nós e corrige o balanceamento; é chamado pelo gerenciador ao reservar um assento.
  remove(chave) {
    this.events = []
    const alvo = this.findNo(chave)
    if (alvo === this.nil) return false

    let moveu = alvo
    let corOriginal = moveu.cor
    let fixNo

    if (alvo.left === this.nil) {
      fixNo = alvo.right
      this.transplant(alvo, alvo.right)
    } else if (alvo.right === this.nil) {
      fixNo = alvo.left
      this.transplant(alvo, alvo.left)
    } else {
      moveu = this.minimum(alvo.right)
      corOriginal = moveu.cor
      fixNo = moveu.right
      if (moveu.pai === alvo) {
        fixNo.pai = moveu
      } else {
        this.transplant(moveu, moveu.right)
        moveu.right = alvo.right
        moveu.right.pai = moveu
      }
      this.transplant(alvo, moveu)
      moveu.left = alvo.left
      moveu.left.pai = moveu
      moveu.cor = alvo.cor
    }

    this.size -= 1
    this.events.push(`Removido ${chave}.`)
    if (corOriginal === BLACK) this.fixDelete(fixNo)
    return true
  }

  // Restaura as regras rubro-negras após inserir, combinando recolorações e rotações; é chamada por insert.
  fixInsert(no) {
    while (no.pai.cor === RED) {
      if (no.pai === no.pai.pai.left) {
        let uncle = no.pai.pai.right
        if (uncle.cor === RED) {
          this.recolor(no.pai, BLACK)
          this.recolor(uncle, BLACK)
          this.recolor(no.pai.pai, RED)
          no = no.pai.pai
        } else {
          if (no === no.pai.right) {
            no = no.pai
            this.rotateLeft(no)
          }
          this.recolor(no.pai, BLACK)
          this.recolor(no.pai.pai, RED)
          this.rotateRight(no.pai.pai)
        }
      } else {
        let uncle = no.pai.pai.left
        if (uncle.cor === RED) {
          this.recolor(no.pai, BLACK)
          this.recolor(uncle, BLACK)
          this.recolor(no.pai.pai, RED)
          no = no.pai.pai
        } else {
          if (no === no.pai.left) {
            no = no.pai
            this.rotateRight(no)
          }
          this.recolor(no.pai, BLACK)
          this.recolor(no.pai.pai, RED)
          this.rotateLeft(no.pai.pai)
        }
      }
    }
    this.recolor(this.raiz, BLACK)
  }

  // Restaura as regras rubro-negras após remover, tratando os casos de cor e irmãos com recolorações e rotações; é chamada por remove.
  fixDelete(no) {
    while (no !== this.raiz && no.cor === BLACK) {
      if (no === no.pai.left) {
        let filho = no.pai.right
        if (filho.cor === RED) {
          this.recolor(filho, BLACK)
          this.recolor(no.pai, RED)
          this.rotateLeft(no.pai)
          filho = no.pai.right
        }
        if (filho.left.cor === BLACK && filho.right.cor === BLACK) {
          this.recolor(filho, RED)
          no = no.pai
        } else {
          if (filho.right.cor === BLACK) {
            this.recolor(filho.left, BLACK)
            this.recolor(filho, RED)
            this.rotateRight(filho)
            filho = no.pai.right
          }
          this.recolor(filho, no.pai.cor)
          this.recolor(no.pai, BLACK)
          this.recolor(filho.right, BLACK)
          this.rotateLeft(no.pai)
          no = this.raiz
        }
      } else {
        let filho = no.pai.left
        if (filho.cor === RED) {
          this.recolor(filho, BLACK)
          this.recolor(no.pai, RED)
          this.rotateRight(no.pai)
          filho = no.pai.left
        }
        if (filho.right.cor === BLACK && filho.left.cor === BLACK) {
          this.recolor(filho, RED)
          no = no.pai
        } else {
          if (filho.left.cor === BLACK) {
            this.recolor(filho.right, BLACK)
            this.recolor(filho, RED)
            this.rotateLeft(filho)
            filho = no.pai.left
          }
          this.recolor(filho, no.pai.cor)
          this.recolor(no.pai, BLACK)
          this.recolor(filho.left, BLACK)
          this.rotateRight(no.pai)
          no = this.raiz
        }
      }
    }
    this.recolor(no, BLACK)
  }

  // Verifica ordenação, vínculos e regras de cores calculando alturas pretas; é usado pelo gerenciador ao validar o estado.
  validate() {
    if (this.raiz === this.nil) {
      return { valid: true, alturaPreto: 1, count: 0, errors: [] }
    }

    const errors = []
    if (this.raiz.cor !== BLACK) errors.push('A raiz deve ser preta.')
    if (this.raiz.pai !== this.nil) errors.push('A raiz deve apontar para NIL como pai.')
    const seen = new Set()

    const inspect = (no, min, max) => {
      if (no === this.nil) return { alturaPreto: 1, count: 0 }
      if (seen.has(no)) {
        errors.push(`Ciclo detectado no nó ${no.chave}.`)
        return { alturaPreto: 0, count: 0 }
      }
      seen.add(no)

      if (min !== null && no.chave <= min) errors.push(`Ordem BST inválida no nó ${no.chave}.`)
      if (max !== null && no.chave >= max) errors.push(`Ordem BST inválida no nó ${no.chave}.`)
      if (no.left !== this.nil && no.left.pai !== no) errors.push(`Pai incorreto à esquerda do nó ${no.chave}.`)
      if (no.right !== this.nil && no.right.pai !== no) errors.push(`Pai incorreto à direita do nó ${no.chave}.`)
      if (no.cor === RED && (no.left.cor === RED || no.right.cor === RED)) {
        errors.push(`O nó vermelho ${no.chave} tem um filho vermelho.`)
      }

      const left = inspect(no.left, min, no.chave)
      const right = inspect(no.right, no.chave, max)
      if (left.alturaPreto !== right.alturaPreto) {
        errors.push(`Altura preta divergente no nó ${no.chave}.`)
      }
      return {
        alturaPreto: left.alturaPreto + (no.cor === BLACK ? 1 : 0),
        count: left.count + right.count + 1,
      }
    }

    const result = inspect(this.raiz, null, null)
    if (result.count !== this.size) errors.push('A quantidade de nós não corresponde ao tamanho da árvore.')
    return { valid: errors.length === 0, alturaPreto: result.alturaPreto, count: result.count, errors }
  }



// MÉTODOS BÁSICOS 2
  // Localiza e retorna o nó da chave, ou NIL se não existir; é usado internamente por remove.
  findNo(chave) {
    let no = this.raiz
    while (no !== this.nil && no.chave !== chave) {
      no = chave < no.chave ? no.left : no.right
    }
    return no
  }
  
  // Substitui um nó por outro atualizando o vínculo com o pai; é usado ao reorganizar a árvore durante remove.
  transplant(from, to) {
    if (from.pai === this.nil) this.raiz = to
    else if (from === from.pai.left) from.pai.left = to
    else from.pai.right = to
    to.pai = from.pai
  }

  // Reorganiza localmente os vínculos à esquerda; é usada pelos ajustes após inserções e remoções.
  rotateLeft(no) {
    const pivot = no.right
    no.right = pivot.left
    if (pivot.left !== this.nil) pivot.left.pai = no
    pivot.pai = no.pai
    if (no.pai === this.nil) this.raiz = pivot
    else if (no === no.pai.left) no.pai.left = pivot
    else no.pai.right = pivot
    pivot.left = no
    no.pai = pivot
    this.events.push(`Rotação à esquerda em ${no.chave}.`)
  }

  // Reorganiza localmente os vínculos à direita; é usada pelos ajustes após inserções e remoções.
  rotateRight(no) {
    const pivot = no.left
    no.left = pivot.right
    if (pivot.right !== this.nil) pivot.right.pai = no
    pivot.pai = no.pai
    if (no.pai === this.nil) this.raiz = pivot
    else if (no === no.pai.right) no.pai.right = pivot
    else no.pai.left = pivot
    pivot.right = no
    no.pai = pivot
    this.events.push(`Rotação à direita em ${no.chave}.`)
  }

  // Altera a cor do nó e registra o evento; é usada pelas correções de inserção e remoção.
  recolor(no, cor) {
    if (no !== this.nil && no.cor !== cor) {
      this.events.push(`Recoloração do nó ${no.chave}: ${cor === RED ? 'vermelho' : 'preto'}.`)
      no.cor = cor
    }
  }



// MÉTODOS VISUAIS
  // Encontra os valores imediatamente anterior e posterior à chave; é usado pelo gerenciador para sugerir assentos próximos.
  predecessorSuccessor(chave) {
    let predecessor = null
    let successor = null
    let atual = this.raiz

    while (atual !== this.nil) {
      if (atual.chave < chave) {
        predecessor = atual
        atual = atual.right
      } else if (atual.chave > chave) {
        successor = atual
        atual = atual.left
      } else {
        if (atual.left !== this.nil) predecessor = this.maximum(atual.left)
        if (atual.right !== this.nil) successor = this.minimum(atual.right)
        break
      }
    }

    return {
      predecessor: predecessor ? predecessor.valor : null,
      successor: successor ? successor.valor : null,
    }
  }

  // Desce pelos filhos esquerdos até o menor nó; é usado na remoção e na busca do sucessor.
  minimum(no) {
    while (no.left !== this.nil) no = no.left
    return no
  }

  // Desce pelos filhos direitos até o maior nó; é usado na busca do predecessor.
  maximum(no) {
    while (no.right !== this.nil) no = no.right
    return no
  }

  // Percorre a árvore pela chave e registra os nós visitados; é usado pelo gerenciador para exibir o caminho da busca.
  searchPath(chave) {
    const path = []
    let no = this.raiz
    while (no !== this.nil) {
      path.push(no.chave)
      if (chave === no.chave) break
      no = chave < no.chave ? no.left : no.right
    }
    return path
  }

  // Converte os nós em uma estrutura serializável para a interface; é chamado ao montar o estado entregue pelo gerenciador.
  snapshot() {
    const serialize = (no) => {
      if (no === this.nil) return null
      return {
        key: no.chave,
        label: no.valor.code,
        color: no.cor,
        left: serialize(no.left),
        right: serialize(no.right),
      }
    }
    return serialize(this.raiz)
  }
}
