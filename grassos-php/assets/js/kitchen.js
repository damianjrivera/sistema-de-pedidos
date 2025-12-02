let ultimosPedidosCompletados = [];
const MAX_PEDIDOS_GUARDADOS = 5;


function updateTime() {
    const timeElement = document.getElementById('currentTime');
    const now = new Date();
    timeElement.textContent = now.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
}
setInterval(updateTime, 1000);
updateTime();

// Función para cargar los pedidos
async function cargarPedidosCocina() {
    try {
        const response = await fetch('http://localhost/grassos-php/api/pedidos.php');
        const pedidos = await response.json();
        const pedidosPendientes = pedidos.filter(pedido => 
            pedido.estado === 'pendiente' && 
            !ultimosPedidosCompletados.find(p => p.id === pedido.id)
        );
        mostrarPedidos(pedidosPendientes);
    } catch (error) {
        console.error('Error al cargar pedidos:', error);
    }
}

// Función para mostrar los pedidos
function mostrarPedidos(pedidos) {
    const contenedor = document.getElementById('pedidosCocina');
    contenedor.innerHTML = '';

    pedidos.forEach(pedido => {
        const hora = new Date(pedido.fecha_hora).toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit'
        });

        const pedidoElement = document.createElement('div');
        pedidoElement.className = 'kitchen-order';
        pedidoElement.id = `kitchen-order-${pedido.id}`;

        const itemsHtml = pedido.items
            .map(item => `<div class="kitchen-order-item">${item.nombre} x${item.cantidad}</div>`)
            .join('');

        const comentariosHtml = pedido.comentarios 
            ? `
                <div class="kitchen-order-comments">
                    <h2>Comentarios:</h2>
                    <p>${pedido.comentarios}</p>
                </div>
              `
            : '';

        pedidoElement.innerHTML = `
            <div class="kitchen-order-header">
                <span class="order-time">${hora}</span>
                <span class="order-number">Pedido #${pedido.id}</span>
            </div>
            <div class="kitchen-order-items">
                ${itemsHtml}
            </div>
            ${comentariosHtml}
            <button onclick="marcarComoPedidoPreparado(${pedido.id})" class="kitchen-ready-btn">
                Preparado
            </button>
        `;

        contenedor.appendChild(pedidoElement);
    });
}

// Función para marcar un pedido como preparado
function marcarComoPedidoPreparado(pedidoId) {
    const pedidoElement = document.getElementById(`kitchen-order-${pedidoId}`);
    if (pedidoElement) {
       
        const pedidoInfo = {
            id: pedidoId,
            contenido: pedidoElement.innerHTML,
            timestamp: new Date()
        };


        ultimosPedidosCompletados.unshift(pedidoInfo);


        if (ultimosPedidosCompletados.length > MAX_PEDIDOS_GUARDADOS) {
            ultimosPedidosCompletados.pop();
        }

        actualizarContadorPedidosRecuperables();


        pedidoElement.style.animation = 'fadeOut 0.5s';
        setTimeout(() => {
            pedidoElement.remove();
        }, 500);
    }
}


function recuperarUltimoPedido() {
    if (ultimosPedidosCompletados.length > 0) {
        const pedidoRecuperar = ultimosPedidosCompletados.shift();
        const contenedor = document.getElementById('pedidosCocina');
        
        const pedidoElement = document.createElement('div');
        pedidoElement.className = 'kitchen-order recovered';
        pedidoElement.id = `kitchen-order-${pedidoRecuperar.id}`;
        pedidoElement.innerHTML = pedidoRecuperar.contenido;
        
        contenedor.insertBefore(pedidoElement, contenedor.firstChild);
        
        actualizarContadorPedidosRecuperables();
    }
}
function actualizarContadorPedidosRecuperables() {
    const contadorElement = document.getElementById('pedidosRecuperablesCount');
    if (contadorElement) {
        contadorElement.textContent = ultimosPedidosCompletados.length;
    }
}

cargarPedidosCocina();
setInterval(cargarPedidosCocina, 10000);