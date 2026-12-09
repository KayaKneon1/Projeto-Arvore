Sistema Web de Agendamento de Assentos de Cinema com Árvore Rubro-Negra (Red-Black Tree)

Objetivo:
Trata-se de uma aplicação web interativa em JavaScript que simula a reserva de assentos de uma sala de cinema, utilizando uma Árvore Rubro-Negra como estrutura de dados principal para gerenciar a disponibilidade e a busca de assentos.

Arquitetura e Estrutura de Dados:
1. Implementação da Árvore:
	•  Nós com chave (ID numérico ordenável do assento, ex: A01 -> 101, B05 -> 205), cor (RED ou BLACK), dados (fileira, número, categoria, status) e ponteiros (left, right, parent).
	• Balanceamento automático através de rotações à esquerda/direita e recoloração nas operações de inserção e remoção.
	• Manter uma árvore para assentos disponíveis (onde reservar = remover da árvore, e cancelar = inserir novamente na árvore).
    
Tecnologias:
• Stack: HTML5, CSS3 e JavaScript (ES6+).
• Implementação React + Node.js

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

- Clique em um assento livre para reservá-lo ou em um reservado para cancelar a reserva.
- Reservas ficam salvas em `sqlite` e permanecem após reiniciar a API.
- Visualização da árvore disponível, cores dos nós e validação das propriedades após cada operação.
- Destaque do caminho percorrido pela busca na árvore.
- Busca por código de assento (`A05` a `H10`) para verificar se está livre ou reservado e consultar assentos próximos.

### Testes e build

```sh
npm test
npm run build
```
