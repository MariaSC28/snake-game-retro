// 1. Referencias a elementos del HTML (DOM):
// Guardamos en constantes los elementos HTML que vamos a manipular desde JS para no tener que buscarlos en el documento cada vez.
const board = document.getElementById('board');
const scoreBoard = document.getElementById('scoreBoard');
const startButton = document.getElementById('start');
const gameOverSign = document.getElementById('gameOver');

// 2. Configuración y constantes del juego:
const boardSize = 10;   // El tablero es de 10 filas x 10 columnas (100 casillas: "00" a "99")
const gameSpeed = 200;  // Velocidad del juego en milisegundos (cada 200ms avanza 1 paso)

// Diccionario numérico para saber qué hay en cada celda de nuestra matriz lógica (boardSquares)
const squareTypes = {
    emptySquare: 0, // Casilla libre
    snakeSquare: 1, // Casilla ocupada por el cuerpo de la serpiente
    foodSquare: 2   // Casilla donde está la comida
};

// Como las coordenadas son strings de 2 dígitos ("filaColumna", ej: "23" = fila 2, col 3):
// - Subir 1 fila resta 10 ("23" -> "13")
// - Bajar 1 fila suma 10 ("23" -> "33")
// - Ir a la derecha suma 1 ("23" -> "24")
// - Ir a la izquierda resta 1 ("23" -> "22")
const directions = {
    ArrowUp: -10,
    ArrowDown: 10,
    ArrowRight: 1,
    ArrowLeft: -1,
};

// 3. Variables de estado de juego (cambian en cada partida o movimiento)
let snake;        // Array de strings con las coordenadas de la serpiente. Ej: ['00', '01', '02', '03']
                  // El índice 0 ('00') es la COLA y el último índice ('03') es la CABEZA.
let score;        // Número con la puntuación actual
let direction;    // String con la dirección actual ('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight')
let boardSquares; // Array de 2 dimensiones (10x10) que guarda números (0, 1 o 2) según squareTypes
let emptySquares; // Array de 1 dimensión con las coordenadas libres (ej: ['04', '05', ...])
                  // Sirve para elegir rápido y al azar dónde poner la comida sin caer encima de la serpiente.
let moveInterval; // Guarda el ID del temporizador setInterval para poder detenerlo al perder (clearInterval)

// 4. Funciones de dibujo y actualización visual

// Recorre todo el array `snake` y pinta cada coordenada con la clase 'snakeSquare'
const drawSnake = () => {
    snake.forEach(square => drawSquare(square, 'snakeSquare'));
};

/**
 * Actualiza TANTO los datos internos (arrays) COMO lo visual (HTML/CSS) de una casilla.
 * @param {string} square - Coordenada de 2 dígitos, ej: "24"
 * @param {string} type   - 'emptySquare' | 'snakeSquare' | 'foodSquare'
 */
const drawSquare = (square, type) => {
    // 1. Desestructuración de string: "24".split('') -> ['2', '4'] -> row = '2', column = '4'
    const [row, column] = square.split('');

    // 2. Actualizamos la matriz lógica (0, 1 o 2) usando el objeto squareTypes
    boardSquares[row][column] = squareTypes[type];

    // 3. Buscamos el <div> correspondiente en el HTML por su id ("24") y cambiamos su clase CSS
    const squareElement = document.getElementById(square);
    squareElement.setAttribute('class', `square ${type}`);

    // 4. Mantenemos sincronizado el array `emptySquares` (lista de casillas libres):
    if (type === 'emptySquare') {
        // Si la casilla quedó libre (por ejemplo, al avanzar la cola), la añadimos a libres
        emptySquares.push(square);
    } else {
        // Si ahora tiene serpiente o comida, la buscamos en `emptySquares` y la borramos
        const index = emptySquares.indexOf(square);
        if (index !== -1) {
            // splice(posición, cuántosBorrar) elimina ese elemento del array
            emptySquares.splice(index, 1);
        }
    }
};

// 5. Lógica de movimiento y colisiones
const moveSnake = () => {
    // Calculamos la nueva posición de la cabeza:
    // 1. snake[snake.length - 1] obtiene la posición actual de la cabeza (último elemento del array).
    // 2. Number(...) lo pasa a número y le suma directions[direction] (-10, +10, +1 o -1).
    // 3. String(...).padStart(2, '0') lo devuelve a texto de 2 dígitos (ej: 4 -> "04").
    const newSquare = String(
        Number(snake[snake.length - 1]) + directions[direction]
    ).padStart(2, '0');

    // Separamos fila y columna de esa posible nueva casilla
    const [row, column] = newSquare.split('');

    // Comprobamos si la serpiente se choca (Game Over):
    // 1. Number(newSquare) < 0: se salió por arriba (ej: "03" - 10 = "-7")
    // 2. Number(newSquare) >= boardSize * boardSize: se salió por abajo (100 o más)
    // 3. (direction === 'ArrowRight' && column == 0): estaba en col 9 ("09") y al sumar 1 pasó a col 0 ("10"), cruzando de borde
    // 4. (direction === 'ArrowLeft' && column == 9): estaba en col 0 ("10") y al restar 1 pasó a col 9 ("09")
    // 5. boardSquares[row][column] === squareTypes.snakeSquare: chocó contra su propio cuerpo
    if (
        Number(newSquare) < 0 ||
        Number(newSquare) >= boardSize * boardSize ||
        (direction === 'ArrowRight' && column == 0) ||
        (direction === 'ArrowLeft' && column == 9) ||
        boardSquares[row][column] === squareTypes.snakeSquare
    ) {
        gameOver();
    } else {
        // Movimiento válido: añadimos la nueva cabeza al final del array `snake`
        snake.push(newSquare);

        // ¿En esa casilla había comida?
        if (boardSquares[row][column] === squareTypes.foodSquare) {
            // Si comió: NO borramos la cola (así crece 1 casilla), sumamos punto y creamos nueva comida
            addFood();
        } else {
            // Si NO comió: sacamos el primer elemento del array (la cola) con .shift()
            // y pintamos esa casilla como vacía de nuevo
            const emptySquare = snake.shift();
            drawSquare(emptySquare, 'emptySquare');
        }

        // Volvemos a dibujar la serpiente con su nueva posición
        drawSnake();
    }
};

// Suma 1 punto, actualiza el marcador en pantalla y genera otra comida
const addFood = () => {
    score++;
    updateScore();
    createRandomFood();
};

// Detiene la partida cuando hay choque
const gameOver = () => {
    gameOverSign.style.display = 'block'; // Muestra el texto "Game Over"
    clearInterval(moveInterval);          // Detiene el bucle automático del movimiento
    startButton.disabled = false;         // Vuelve a habilitar el botón Start para rejugar
};

// 6. Controles de teclado
const setDirection = newDirection => {
    direction = newDirection;
};

// Escucha la tecla pulsada y evita que la serpiente dé un giro de 180º sobre sí misma
// (ej: si va hacia abajo 'ArrowDown', ignora 'ArrowUp')
const directionEvent = key => {
    switch (key.code) {
        case 'ArrowUp':
            direction != 'ArrowDown' && setDirection(key.code);
            break;
        case 'ArrowDown':
            direction != 'ArrowUp' && setDirection(key.code);
            break;
        case 'ArrowLeft':
            direction != 'ArrowRight' && setDirection(key.code);
            break;
        case 'ArrowRight':
            direction != 'ArrowLeft' && setDirection(key.code);
            break;
    }
};

// 7. Generación de comida, marcador y creación del tablero

// Elige una casilla libre aleatoria del array `emptySquares` y pone comida en ella
const createRandomFood = () => {
    // Math.random() da un decimal entre 0 y 0.999...
    // Multiplicado por emptySquares.length y redondeado hacia abajo con Math.floor()
    // nos da un índice aleatorio válido dentro del array de casillas libres.
    const randomEmptySquare = emptySquares[Math.floor(Math.random() * emptySquares.length)];
    drawSquare(randomEmptySquare, 'foodSquare');
};

// Escribe la puntuación actual dentro del HTML (<div id="scoreBoard">)
const updateScore = () => {
    scoreBoard.innerText = score;
};

// Construye los 100 <div> del tablero dentro de #board a partir de la matriz `boardSquares`
const createBoard = () => {
    // Recorremos cada fila (rowIndex de 0 a 9)
    boardSquares.forEach((row, rowIndex) => {
        // Recorremos cada columna dentro de esa fila (columnIndex de 0 a 9)
        row.forEach((column, columnIndex) => {
            const squareValue = `${rowIndex}${columnIndex}`; // Ej: "00", "01", ..., "99"
            const squareElement = document.createElement('div');
            squareElement.setAttribute('class', 'square emptySquare');
            squareElement.setAttribute('id', squareValue);
            board.appendChild(squareElement);   // Lo inserta en el HTML
            emptySquares.push(squareValue);     // Al inicio todas las casillas están vacías
        });
    });
};

// 8. IInicialización y arranque de la partida

// Prepara los valores iniciales antes de arrancar
const setGame = () => {
    snake = ['00', '01', '02', '03']; // Serpiente inicial de 4 casillas en la fila 0
    score = snake.length;             // Empieza con 4 puntos (el largo inicial)
    direction = 'ArrowRight';         // Empieza moviéndose hacia la derecha

    // Crea una matriz (array de arrays) de 10x10 rellena de ceros (squareTypes.emptySquare):
    // Array.from(Array(10), ...) crea 10 filas, y por cada fila crea un array de 10 ceros.
    boardSquares = Array.from(Array(boardSize), () => new Array(boardSize).fill(squareTypes.emptySquare));

    board.innerHTML = ''; // Limpia el tablero HTML por si había una partida anterior
    emptySquares = [];    // Vacía el registro de casillas libres
    createBoard();        // Crea las 100 casillas nuevas
};

// Función principal que se ejecuta al pulsar el botón "Start"
const startGame = () => {
    setGame();
    gameOverSign.style.display = 'none'; // Oculta "Game Over" si venía de perder
    startButton.disabled = true;         // Desactiva el botón durante la partida
    drawSnake();                         // Pinta la serpiente inicial
    updateScore();                       // Muestra el score inicial
    createRandomFood();                  // Coloca la primera comida
    document.addEventListener('keydown', directionEvent); // Activa las flechas del teclado

    // Arranca el bucle del juego: llama a moveSnake() cada `gameSpeed` milisegundos
    moveInterval = setInterval(() => moveSnake(), gameSpeed);
};

// Cuando el usuario hace clic en el botón Start, comienza el juego
startButton.addEventListener('click', startGame);