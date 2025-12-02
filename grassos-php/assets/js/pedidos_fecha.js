document.addEventListener('DOMContentLoaded', function() {
    // Configurar el selector de fecha
    const fechaInput = document.getElementById('fecha');
    const flatpickrInstance = flatpickr(fechaInput, {
        dateFormat: "Y-m-d",
        locale: "es",
        maxDate: "today",
        defaultDate: new Date()
    });

    // Mostrar fecha actual en el título
    document.getElementById('fechaSeleccionada').textContent = fechaInput.value || new Date().toISOString().split('T')[0];

    // Cargar pedidos iniciales
    cargarPedidos(fechaInput.value || new Date().toISOString().split('T')[0]);

    // Evento para buscar pedidos por fecha
    document.getElementById('buscarBtn').addEventListener('click', function() {
        const fecha = fechaInput.value;
        if (fecha) {
            document.getElementById('fechaSeleccionada').textContent = fecha;
            cargarPedidos(fecha);
        } else {
            alert('Por favor seleccione una fecha válida');
        }
    });

    // Evento para exportar a Excel
    document.getElementById('exportarBtn').addEventListener('click', function() {
        exportarAExcel();
    });
});

function cargarPedidos(fecha) {
    const url = `http://localhost/grassos-php/api/pedidos_por_fecha.php?fecha=${fecha}`;
    console.log("Intentando cargar desde:", url);

    // Mostrar spinner
    toggleBuscarBoton(true);

    fetch(url)
        .then(response => {
            console.log("Respuesta recibida:", response);
            return response.json();
        })
        .then(data => {
            if (data.success) {
                mostrarPedidos(data.detalles, fecha);
            } else {
                mostrarError(data.error);
            }
        })
        .catch(error => {
            mostrarError('Error al cargar los pedidos: ' + error.message);
        })
        .finally(() => {
            // Ocultar spinner
            toggleBuscarBoton(false);
        });
}

function toggleBuscarBoton(loading) {
    const spinner = document.getElementById('spinnerBuscar');
    const texto = document.getElementById('textoBuscar');
    const boton = document.getElementById('buscarBtn');

    if (loading) {
        spinner.classList.remove('d-none');
        texto.textContent = 'Cargando...';
        boton.disabled = true;
    } else {
        spinner.classList.add('d-none');
        texto.textContent = 'Buscar';
        boton.disabled = false;
    }
}

function mostrarPedidos(detalles, fecha) {
    const container = document.getElementById('pedidosContainer');
    const totalGeneralElement = document.getElementById('totalGeneral');
    container.innerHTML = '';
    totalGeneralElement.textContent = '';

    if (!detalles || detalles.length === 0) {
        container.innerHTML = `
            <div class="no-data">
                <p class="mb-0">No hay pedidos para la fecha ${fecha}</p>
            </div>
        `;
        return;
    }

    const pedidosPorId = {};
    let totalVentasDia = 0;
    let totalAumentosDia = 0;
    let totalDescuentosDia = 0;

    detalles.forEach(detalle => {
        if (!pedidosPorId[detalle.pedido_id]) {
            pedidosPorId[detalle.pedido_id] = {
                id: detalle.pedido_id,
                hora: detalle.hora_pedido,
                tipo: detalle.tipo,
                estado: detalle.estado,
                estado_pago: detalle.estado_pago,
                comentarios: detalle.comentarios,
                productos: [],
                subtotal: 0,
                aumento: parseFloat(detalle.aumento || 0),
                descuento: parseFloat(detalle.descuento || 0),
                total: 0
            };
        }

        const subtotalProducto = detalle.cantidad * detalle.precio_unitario;
        pedidosPorId[detalle.pedido_id].productos.push({
            nombre: detalle.producto_nombre,
            cantidad: detalle.cantidad,
            precio: detalle.precio_unitario,
            subtotal: subtotalProducto
        });

        pedidosPorId[detalle.pedido_id].subtotal += subtotalProducto;
    });

    Object.values(pedidosPorId).forEach(pedido => {
        pedido.total_final = pedido.subtotal + pedido.aumento - pedido.descuento;

        totalVentasDia += pedido.total_final;
        totalAumentosDia += pedido.aumento;
        totalDescuentosDia += pedido.descuento;
    });

    const pedidosArray = Object.values(pedidosPorId);
    pedidosArray.sort((a, b) => a.hora.localeCompare(b.hora));

    pedidosArray.forEach(pedido => {
        const pedidoElement = document.createElement('div');
        pedidoElement.className = 'pedido-container';

        let estadoClass = '';
        switch (pedido.estado) {
            case 'pendiente': estadoClass = 'estado-pendiente'; break;
            case 'preparando': estadoClass = 'estado-preparando'; break;
            case 'listo': estadoClass = 'estado-listo'; break;
            case 'completado': estadoClass = 'estado-completado'; break;
            default: estadoClass = '';
        }

        let pagoClass = pedido.estado_pago === 'pagado' ? 'pago-completado' : 'pago-pendiente';

        pedidoElement.innerHTML = `
            <div class="pedido-header">
                <div class="row align-items-center">
                    <div class="col-md-6">
                        <h5>Pedido #${pedido.id} <small class="text-muted">(${pedido.hora})</small></h5>
                        <p class="mb-0">
                            <span class="badge ${estadoClass}">${capitalizarPrimeraLetra(pedido.estado)}</span>
                            <span class="badge ${pagoClass}">${pedido.estado_pago === 'pagado' ? 'Pagado' : 'Pendiente de pago'}</span>
                            <span class="badge bg-secondary">${capitalizarPrimeraLetra(pedido.tipo)}</span>
                        </p>
                    </div>
                    <div class="col-md-6 text-md-end">
                        <h6 class="mb-0">Subtotal: $${pedido.subtotal.toFixed(2)}</h6>
                        <p class="mb-0 aumento-descuento">
                            ${pedido.aumento > 0 ? `Aumento: +$${pedido.aumento.toFixed(2)}` : ''}
                            ${pedido.descuento > 0 ? `Descuento: -$${pedido.descuento.toFixed(2)}` : ''}
                        </p>
                        <h6 class="total-final">Total Final: $${pedido.total_final.toFixed(2)}</h6>
                        ${pedido.comentarios ? `<p class="mb-0 small text-muted">Comentarios: ${pedido.comentarios}</p>` : ''}
                    </div>
                </div>
            </div>
            <div class="productos-container">
                <div class="row fw-bold mb-2">
                    <div class="col-6">Producto</div>
                    <div class="col-2 text-center">Cantidad</div>
                    <div class="col-2 text-end">Precio</div>
                    <div class="col-2 text-end">Subtotal</div>
                    
                </div>
                ${pedido.productos.map(producto => `
                    <div class="row producto-item">
                        <div class="col-6">${producto.nombre}</div>
                        <div class="col-2 text-center">${producto.cantidad}</div>
                        <div class="col-2 text-end">$${parseFloat(producto.precio).toFixed(2)}</div>
                        <div class="col-2 text-end">$${parseFloat(producto.subtotal).toFixed(2)}</div>
                    </div>
                `).join('')}
            </div>
        `;

        container.appendChild(pedidoElement);
    });

    // Mostrar total general en la página
    totalGeneralElement.innerHTML = `
        
        <div class="aumento-descuento">
            ${totalAumentosDia > 0 ? `Aumentos totales: +$${totalAumentosDia.toFixed(2)}` : ''}
            
        </div>
        <div class="aumento-descuento">
        ${totalDescuentosDia > 0 ? `Descuentos totales: -$${totalDescuentosDia.toFixed(2)}` : ''}
        </div>
        <div>Subtotal: $${(totalVentasDia - totalAumentosDia + totalDescuentosDia).toFixed(2)}</div>
        <div class="total-final">Total Diario: $${totalVentasDia.toFixed(2)}</div>
    `;
}

function mostrarError(mensaje) {
    const container = document.getElementById('pedidosContainer');
    container.innerHTML = `
        <div class="alert alert-danger" role="alert">
            ${mensaje}
        </div>
    `;
}

function capitalizarPrimeraLetra(texto) {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function exportarAExcel() {
    const container = document.getElementById('pedidosContainer');
    if (container.querySelector('.no-data')) {
        alert('No hay datos para exportar');
        return;
    }

    const fecha = document.getElementById('fechaSeleccionada').textContent;

    const data = [];
    // ENCABEZADOS DEL EXCEL
    data.push([
        'Pedido #', 'Hora', 
        'Producto', 'Cantidad', 'Precio', 'Subtotal', 
        'Aumento', 'Descuento', 'Total Final', 
        'Comentarios'
    ]);

    let totalVentasDia = 0;
    let totalAumentosDia = 0;
    let totalDescuentosDia = 0;
    let pedidosContabilizados = new Set(); 

    const pedidos = container.querySelectorAll('.pedido-container');
    pedidos.forEach(pedidoElement => {
        const pedidoHeader = pedidoElement.querySelector('.pedido-header');
        const pedidoId = pedidoHeader.querySelector('h5').textContent.split('#')[1].split(' ')[0];
        const hora = pedidoHeader.querySelector('small').textContent.replace(/[()]/g, '');
        

        const subtotal = parseFloat(pedidoHeader.querySelector('h6:first-child').textContent.replace('Subtotal: $', ''));
        const aumentoDesc = pedidoHeader.querySelector('.aumento-descuento');
        const aumento = aumentoDesc.textContent.includes('Aumento') 
            ? parseFloat(aumentoDesc.textContent.match(/Aumento: \+\$(\d+\.\d+)/)[1]) 
            : 0;
        const descuento = aumentoDesc.textContent.includes('Descuento') 
            ? parseFloat(aumentoDesc.textContent.match(/Descuento: -\$(\d+\.\d+)/)[1]) 
            : 0;
        const totalFinal = parseFloat(pedidoHeader.querySelector('.total-final').textContent.replace('Total Final: $', ''));

        const comentariosElement = pedidoHeader.querySelector('.small');
        const comentarios = comentariosElement ? comentariosElement.textContent.replace('Comentarios: ', '') : '';

        if (!pedidosContabilizados.has(pedidoId)) {
            totalVentasDia += totalFinal;
            totalAumentosDia += aumento;
            totalDescuentosDia += descuento;
            pedidosContabilizados.add(pedidoId);
        }

        const productos = pedidoElement.querySelectorAll('.producto-item');
        productos.forEach(producto => {
            const columnas = producto.querySelectorAll('div');
            const nombreProducto = columnas[0].textContent;
            const cantidad = columnas[1].textContent;
            const precio = columnas[2].textContent.replace('$', '');
            const subtotalProducto = columnas[3].textContent.replace('$', '');

            data.push([
                pedidoId, hora, 
                nombreProducto, cantidad, precio, subtotalProducto, 
                aumento > 0 ? aumento : '', 
                descuento > 0 ? descuento : '', 
                totalFinal, 
                comentarios
            ]);
        });
    });

    data.push([]);
    data.push([
        'Subtotal:', `$${(totalVentasDia - totalAumentosDia + totalDescuentosDia).toFixed(2)}`, 
        'Aumento total:', `$${totalAumentosDia.toFixed(2)}`,
        'Descuento total:', `$${totalDescuentosDia.toFixed(2)}`,
        'Total:', `$${totalVentasDia.toFixed(2)}`
    ]);

    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.aoa_to_sheet(data);

    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pedidos');

    XLSX.writeFile(workbook, `Pedidos_${fecha}.xlsx`);
}
