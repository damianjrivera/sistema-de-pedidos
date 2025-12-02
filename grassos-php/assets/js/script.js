let pedidoActual = {
    items: [],
    total: 0,
    subtotal: 0, 
    descuento: 0,
    estado: 'pendiente',
    estado_pago: 'no_pagado',
    comentarios: '',
    tipo: 'local' 
};

let pedidosActivos = [];

// Funciones de carga de datos
async function cargarProductos() {
    try {
        console.log('Iniciando carga de productos...');
        const response = await fetch('http://localhost/grassos-php/api/productos.php');
        console.log('Respuesta recibida:', response);
        const productos = await response.json();
        console.log('Productos obtenidos:', productos);
        
        // Ordenar productos por ID
        productos.sort((a, b) => a.id - b.id);
        
        // Separar productos en 6 grupos basados en rangos de ID
        const productosPrimerPanel = productos.filter(producto => producto.id >= 1 && producto.id < 10);
        const productosSegundoPanel = productos.filter(producto => producto.id >= 10 && producto.id < 19);
        const productosTercerPanel = productos.filter(producto => producto.id >= 19 && producto.id < 28);
        const productosCuartoPanel = productos.filter(producto => producto.id >= 28 && producto.id < 37);
        const productosQuintoPanel = productos.filter(producto => producto.id >= 37 && producto.id < 46);
        const productosSextoPanel = productos.filter(producto => producto.id >= 46);

        // Generar botones para todos los paneles
        generarBotonesProductos(productosPrimerPanel, 'productosPanel', 'products-panel');
        generarBotonesProductos(productosSegundoPanel, 'productosPanel2', 'products-panel2');
        generarBotonesProductos(productosTercerPanel, 'productosPanel3', 'products-panel3');
        generarBotonesProductos(productosCuartoPanel, 'productosPanel4', 'products-panel4');
        generarBotonesProductos(productosQuintoPanel, 'productosPanel5', 'products-panel5');
        generarBotonesProductos(productosSextoPanel, 'productosPanel6', 'products-panel6');

    } catch (error) {
        console.error('Error al cargar productos:', error);
        alert('Error al cargar los productos');
    }
}

async function cargarPedidosActivos() {
    try {
        const response = await fetch('http://localhost/grassos-php/api/pedidos.php');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Datos parseados:', data);
        
        pedidosActivos = data;
        actualizarListaPedidos();
    } catch (error) {
        console.error('Error al cargar pedidos:', error);
        console.error('Detalles completos del error:', error.stack);
        alert('Error al cargar los pedidos activos');
    }
}
function generarBotonesProductos(productos, panelId, panelClass) {
    const panel = document.getElementById(panelId);
    if (!panel) {
        console.error(`Panel con ID ${panelId} no encontrado`);
        return;
    }
    
    panel.className = panelClass;
    panel.innerHTML = '';
    
    productos.forEach(producto => {
        const btn = document.createElement('button');
        btn.className = 'product-btn';
        btn.innerHTML = `
            ${producto.nombre} 
            $${producto.precio.toFixed(2)}
        `;
        btn.onclick = () => agregarAlPedido(producto);
        panel.appendChild(btn);
    });
}

let descuentoMonto = 0;

function agregarAlPedido(producto) {
    const itemExistente = pedidoActual.items.find(item => item.id === producto.id);
    
    if (itemExistente) {
        itemExistente.cantidad += 1;
        itemExistente.subtotal = itemExistente.cantidad * itemExistente.precio;
    } else {
        pedidoActual.items.push({
            ...producto,
            cantidad: 1,
            subtotal: producto.precio
        });
    }
    
    actualizarVisualizacionPedido();
}

function eliminarDelPedido(index) {
    pedidoActual.items.splice(index, 1);
    actualizarVisualizacionPedido();
}
let descuentoAplicado = 0;

function aplicarDescuento() {
    const inputDescuento = document.getElementById('descuentoPorcentaje');
    const nuevoDescuento = Math.max(0, parseFloat(inputDescuento.value) || 0);
    
    const subtotalActual = pedidoActual.items.reduce((sum, item) => sum + item.subtotal, 0);
    descuentoAplicado = Math.min(nuevoDescuento, subtotalActual);
    pedidoActual.descuento = descuentoAplicado;
    pedidoActual.total = subtotalActual - descuentoAplicado;
    
    actualizarVisualizacionPedido();
}

let aumentoAplicado = 0;

function aplicarAumento() {
    const inputAumento = document.getElementById('aumentoPesos');
    const nuevoAumento = Math.max(0, parseFloat(inputAumento.value) || 0);
    
    // Calcular subtotal de los items
    const subtotalActual = pedidoActual.items.reduce((sum, item) => sum + item.subtotal, 0);
    
    // Manejar descuento existente
    const descuentoActual = pedidoActual.descuento || 0;
    
    // Calcular total considerando subtotal y descuento
    const totalConDescuento = subtotalActual - descuentoActual;
    
    // Calcular total final con aumento
    const totalConAumento = totalConDescuento + nuevoAumento;
    
    // Asignar el aumento al pedidoActual
    pedidoActual.aumento = nuevoAumento;
    
    // Actualizar el total
    pedidoActual.total = totalConAumento;
    
    actualizarVisualizacionPedido();
}
async function confirmarPedido() {
    pedidoActual.aumento = descuentoAplicado = parseFloat(document.getElementById('aumentoPesos').value) || 0;
    
}

// Agregar event listener para asegurar que funcione
document.addEventListener('DOMContentLoaded', () => {
    const btnAumento = document.querySelector('.apply-increase-btn');
    if (btnAumento) {
        btnAumento.addEventListener('click', aplicarAumento);
    } else {
        console.error('No se encontró el botón de aumento');
    }
});

// Función actualizada de visualización del pedido
function actualizarVisualizacionPedido() {
    const contenedor = document.getElementById('itemsPedido');
    const totalElement = document.getElementById('totalPedido');
    contenedor.innerHTML = '';
    
    // Calcular subtotal
    let subtotal = 0;
    
    pedidoActual.items.forEach((item, index) => {
        const itemSubtotal = parseFloat(item.subtotal) || 0;

        const div = document.createElement('div');
        div.className = 'order-item';
        div.innerHTML = `
            <div>
                <span>${item.nombre} x${item.cantidad}</span>
            </div>
            <div>
                <span>$${itemSubtotal.toFixed(2)}</span>
                <button class="remove-btn" onclick="eliminarDelPedido(${index})">×</button>
            </div>
        `;
        contenedor.appendChild(div);
        
        subtotal += itemSubtotal;
    });
    
    // Manejar descuento y aumento
    const descuento = parseFloat(pedidoActual.descuento) || 0;
    const aumento = parseFloat(pedidoActual.aumento) || 0;
    
    // Calcular total
    pedidoActual.total = subtotal - descuento + aumento;
    
    // Mostrar total
    totalElement.textContent = `Total: $${pedidoActual.total.toFixed(2)}`;
}

function agregarPedidoActivo(pedido) {
    const fechaActual = new Date();
    const numeroPedido = `P${fechaActual.getTime().toString().slice(-6)}`;
    
    const nuevoPedido = {
        ...pedido,
        id: numeroPedido,
        fecha: fechaActual,
        estado: 'pendiente'
    };

    pedidosActivos.unshift(nuevoPedido);
    actualizarListaPedidos();
}

function actualizarListaPedidos() {
    const grid = document.getElementById('ordersGrid');
    const countElement = document.getElementById('activeOrdersCount');
    
    grid.innerHTML = '';
    countElement.textContent = `${pedidosActivos.length} pedidos activos`;

    pedidosActivos.forEach(pedido => {
        const card = document.createElement('div');
        card.className = 'order-card';
        
        const itemsList = pedido.items 
            ? pedido.items.map(item => `${item.nombre} x${item.cantidad}`).join(', ')
            : 'Sin items';

        const fecha = pedido.fecha_hora 
            ? new Date(pedido.fecha_hora).toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit'
              })
            : 'Hora no disponible';

        // Comprobar que los valores existen antes de usar toUpperCase()
        const estadoDisplay = pedido.estado ? pedido.estado.toUpperCase() : 'PENDIENTE';
        const metodoPagoDisplay = pedido.metodo_pago ? pedido.metodo_pago.toUpperCase() : 'NO ESPECIFICADO';
        const estadoPagoDisplay = pedido.estado_pago ? pedido.estado_pago.replace('_', ' ').toUpperCase() : 'NO PAGADO';

        card.innerHTML = `
            <div class="order-card-header">
                <strong>Pedido ${pedido.id}</strong>
                <span>${fecha}</span>
            </div>
            <div class="order-card-content">
                <p>${itemsList}</p>
                ${pedido.comentarios ? `<p><small>Comentarios: ${pedido.comentarios}</small></p>` : ''}
            </div>
            <div class="order-card-footer">
                <div>
                    <span class="status-badge status-${pedido.estado || 'pendiente'}">
                        ${estadoDisplay}
                    </span>
                    <span class="status-badge status-${pedido.metodo_pago || 'no_especificado'}">
                        ${metodoPagoDisplay}
                    </span>
                    <span class="status-badge status-${pedido.estado_pago || 'no_pagado'}">
                        ${estadoPagoDisplay}
                    </span>
                    ${pedido.estado_pago === 'no_pagado' ? `
                        <button onclick="marcarComoPagado('${pedido.id}')" class="action-button pay-button">
                            Marcar Pagado
                        </button>
                    ` : ''}
                    <button onclick="editarPedido('${pedido.id}')" class="action-button edit-button">
                        Editar
                    </button>
                </div>
                <div>
                    <span><strong>Total: $${Number(pedido.total).toFixed(2)}</strong></span>
                    ${pedido.estado !== 'completado' ? `
                        <button onclick="completarPedido('${pedido.id}')" class="action-button complete-button">
                            Completar
                        </button>
                    ` : ''}
                </div>
            </div>
        `;
        
        grid.appendChild(card);
    });
}

async function cargarPedidosActivos() {
    try {
        const response = await fetch('http://localhost/grassos-php/api/pedidos.php');
        const data = await response.json();
        console.log('Datos parseados:', data);
        
        pedidosActivos = data;
        actualizarListaPedidos();
    } catch (error) {
        console.error('Error al cargar pedidos:', error);
        console.error('Detalles completos del error:', error.stack);
        alert('Error al cargar los pedidos activos');
    }
}

//Funcion para editar pedido
function editarPedido(pedidoId) {
    const idNumerico = parseInt(pedidoId);
    const pedido = pedidosActivos.find(p => p.id === idNumerico);
    
    if (!pedido) {
        console.error('Pedido no encontrado:', pedidoId);
        return;
    }
    
    const itemsProcessed = pedido.items.map(item => ({
        id: parseInt(item.id) || 0,
        nombre: item.nombre || '',
        cantidad: parseInt(item.cantidad) || 0,
        precio: parseFloat(item.precio) || 0,
        subtotal: parseFloat(item.subtotal) || 0
    }));
    
    pedidoActual = {
        id: pedido.id,
        items: itemsProcessed,
        total: parseFloat(pedido.total) || 0,
        subtotal: parseFloat(pedido.subtotal) || 0,
        descuento: parseFloat(pedido.descuento) || 0,
        aumento: parseFloat(pedido.aumento) || 0, 
        estado: pedido.estado || 'pendiente',
        estado_pago: pedido.estado_pago || 'no_pagado',
        metodo_pago: pedido.metodo_pago || '', // Añadir método de pago existente
        comentarios: pedido.comentarios || '',
        tipo: pedido.tipo || 'local'
    };

    document.querySelector('.confirm-btn').style.display = 'none';
    document.getElementById('actualizarPedidoBtn').style.display = 'block';
    const comentarios = document.getElementById('comentariosPedido');
    if (comentarios) comentarios.value = pedidoActual.comentarios;
    
    const descuento = document.getElementById('descuentoPorcentaje');
    if (descuento) descuento.value = pedidoActual.descuento;
    
    const aumento = document.getElementById('aumentoPesos');
    if (aumento) descuento.value = pedidoActual.aumento;
    
    togglePagoEstado(pedidoActual.estado_pago === 'pagado');
    
    if (pedidoActual.tipo === 'domicilio') {
        const camposDomicilio = document.getElementById('camposDomicilio');
        if (camposDomicilio) camposDomicilio.style.display = 'block';
        
        if (pedido.cliente) {
            const nombre = document.getElementById('nombreCliente');
            const telefono = document.getElementById('telefonoCliente');
            const direccion = document.getElementById('direccionCliente');
            
            if (nombre) nombre.value = pedido.cliente.nombre || '';
            if (telefono) telefono.value = pedido.cliente.telefono || '';
            if (direccion) direccion.value = pedido.cliente.direccion || '';
        }
    } else {
        const camposDomicilio = document.getElementById('camposDomicilio');
        if (camposDomicilio) camposDomicilio.style.display = 'none';
    }

    if (pedidoActual.metodo_pago) {
        document.querySelectorAll('.payment-method-btn').forEach(btn => {
            if (btn.getAttribute('data-method') === pedidoActual.metodo_pago) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    } else {
        document.querySelectorAll('.payment-method-btn').forEach(btn => {
            btn.classList.remove('active');
        });
    }
    
    actualizarVisualizacionPedido();
}

// Función para seleccionar el método de pago
function seleccionarMetodoPago(metodo, boton) {
    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Agregar la clase active al botón seleccionado
    boton.classList.add('active');
    
    // Guardar el método seleccionado
    pedidoActual.metodo_pago = metodo;

    console.log('Método de pago seleccionado:', pedidoActual.metodo_pago);
}

async function actualizarPedido() {
    if (pedidoActual.items.length === 0) {
        alert('No hay items en el pedido');
        return;
    }

    if (!pedidoActual.id) {
        alert('Error: ID de pedido no válido');
        return;
    }

    // Calcular subtotal si no existe
    const subtotal = pedidoActual.items.reduce((sum, item) => sum + Number(item.subtotal), 0);
    
    const descuento = Number(document.getElementById('descuentoPorcentaje').value || 0);
    const aumento = Number(document.getElementById('aumentoPesos').value || 0);
    const datosPedido = {
        total: Number(pedidoActual.total),
        subtotal: subtotal,
        descuento: descuento,
        aumento: aumento,
        estado: pedidoActual.estado || 'pendiente',
        estado_pago: pedidoActual.estado_pago || 'no_pagado',
        metodo_pago: pedidoActual.metodo_pago || '', // metodo de pago para todo el pedido
        comentarios: document.getElementById('comentariosPedido').value || '',
        tipo: pedidoActual.tipo || 'local',
        items: pedidoActual.items.map(item => ({
            id: item.id,
            cantidad: Number(item.cantidad),
            precio: Number(item.precio),
            subtotal: Number(item.subtotal)
        }))
    };
    try {
        // Log para debugging
        console.log('Enviando datos:', datosPedido);

        const response = await fetch(`http://localhost/grassos-php/api/pedidos.php/${pedidoActual.id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(datosPedido)
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Error del servidor (${response.status}): ${errorText}`);
        }

        const result = await response.json();
        
        // Log para debugging
        console.log('Respuesta del servidor:', result);

        if (result.success) {
            // Reiniciar el pedido
            pedidoActual = {
                items: [],
                total: 0,
                subtotal: 0,
                descuento: 0,
                aumento: 0,
                estado: 'pendiente',
                estado_pago: 'no_pagado',
                metodo_pago: '', // Resetear método de pago
                comentarios: '',
                tipo: 'local'
            };
            
            // Limpiar formulario
            document.getElementById('comentariosPedido').value = '';
            document.getElementById('descuentoPorcentaje').value = '';
            document.getElementById('aumentoPesos').value = '';
            document.querySelector('.confirm-btn').style.display = 'block';
            document.getElementById('actualizarPedidoBtn').style.display = 'none';
            document.querySelectorAll('.payment-method-btn').forEach(btn => {
                btn.classList.remove('active');
            }); 
            
            togglePagoEstado(false);
            actualizarVisualizacionPedido();
            await cargarPedidosActivos();
            
            alert('Pedido actualizado exitosamente');
            } else {
                throw new Error(result.error || 'Error al actualizar el pedido');
            }
            } catch (error) {
                console.error('Error completo:', error);
                alert(`Error al actualizar el pedido: ${error.message}`);
            }
}
// FUNCION PARA COMPLETAR EL PEDIDO
async function completarPedido(pedidoId) {
    try {
        const response = await fetch(`http://localhost/grassos-php/api/pedidos.php/${pedidoId}/estado`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ estado: 'completado' })
        });

        const result = await response.json();
        
        if (result.success) {
            await cargarPedidosActivos();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        alert('Error al completar el pedido');
        console.error(error);
    }
}

async function marcarComoPagado(pedidoId) {
    try {
        const response = await fetch(`http://localhost/grassos-php/api/pedidos.php/${pedidoId}/pago`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ estado_pago: 'pagado' })
        });
        

        const result = await response.json();
        
        if (result.success) {
            await cargarPedidosActivos();
        } else {
            throw new Error(result.error);
        }
    } catch (error) {
        console.error('Error al marcar el pedido como pagado:', error);
        alert('Error al marcar el pedido como pagado');
    }
}

function togglePagoEstado(pagado) {
    pedidoActual.estado_pago = pagado ? 'pagado' : 'no_pagado';
    const botones = document.querySelectorAll('.payment-status button');
    botones.forEach(btn => btn.classList.remove('active'));
    if (pagado) {
        document.querySelector('.status-paid').classList.add('active');
    } else {
        document.querySelector('.status-unpaid').classList.add('active');
    }
}

// Función confirmarPedido 
async function confirmarPedido() {
    if (pedidoActual.items.length === 0) {
        alert('No hay items en el pedido');
        return;
    }

    pedidoActual.comentarios = document.getElementById('comentariosPedido').value || '';

    try {
        const url = pedidoActual.id 
            ? `http://localhost/grassos-php/api/pedidos.php/${pedidoActual.id}`
            : 'http://localhost/grassos-php/api/pedidos.php';
            
        const method = pedidoActual.id ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(pedidoActual)
        });

        const result = await response.json();
        
        if (result.success) {
            // Reiniciar el pedido actual
            pedidoActual = {
                items: [],
                total: 0,
                subtotal: 0,
                descuento: 0,
                aumento: 0,
                estado: 'pendiente',
                estado_pago: 'no_pagado',
                metodo_pago: '', // Resetear método de pago
                comentarios: '',
                tipo: 'local'
            };
            
            // Reiniciar campos de manera segura
            const comentariosPedido = document.getElementById('comentariosPedido');
            const descuentoPorcentaje = document.getElementById('descuentoPorcentaje');
            const aumentoPesos = document.getElementById('aumentoPesos');
            const camposDomicilio = document.getElementById('camposDomicilio');
            const nombreCliente = document.getElementById('nombreCliente');
            const telefonoCliente = document.getElementById('telefonoCliente');
            const direccionCliente = document.getElementById('direccionCliente');
            const confirmBtn = document.querySelector('.confirm-btn');
            const actualizarPedidoBtn = document.getElementById('actualizarPedidoBtn');

            // Limpiar campos solo si existen
            if (comentariosPedido) comentariosPedido.value = '';
            if (descuentoPorcentaje) descuentoPorcentaje.value = '';
            if (aumentoPesos) aumentoPesos.value = '';
            
            // Ocultar campos de domicilio si existen
            if (camposDomicilio) camposDomicilio.style.display = 'none';
            
            // Limpiar campos de cliente si existen
            if (nombreCliente) nombreCliente.value = '';
            if (telefonoCliente) telefonoCliente.value = '';
            if (direccionCliente) direccionCliente.value = '';
            
            // Mostrar/ocultar botones de manera segura
            if (confirmBtn) confirmBtn.style.display = 'block';
            if (actualizarPedidoBtn) actualizarPedidoBtn.style.display = 'none';

            // Reiniciar estado de pago
            togglePagoEstado(false);
            
            // Actualizar visualización del pedido
            actualizarVisualizacionPedido();
            
            // Cargar pedidos activos
            await cargarPedidosActivos();
            
            alert(method === 'PUT' ? 'Pedido actualizado exitosamente' : 'Pedido confirmado exitosamente');
        } else {
            throw new Error(result.error || 'Error al procesar el pedido');
        }
    } catch (error) {
        console.error('Error al guardar el pedido:', error);
        alert('Error al guardar el pedido: ' + error.message);
    }
}

function cancelarPedido() {
    // Reiniciar el objeto de pedido actual
    pedidoActual = {
        items: [],
        total: 0,
        subtotal: 0,
        descuento: 0,
        aumento: 0,
        estado: 'pendiente',
        estado_pago: 'no_pagado',
        metodo_pago: '', // Resetear método de pago
        comentarios: '',
        tipo: 'local'
    };
    // Limpiar campos del formulario
    document.getElementById('comentariosPedido').value = '';
    document.getElementById('descuentoPorcentaje').value = '';
    document.getElementById('aumentoPesos').value = '';
    
    // Limpiar campos del domicilio si existen
    const camposDomicilio = document.getElementById('camposDomicilio');
    if (camposDomicilio) {
        camposDomicilio.style.display = 'none';
        
        // Limpiar campos específicos de domicilio
        const nombreCliente = document.getElementById('nombreCliente');
        const telefonoCliente = document.getElementById('telefonoCliente');
        const direccionCliente = document.getElementById('direccionCliente');
        
        if (nombreCliente) nombreCliente.value = '';
        if (telefonoCliente) telefonoCliente.value = '';
        if (direccionCliente) direccionCliente.value = '';
    }
    
    // Restablecer los botones
    document.querySelector('.confirm-btn').style.display = 'block';
    document.getElementById('actualizarPedidoBtn').style.display = 'none';
    document.querySelectorAll('.payment-method-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Restablecer estado de pago
    togglePagoEstado(false);
    
    // Limpiar la visualización del pedido (esto vacía la lista de items)
    const contenedor = document.getElementById('itemsPedido');
    if (contenedor) contenedor.innerHTML = '';
    
    // Actualizar el total mostrado
    const totalElement = document.getElementById('totalPedido');
    if (totalElement) totalElement.textContent = 'Total: $0.00';
    
    // Resetear el descuento aplicado
    descuentoAplicado = 0;
    
    // Asegurarnos de actualizar la visualización del pedido
    actualizarVisualizacionPedido();
}


// La función cambiarVista se actualiza para manejar el tipo de pedido
function cambiarVista(vista, event) {
    // Añadir el parámetro event para capturar el evento
    const botones = document.querySelectorAll('.nav-tabs button');
    botones.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    
    if (vista === 'cocina') {
        // Abrir la vista de cocina en una nueva ventana
        window.open('kitchen.html', 'cocina', 'width=1200,height=800');
    } 
    
    if (vista === 'pedidos') {
        
        window.open('pedidos.html', 'pedidos', 'width=1200,height=800');
    }
}

// Inicialización
window.onload = function() {
    cargarProductos();
    cargarPedidosActivos();
    
    setInterval(cargarPedidosActivos, 60000);

    document.addEventListener('DOMContentLoaded', () => {
        const btnAumento = document.querySelector('.apply-increase-btn');
        const inputAumento = document.getElementById('aumentoPesos');
    
        if (btnAumento && inputAumento) {
            btnAumento.addEventListener('click', (event) => {
                event.preventDefault(); 
                aplicarAumento();
            });
        } else {
            console.error('No se encontró el botón de aumento o el input');
        }
    });
    
    
};