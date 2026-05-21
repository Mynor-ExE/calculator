import { initializeHistoryPanel, addHistoryEntry } from './history.js'; // importar historial

const screen = document.getElementById('screen'); // pantalla principal
const buttons = document.querySelectorAll('.btn-grid'); // botones de la calculadora
const historyRoot = document.getElementById('history-root'); // contenedor historial
const matrixCanvas = document.getElementById('matrix'); // canvas Matrix
const ctx = matrixCanvas.getContext('2d'); // contexto del canvas
const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); // audio de botón

let currentValue = '0'; // valor actual en pantalla
let operator = null; // operador activo
let previousValue = null; // valor anterior
let shouldResetScreen = false; // reset después de operación
let isOn = true; // estado encendida
let columns = []; // columnas Matrix
let activeButtonTimeout = null; // temporizador de botón
const fontSize = 18; // tamaño fuente Matrix
const matrixChars = '01[]{}<>+-*/\|@#$%^&*ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // caracteres Matrix

const invalidKeyToastEl = document.getElementById('keyboardToast'); // toast de error
const invalidKeyToast = invalidKeyToastEl && window.bootstrap ? new window.bootstrap.Toast(invalidKeyToastEl, { autohide: true, delay: 1800 }) : null; // instancia bootstrap
const successToastEl = document.getElementById('successToast'); // toast de éxito
const successToast = successToastEl && window.bootstrap ? new window.bootstrap.Toast(successToastEl, { autohide: true, delay: 3000 }) : null; // instancia bootstrap

const keyMap = {
  '+': 'add',
  '-': 'subtract',
  '*': 'multiply',
  '/': 'divide',
  Enter: 'equals',
  '=': 'equals',
  Backspace: 'backspace',
  Delete: 'clear',
  Escape: 'clear',
  '%': 'percent',
}; // mapa de teclas

function updateScreen() {
  screen.textContent = currentValue; // escribir pantalla
}

function resetCalculator() {
  currentValue = '0'; // reset valor
  operator = null; // limpiar operador
  previousValue = null; // limpiar anterior
  shouldResetScreen = false; // no reset hasta next
  isOn = true; // encender
  screen.classList.remove('off'); // estilo activo
  updateScreen(); // actualizar vista
}

function turnOffCalculator() {
  currentValue = ''; // pantalla vacía
  operator = null; // limpiar operador
  previousValue = null; // limpiar anterior
  shouldResetScreen = false; // no reset
  isOn = false; // apagar
  screen.classList.add('off'); // estilo apagado
  screen.textContent = ''; // limpiar pantalla
}

function playBeep() {
  if (audioCtx.state === 'suspended') {
    audioCtx.resume(); // reanudar audio si está pausado
  }

  const oscillator = audioCtx.createOscillator(); // crear tono
  const gain = audioCtx.createGain(); // controlar volumen
  oscillator.type = 'triangle'; // forma de onda
  oscillator.frequency.value = 880; // frecuencia
  gain.gain.value = 0.05; // volumen bajo

  oscillator.connect(gain); // conectar audio
  gain.connect(audioCtx.destination); // salida
  oscillator.start(); // iniciar sonido
  oscillator.stop(audioCtx.currentTime + 0.05); // detener pronto
  gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.05); // fundido
}

function highlightButton(button) {
  if (!button) return; // no hace nada sin botón
  button.classList.add('active'); // destacar
  clearTimeout(activeButtonTimeout); // cancelar previo
  activeButtonTimeout = setTimeout(() => button.classList.remove('active'), 140); // quitar foco
}

function formatResult(value) {
  return Number.parseFloat(value.toPrecision(12)).toString(); // formato resultado
}

function appendNumber(number) {
  if (!isOn) return; // no activo
  if (currentValue === 'Error' || shouldResetScreen) {
    currentValue = number === '.' ? '0.' : number; // iniciar nuevo valor
    shouldResetScreen = false; // continuar entrada
    return;
  }
  if (number === '.' && currentValue.includes('.')) return; // evitar doble punto
  if (currentValue === '0' && number !== '.') {
    currentValue = number; // reemplazar cero inicial
    return;
  }
  currentValue += number; // agregar dígito
}

function chooseOperator(op) {
  if (!isOn) return; // no activo
  if (currentValue === 'Error') {
    currentValue = '0'; // reset de error
  }
  if (operator !== null && !shouldResetScreen) {
    compute(); // calcular si ya había operador
  }
  if (operator !== null && shouldResetScreen) {
    operator = op; // cambiar operador
    return;
  }
  previousValue = currentValue; // guardar primer operando
  operator = op; // guardar operador
  shouldResetScreen = true; // preparar nueva entrada
}

function compute() {
  if (!isOn || operator === null || previousValue === null) return; // condiciones mínimas
  if (currentValue === 'Error') return; // no operar error
  const prev = parseFloat(previousValue); // convertir primer número
  const current = parseFloat(currentValue); // convertir segundo número
  let result = null; // resultado temporal
  let symbol = ''; // símbolo para historial
  // OPERACIONES DE LA CALCULADORA
  switch (operator) {
    case 'add':
      result = prev + current;
      symbol = '+';
      break;
    case 'subtract':
      result = prev - current;
      symbol = '-';
      break;
    case 'multiply':
      result = prev * current;
      symbol = '×';
      break;
    case 'divide':
      symbol = '÷';
      result = current === 0 ? null : prev / current;
      break;
    default:
      return;
  }
  const leftOperand = previousValue; // operando original
  const rightOperand = currentValue; // operando actual
  if (result === null || !Number.isFinite(result)) {
    currentValue = 'Error'; // mostrar error
    addHistoryEntry(`${leftOperand} ${symbol} ${rightOperand} = Error`); // guardar error
  } else {
    const formatted = formatResult(result); // formatear resultado
    currentValue = formatted; // guardar pantalla
    addHistoryEntry(`${leftOperand} ${symbol} ${rightOperand} = ${formatted}`); // historial correcto
    let successMessage = '[ÉXITO]: Operación de cálculo exitosa.'; // mensaje por defecto
    if (operator === 'add') {
      successMessage = '[ÉXITO]: Operación de suma exitosa.';
    } else if (operator === 'subtract') {
      successMessage = '[ÉXITO]: Operación de resta exitosa.';
    } else if (operator === 'multiply') {
      successMessage = '[ÉXITO]: Operación de multiplicación exitosa.';
    } else if (operator === 'divide') {
      successMessage = '[ÉXITO]: Operación de división exitosa.';
    }
    showSuccessToast(successMessage); // mostrar toast de éxito
  }
  operator = null; // limpiar operador
  previousValue = null; // limpiar anterior
  shouldResetScreen = true; // siguiente entrada reinicia
}

function applySquareRoot() {
  if (!isOn || currentValue === 'Error') return; // validar estado
  const value = parseFloat(currentValue); // valor numérico
  if (Number.isNaN(value) || value < 0) {
    currentValue = 'Error'; // error matemático
  } else {
    currentValue = formatResult(Math.sqrt(value)); // calcular raíz
    addHistoryEntry(`√${value} = ${currentValue}`); // historial raíz
  }
  shouldResetScreen = true; // prepara entrada nueva
}

function applyPercentage() {
  if (!isOn || currentValue === 'Error') return; // validar
  const value = parseFloat(currentValue); // convertir
  if (Number.isNaN(value)) return; // no numérico
  currentValue = formatResult(value / 100); // calcular porcentaje
  addHistoryEntry(`${value}% = ${currentValue}`); // historial porcentaje
  shouldResetScreen = true; // siguiente entrada reset
}

function clearEntry() {
  if (!isOn) return; // validar estado
  currentValue = '0'; // reset entrada
  shouldResetScreen = false; // continuar
}

function backspace() {
  if (!isOn) return; // validar
  if (currentValue === 'Error' || shouldResetScreen) {
    currentValue = '0'; // reset cuando error o reinicio
    shouldResetScreen = false;
    return;
  }
  if (currentValue.length <= 1) {
    currentValue = '0'; // borrar último dígito
    return;
  }
  currentValue = currentValue.slice(0, -1); // quitar carácter
}

function showInvalidKeyToast() {
  if (!invalidKeyToast) return; // validar instancia
  invalidKeyToast.show(); // mostrar error
}

function showSuccessToast(message) {
  const toastEl = successToastEl || document.getElementById('successToast'); // obtener toast
  if (!toastEl) return; // si no existe salir
  const body = toastEl.querySelector('.toast-body'); // cuerpo de texto
  if (body) {
    body.textContent = message; // actualizar mensaje
  }
  if (successToast) {
    successToast.show(); // mostrar con bootstrap
    return;
  }
  toastEl.classList.add('show'); // fallback mostrar elemento
  setTimeout(() => toastEl.classList.remove('show'), 3000); // ocultar tras 3s
}

function getButtonForKey(key) {
  if (!key) return null; // sin tecla no hay botón
  const normalized = key === 'Enter' ? '=' : key; // normalizar enter
  return Array.from(buttons).find((button) => {
    if (button.dataset.value && button.dataset.value === normalized) {
      return true; // coincide valor
    }
    if (button.dataset.action && keyMap[key] === button.dataset.action) {
      return true; // coincide acción
    }
    return false; // no coincide
  });
}

function handleAction(action, value) {
  if (!isOn && action !== 'on') return; // solo ON mueve calc
  switch (action) {
    case 'on':
      resetCalculator();
      break;
    case 'off':
      turnOffCalculator();
      break;
    case 'clear':
      clearEntry();
      break;
    case 'backspace':
      backspace();
      break;
    case 'percent':
      applyPercentage();
      break;
    case 'sqrt':
      applySquareRoot();
      break;
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
      chooseOperator(action);
      break;
    case 'equals':
      compute();
      break;
    case '.':
      appendNumber('.');
      break;
    default:
      if (value !== undefined) {
        appendNumber(value); // número normal
      }
      break;
  }
  updateScreen(); // refrescar pantalla
}

function handleKey(event) {
  const allowedKeys = new Set([
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    '.', '+', '-', '*', '/', 'Enter', '=', 'Backspace', 'Delete', 'Escape', '%',
  ]); // teclas válidas
  const key = event.key; // tecla presionada
  if (!allowedKeys.has(key)) {
    event.preventDefault(); // bloquear letra
    const toastEl = document.getElementById('keyboardToast'); // toast error
    if (toastEl) {
      try {
        if (typeof bootstrap !== 'undefined') {
          const bToast = bootstrap.Toast.getOrCreateInstance(toastEl);
          bToast.show(); // mostrar error
        } else {
          throw new Error('Bootstrap no disponible');
        }
      } catch (error) {
        toastEl.classList.add('show');
        setTimeout(() => toastEl.classList.remove('show'), 3000);
      }
    }
    return;
  }
  const button = getButtonForKey(key); // localizar botón
  if (!button) {
    const toastEl = document.getElementById('keyboardToast');
    if (toastEl) {
      try {
        if (typeof bootstrap !== 'undefined') {
          const bToast = bootstrap.Toast.getOrCreateInstance(toastEl);
          bToast.show();
        } else {
          throw new Error('Bootstrap no disponible');
        }
      } catch (error) {
        toastEl.classList.add('show');
        setTimeout(() => toastEl.classList.remove('show'), 3000);
      }
    }
    return;
  }
  event.preventDefault(); // evitar evento nativo
  playBeep(); // sonido al presionar
  button.classList.add('btn-active'); // efecto botón
  const value = button.dataset.value; // valor del botón
  const action = button.dataset.action; // acción del botón
  handleAction(action, value); // ejecutar lógica
}

function handleKeyUp(event) {
  const button = getButtonForKey(event.key); // botón liberado
  if (button) {
    button.classList.remove('btn-active'); // quitar efecto
    button.classList.remove('active'); // quitar active
  }
}

function resizeMatrix() {
  matrixCanvas.width = window.innerWidth; // ajustar ancho
  matrixCanvas.height = window.innerHeight; // ajustar alto
  const columnsCount = Math.floor(matrixCanvas.width / fontSize); // columnas según ancho
  columns = Array(columnsCount).fill(1); // reiniciar columnas
}

function drawMatrix() {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)'; // fondo semi
  ctx.fillRect(0, 0, matrixCanvas.width, matrixCanvas.height); // limpiar canvas
  ctx.fillStyle = '#00ff41'; // color Matrix
  ctx.font = `${fontSize}px monospace`; // fuente del código
  columns.forEach((y, index) => {
    const text = matrixChars.charAt(Math.floor(Math.random() * matrixChars.length)); // carácter aleatorio
    const x = index * fontSize; // posición X
    ctx.fillText(text, x, y * fontSize); // dibujar carácter
    if (y * fontSize > matrixCanvas.height && Math.random() > 0.975) {
      columns[index] = 0; // reiniciar columna ocasionalmente
    }
    columns[index] += 1; // avanzar columna
  });
  requestAnimationFrame(drawMatrix); // animar continuamente
}

function bindButtonEvents() {
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      playBeep(); // sonido click
      highlightButton(button); // efecto visual
      const value = button.dataset.value; // valor botón
      const action = button.dataset.action; // acción del botón
      handleAction(action, value); // procesar botón
    });
  });
}

async function bootstrap() {
  await initializeHistoryPanel(historyRoot); // cargar historial
  bindButtonEvents(); // activar botones
  window.addEventListener('keydown', handleKey); // teclado presionar
  window.addEventListener('keyup', handleKeyUp); // teclado soltar
  window.addEventListener('resize', resizeMatrix); // ajustar canvas
  resizeMatrix(); // inicializar canvas
  drawMatrix(); // iniciar animación Matrix
  resetCalculator(); // poner pantalla en cero
}

window.addEventListener('load', bootstrap); // arrancar al cargar
