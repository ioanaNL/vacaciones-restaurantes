// 👉 Ocultar splash al cargar la página
window.addEventListener('load', () => {
    const splash = document.getElementById('splash');
    if (!splash) return;
    setTimeout(() => {
        splash.classList.add('hidden');
    }, 800); // tiempo que se muestra el splash (ms)
});

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
let restauranteActual = '';

let fechaInicio = null;
let fechaFin = null;

let vacaciones = JSON.parse(localStorage.getItem("vacaciones")) || {};

const modal = document.getElementById("modalVacaciones");
const nombreEmpleadoInput = document.getElementById("nombreEmpleado");
let editIndex = null;

// 👉 referencia al contenedor del calendario
const calendarioContainer = document.getElementById('calendario-container');

document.querySelectorAll('.rest-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        restauranteActual = btn.dataset.restaurante;
        document.getElementById('titulo-rest').textContent = restauranteActual;

        if (!vacaciones[restauranteActual]) vacaciones[restauranteActual] = [];

        renderTabla();

        // Mover el calendario justo debajo del botón pulsado
        btn.insertAdjacentElement('afterend', calendarioContainer);

        // Mostrar calendario por si estaba oculto
        calendarioContainer.classList.remove('oculto');

        generarCalendario(currentMonth, currentYear);

        // Scroll suave hasta el calendario
        calendarioContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});

document.getElementById('prev').onclick = () => {
    currentMonth = (currentMonth === 0) ? 11 : currentMonth - 1;
    if (currentMonth === 11) currentYear--;
    generarCalendario(currentMonth, currentYear);
};

document.getElementById('next').onclick = () => {
    currentMonth = (currentMonth === 11) ? 0 : currentMonth + 1;
    if (currentMonth === 0) currentYear++;
    generarCalendario(currentMonth, currentYear);
};

function generarCalendario(mes, año) {
    const calendario = document.getElementById('calendario');
    calendario.innerHTML = "";

    const meses = ["Enero","Febrero","Marzo","Abril","Mayo","Junio",
    "Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

    document.getElementById('mes-ano').textContent = `${meses[mes]} ${año}`;

    // Ajuste para que la semana empiece en lunes
    let primerDia = new Date(año, mes, 1).getDay(); // 0=Domingo
    primerDia = (primerDia + 6) % 7; // convierte Lunes=0

    const diasMes = new Date(año, mes + 1, 0).getDate();

    for (let i = 0; i < primerDia; i++) {
        const empty = document.createElement('div');
        calendario.appendChild(empty);
    }

    for (let dia = 1; dia <= diasMes; dia++) {
        const celda = document.createElement('div');
        celda.classList.add('dia');
        celda.textContent = dia;

        const dateISO = `${año}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
        celda.dataset.date = dateISO;

        celda.onclick = () => seleccionarDia(celda, dia, mes, año);

        calendario.appendChild(celda);
    }

    // Pintar vacaciones guardadas en este mes/año
    pintarVacacionesMes(año, mes);
}

function seleccionarDia(celda, dia, mes, año) {
    const fecha = new Date(año, mes, dia);

    if (!fechaInicio) {
        fechaInicio = fecha;
        celda.classList.add('seleccionado');
    } else if (!fechaFin) {
        if (fecha < fechaInicio) {
            alert("La fecha final no puede ser anterior a la inicial.");
            return;
        }
        fechaFin = fecha;
        marcarRangoSeleccionActual();
        abrirModal();
    }
}

function marcarRangoSeleccionActual() {
    const celdas = document.querySelectorAll(".dia");
    celdas.forEach(c => c.classList.remove("seleccionado"));

    const startISO = aISO(fechaInicio);
    const endISO = aISO(fechaFin);

    celdas.forEach(celda => {
        const celdaDate = celda.dataset.date;
        if (celdaDate >= startISO && celdaDate <= endISO) {
            celda.classList.add("seleccionado");
        }
    });
}

function pintarVacacionesMes(año, mes) {
    if (!restauranteActual || !vacaciones[restauranteActual]) return;
    const celdas = document.querySelectorAll(".dia");

    celdas.forEach(c => c.classList.remove("rango"));

    vacaciones[restauranteActual].forEach(v => {
        const inicio = new Date(v.inicio);
        const fin = new Date(v.fin);

        let actual = new Date(inicio);

        while (actual <= fin) {
            if (actual.getFullYear() === año && actual.getMonth() === mes) {
                const iso = aISO(actual);
                const celda = document.querySelector(`.dia[data-date="${iso}"]`);
                if (celda) {
                    celda.classList.add("rango");
                    const title = celda.getAttribute("title") || "";
                    celda.setAttribute("title", (title ? title + "\n" : "") + v.empleado);
                }
            }
            actual.setDate(actual.getDate() + 1);
        }
    });
}

function abrirModal() {
    modal.classList.add("show");
}

document.getElementById("cerrarBtn").onclick = cerrar;

// 👉 NUEVO: limpiar selección temporal (las fechas solo marcadas como seleccionadas)
function limpiarSeleccionTemporal() {
    const seleccionadas = document.querySelectorAll('.dia.seleccionado');
    seleccionadas.forEach(celda => celda.classList.remove('seleccionado'));
}

function cerrar() {
    modal.classList.remove("show");

    // 👉 NUEVO: al cancelar (o cerrar) quitamos las fechas seleccionadas
    limpiarSeleccionTemporal();

    fechaInicio = null;
    fechaFin = null;
    editIndex = null;
}

document.getElementById("guardarBtn").onclick = () => {
    const empleado = nombreEmpleadoInput.value.trim();
    if (!empleado || !fechaInicio || !fechaFin) return;

    const registro = {
        empleado,
        inicio: aISO(fechaInicio),
        fin: aISO(fechaFin)
    };

    if (!vacaciones[restauranteActual]) vacaciones[restauranteActual] = [];

    if (editIndex !== null) {
        vacaciones[restauranteActual][editIndex] = registro;
    } else {
        vacaciones[restauranteActual].push(registro);
    }

    localStorage.setItem("vacaciones", JSON.stringify(vacaciones));
    renderTabla();
    nombreEmpleadoInput.value = "";
    cerrar();
    generarCalendario(currentMonth, currentYear);
};

function renderTabla() {
    const tbody = document.querySelector("#tabla-vacaciones tbody");
    tbody.innerHTML = "";

    (vacaciones[restauranteActual] || []).forEach((v, index) => {
        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td>${v.empleado}</td>
            <td>${new Date(v.inicio).toLocaleDateString()}</td>
            <td>${new Date(v.fin).toLocaleDateString()}</td>
            <td>
                <button onclick="editar(${index})">✏</button>
                <button onclick="eliminar(${index})">🗑</button>
            </td>
        `;
        tbody.appendChild(fila);
    });
}

window.editar = (index) => {
    const vac = vacaciones[restauranteActual][index];
    nombreEmpleadoInput.value = vac.empleado;
    fechaInicio = new Date(vac.inicio);
    fechaFin = new Date(vac.fin);
    editIndex = index;
    abrirModal();
};

window.eliminar = (index) => {
    vacaciones[restauranteActual].splice(index, 1);
    localStorage.setItem("vacaciones", JSON.stringify(vacaciones));
    renderTabla();
    generarCalendario(currentMonth, currentYear);
};

function aISO(fecha) {
    return fecha.toISOString().slice(0, 10);
}






