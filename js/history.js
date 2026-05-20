let historyEntries = []; // historial en memoria
let historyList = null; // referencia al contenedor HTML
let clearHistoryButton = null; // botón de vaciado

const fallbackHistoryMarkup = `
<aside class="history-panel p-4 shadow-lg rounded-4">
  <div class="d-flex justify-content-between align-items-center mb-3">
    <h2 class="mb-0">Historial</h2>
    <button class="btn btn-outline-light btn-sm" id="clear-history">Vaciar</button>
  </div>
  <ul class="history-list list-unstyled" id="history-list"></ul>
</aside>
`; // plantilla si falla carga externa

export async function initializeHistoryPanel(rootElement) {
  if (!rootElement) return; // sin contenedor no sigue
  try {
    const response = await fetch('history.html'); // traer plantilla
    if (!response.ok) throw new Error('No se pudo cargar history.html'); // fallback
    const template = await response.text(); // HTML en texto
    rootElement.innerHTML = template; // inyectar plantilla
  } catch (error) {
    rootElement.innerHTML = fallbackHistoryMarkup; // usar respaldo
  }

  historyList = rootElement.querySelector('#history-list'); // buscar lista
  clearHistoryButton = rootElement.querySelector('#clear-history'); // buscar botón

  if (clearHistoryButton) {
    clearHistoryButton.addEventListener('click', () => {
      clearHistoryEntries(); // vaciar historial
      rootElement.dispatchEvent(new CustomEvent('history:cleared')); // evento externo
    });
  }

  renderHistory(); // mostrar historial
}

function renderHistory() {
  if (!historyList) return; // si no hay lista no dibuja
  historyList.innerHTML = ''; // limpiar contenido previo
  historyEntries.forEach((entry) => {
    const listItem = document.createElement('li'); // crear fila
    listItem.className = 'history-item'; // clase de estilo
    listItem.textContent = entry; // poner texto
    historyList.appendChild(listItem); // agregar al DOM
  });
}

export function addHistoryEntry(entry) {
  historyEntries.unshift(entry); // entrar al inicio
  if (historyEntries.length > 10) {
    historyEntries.pop(); // limitar a 10
  }
  renderHistory(); // actualizar vista
}

export function clearHistoryEntries() {
  historyEntries = []; // limpiar memoria
  renderHistory(); // repintar lista
}
