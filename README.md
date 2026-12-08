Título do Projeto: Sistema Web de Agendamento de Assentos de Cinema com Árvore Rubro-Negra (Red-Black Tree)

Objetivo:
Desenvolver uma aplicação web interativa em JavaScript puro (ou React/Vue, se preferir) que simule a reserva de assentos de uma sala de cinema, utilizando uma Árvore Rubro-Negra implementada do zero como estrutura de dados principal para gerenciar a disponibilidade e a busca de assentos em tempo real.

Arquitetura e Estrutura de Dados:
1. Implementação da Árvore Rubro-Negra (RedBlackTree):
	• Implementar os nós com chave (ID numérico ordenável do assento, ex: A01 -> 101, B05 -> 205), cor (RED ou BLACK), dados (fileira, número, categoria, status) e ponteiros (left, right, parent).
	• Garantir o balanceamento automático através de rotações à esquerda/direita e recoloração nas operações de inserção e remoção.
	• Manter uma árvore para assentos disponíveis (onde reservar = remover da árvore, e cancelar = inserir novamente na árvore).

2. Funcionalidades da Aplicação:
	• Mapa Visual da Sala: Grid interativo representando as fileiras e colunas do cinema, diferenciando visualmente assentos livres e reservados.
	• Reserva e Cancelamento: Ao clicar em um assento livre, removê-lo da Árvore Rubro-Negra de disponíveis. Permitir cancelar reservas para reinserir o assento na árvore.
	• Sugestão Inteligente (Sucessor/Predecessor): Caso o usuário tente selecionar um assento já ocupado ou busque o melhor lugar disponível próximo a uma posição, usar a busca de predecessor/sucessor na árvore em \(O(\log n)\).
	• Visualizador da Árvore em Tempo Real (Diferencial Didático): Exibir a estrutura da Árvore Rubro-Negra, com nós vermelhos e pretos, altura preta e caminho percorrido pela busca.
    
Requisitos Técnicos:
• Stack: HTML5, CSS3 e JavaScript (ES6+).
• Código Modular: Separar claramente a lógica da estrutura de dados (RedBlackTree.js e Node.js), a regra de negócio do cinema (CinemaManager.js) e a manipulação da interface (ui.js).
• Validação: Incluir uma função verificadora das propriedades da Árvore Rubro-Negra após cada operação para comprovar que a árvore permanece válida.

## Implementação React + Node.js

O projeto está separado em uma API Node.js/Express e uma interface React com Vite. A árvore rubro-negra é implementada do zero no backend; ela guarda somente os assentos disponíveis. As reservas ficam fora da árvore e, quando canceladas, seus assentos são reinseridos.

### Executar localmente

Requer Node.js 20.19+ ou 22.12+.

1. Abra um terminal nesta pasta e instale as dependências:

   ```sh
   npm install
   ```

2. Inicie a API:

   ```sh
   npm run server
   ```

3. Em outro terminal, inicie o React:

   ```sh
   npm run dev
   ```

4. Acesse o endereço informado pelo Vite (normalmente `http://localhost:5173`).

### Funcionalidades

- Mapa de 80 assentos em oito fileiras.
- Clique em um assento livre para reservá-lo ou em um reservado para cancelar a reserva.
- Reservas ficam salvas em `server/data/reservations.sqlite` e permanecem após reiniciar a API.
- Layout da busca no topo, mapa de assentos logo abaixo e visualização completa da árvore em seguida.
- Visualização da árvore disponível, cores dos nós, altura preta e validação das propriedades após cada operação.
- Destaque do caminho percorrido pela busca na árvore.
- Busca por código de assento (`A05` a `H10`) para verificar se está livre ou reservado e consultar assentos próximos.
- API JSON em `/api/state`, `/api/reservations` e `/api/suggestions/:id`.

### Testes e build

```sh
npm test
npm run build
```
