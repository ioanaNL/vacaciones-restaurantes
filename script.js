// 👉 Ocultar splash al cargar la página
window.addEventListener("load", () => {
    const splash = document.getElementById("splash");
    if (!splash) return;
    setTimeout(() => {
      splash.classList.add("hidden");
    }, 800); // tiempo que se muestra el splash (ms)
  });
  
  let currentMonth = new Date().getMonth();
  let currentYear = new Date().getFullYear();
  let restauranteActual = "";
  
  let fechaInicio = null;
  let fechaFin = null;
  
  let vacaciones = JSON.parse(localStorage.getItem("vacaciones")) || {};
  
  const CUPODIAS_ANUAL = 30;
  
  const modal = document.getElementById("modalVacaciones");
  const nombreEmpleadoInput = document.getElementById("nombreEmpleado");
  let editIndex = null;
  
  // contenedor calendario
  const calendarioContainer = document.getElementById("calendario-container");
  
  // buscador
  const buscadorInput = document.getElementById("buscadorInput");
  let terminoBusqueda = "";
  
  // 🎨 mapa de colores por empleado
  const employeeColors = {};
  const employeeColorPalette = [
    "#4e79a7", // azul
    "#59a14f", // verde
    "#f28e2b", // naranja suave
    "#af7aa1", // violeta
    "#76b7b2", // turquesa
    "#edc948", // amarillo suave
    "#e15759", // rojo suave
    "#ff9da7", // rosa
  ];
  
  function getColorForEmployee(nombre) {
    const key = nombre.toLowerCase();
    if (!employeeColors[key]) {
      const index =
        Object.keys(employeeColors).length % employeeColorPalette.length;
      employeeColors[key] = employeeColorPalette[index];
    }
    return employeeColors[key];
  }
  
  // buscador eventos
  if (buscadorInput) {
    buscadorInput.addEventListener("input", () => {
      terminoBusqueda = buscadorInput.value.toLowerCase().trim();
      renderTabla();
    });
  }
  
  document.querySelectorAll(".rest-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      restauranteActual = btn.dataset.restaurante;
      document.getElementById("titulo-rest").textContent = restauranteActual;
  
      if (!vacaciones[restauranteActual]) vacaciones[restauranteActual] = [];
  
      // reset buscador
      terminoBusqueda = "";
      if (buscadorInput) buscadorInput.value = "";
  
      renderTabla();
  
      // mover calendario justo debajo del botón
      btn.insertAdjacentElement("afterend", calendarioContainer);
  
      calendarioContainer.classList.remove("oculto");
  
      generarCalendario(currentMonth, currentYear);
  
      calendarioContainer.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  
  document.getElementById("prev").onclick = () => {
    currentMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    if (currentMonth === 11) currentYear--;
    generarCalendario(currentMonth, currentYear);
  };
  
  document.getElementById("next").onclick = () => {
    currentMonth = currentMonth === 11 ? 0 : currentMonth + 1;
    if (currentMonth === 0) currentYear++;
    generarCalendario(currentMonth, currentYear);
  };
  
  function generarCalendario(mes, año) {
    const calendario = document.getElementById("calendario");
    calendario.innerHTML = "";
  
    const meses = [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ];
  
    document.getElementById("mes-ano").textContent = `${meses[mes]} ${año}`;
  
    // semana empieza en lunes
    let primerDia = new Date(año, mes, 1).getDay(); // 0=Domingo
    primerDia = (primerDia + 6) % 7; // Lunes=0
  
    const diasMes = new Date(año, mes + 1, 0).getDate();
  
    for (let i = 0; i < primerDia; i++) {
      const empty = document.createElement("div");
      calendario.appendChild(empty);
    }
  
    for (let dia = 1; dia <= diasMes; dia++) {
      const celda = document.createElement("div");
      celda.classList.add("dia");
  
      // número del día dentro de span (para poder añadir iconos)
      celda.innerHTML = `<span class="dia-num">${dia}</span>`;
  
      const dateISO = `${año}-${String(mes + 1).padStart(2, "0")}-${String(
        dia
      ).padStart(2, "0")}`;
      celda.dataset.date = dateISO;
  
      celda.onclick = () => seleccionarDia(celda, dia, mes, año);
  
      calendario.appendChild(celda);
    }
  
    pintarVacacionesMes(año, mes);
  }
  
  function seleccionarDia(celda, dia, mes, año) {
    const fecha = new Date(año, mes, dia);
  
    // Caso 1: no hay inicio aún, o ya había inicio y fin (estábamos empezando una nueva selección)
    if (!fechaInicio || (fechaInicio && fechaFin)) {
      fechaInicio = fecha;
      fechaFin = null;
      limpiarSeleccionTemporal();        // quitamos selección anterior
      celda.classList.add("seleccionado");
      return;
    }
  
    // Caso 2: ya hay inicio pero no fin → elegimos fin
    if (!fechaFin) {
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
    celdas.forEach((c) => c.classList.remove("seleccionado"));
  
    const startISO = aISO(fechaInicio);
    const endISO = aISO(fechaFin);
  
    celdas.forEach((celda) => {
      const celdaDate = celda.dataset.date;
      if (celdaDate >= startISO && celdaDate <= endISO) {
        celda.classList.add("seleccionado");
      }
    });
  }
  
  function pintarVacacionesMes(año, mes) {
    if (!restauranteActual || !vacaciones[restauranteActual]) return;
    const celdas = document.querySelectorAll(".dia");
  
    // limpiar estilos anteriores
    celdas.forEach((c) => {
      c.classList.remove("rango", "conflicto");
      c.style.backgroundColor = "";
      c.style.color = "";
      c.removeAttribute("title");
      const warn = c.querySelector(".warning-icon");
      if (warn) warn.remove();
    });
  
    const listaVac = vacaciones[restauranteActual];
  
    // mapa fecha -> set de empleados
    const mapa = {};
  
    listaVac.forEach((v) => {
      const inicio = parseFechaLocal(v.inicio);
      const fin = parseFechaLocal(v.fin);
  
      let actual = new Date(inicio);
  
      while (actual <= fin) {
        if (actual.getFullYear() === año && actual.getMonth() === mes) {
          const iso = aISO(actual);
          if (!mapa[iso]) mapa[iso] = new Set();
          mapa[iso].add(v.empleado);
        }
        actual.setDate(actual.getDate() + 1);
      }
    });
  
    // aplicar estilos a cada día con vacaciones
    Object.entries(mapa).forEach(([iso, empleadosSet]) => {
      const celda = document.querySelector(`.dia[data-date="${iso}"]`);
      if (!celda) return;
  
      const empleados = Array.from(empleadosSet);
  
      if (empleados.length === 1) {
        const emp = empleados[0];
        const color = getColorForEmployee(emp);
        celda.classList.add("rango");
        celda.style.backgroundColor = color;
        celda.style.color = "#ffffff";
        celda.setAttribute("title", emp);
      } else {
        // conflicto: varios empleados el mismo día
        celda.classList.add("conflicto");
        celda.setAttribute("title", "Solapamiento: " + empleados.join(", "));
  
        // añadir icono triangular de aviso si no está
        if (!celda.querySelector(".warning-icon")) {
          const icon = document.createElement("span");
          icon.classList.add("warning-icon");
          celda.appendChild(icon);
        }
      }
    });
  }
  
  function abrirModal() {
    modal.classList.add("show");
  }
  
  document.getElementById("cerrarBtn").onclick = cerrar;
  
  // limpiar selección temporal (fechas seleccionadas pero no guardadas)
  function limpiarSeleccionTemporal() {
    const seleccionadas = document.querySelectorAll(".dia.seleccionado");
    seleccionadas.forEach((celda) => celda.classList.remove("seleccionado"));
  }
  
  function cerrar() {
    modal.classList.remove("show");
    limpiarSeleccionTemporal();
    fechaInicio = null;
    fechaFin = null;
    editIndex = null;
  }
  
  document.getElementById("guardarBtn").onclick = () => {
    const empleado = nombreEmpleadoInput.value.trim();
    if (!empleado || !fechaInicio || !fechaFin) return;
  
    const añoVac = fechaInicio.getFullYear();
  
    // 👉 días ya usados por este empleado en ese año (sin contar el registro que se edita)
    const diasUsados = calcularDiasUsados(
      restauranteActual,
      empleado,
      añoVac,
      editIndex
    );
  
    // 👉 días que tendría este nuevo periodo en ese año
    const diasNuevo = contarDiasEnAnio(fechaInicio, fechaFin, añoVac);
  
    const total = diasUsados + diasNuevo;
  
    // 👉 Comprobación de cupo
    if (total > CUPODIAS_ANUAL) {
      const continuar = confirm(
        `⚠ Este empleado superará el cupo de ${CUPODIAS_ANUAL} días en ${añoVac}.\n` +
          `Actualmente lleva ${diasUsados} días y con este periodo llegaría a ${total}.\n\n` +
          `¿Quieres guardar igualmente?`
      );
      if (!continuar) {
        return; // no guardamos
      }
    }
  
    const registro = {
      empleado,
      inicio: aISO(fechaInicio),
      fin: aISO(fechaFin),
    };
  
    if (!vacaciones[restauranteActual]) vacaciones[restauranteActual] = [];
  
    if (editIndex !== null) {
      // ✅ EDITAR: sustituimos el periodo antiguo por el nuevo
      vacaciones[restauranteActual].splice(editIndex, 1, registro);
    } else {
      // ✅ NUEVO: añadimos al final
      vacaciones[restauranteActual].push(registro);
    }
  
    localStorage.setItem("vacaciones", JSON.stringify(vacaciones));
    renderTabla();
    nombreEmpleadoInput.value = "";
  
    // dejamos de estar en modo edición
    editIndex = null;
  
    cerrar();
    generarCalendario(currentMonth, currentYear);
  };
  
  
  function renderTabla() {
    const tbody = document.querySelector("#tabla-vacaciones tbody");
    tbody.innerHTML = "";
  
    const origen = vacaciones[restauranteActual] || [];
  
    // Grupo por empleado: key = nombre en minúsculas
    const mapa = {};
  
    origen.forEach((v, idx) => {
      // aplicar filtro de buscador si hay término
      if (
        terminoBusqueda &&
        !v.empleado.toLowerCase().includes(terminoBusqueda)
      ) {
        return;
      }
  
      const key = v.empleado.toLowerCase();
      if (!mapa[key]) {
        const color = getColorForEmployee(v.empleado);
        mapa[key] = {
          nombre: v.empleado,
          color,
          periodos: [],
        };
      }
      mapa[key].periodos.push({ v, idx });
    });
  
    // Crear una fila por empleado
    Object.values(mapa).forEach((entry) => {
      const fila = document.createElement("tr");
  
      // Construir HTML de todos los periodos de ese empleado
      const periodosHtml = entry.periodos
        .map((item) => {
          const v = item.v;
          const indexReal = item.idx;
          const inicioStr = parseFechaLocal(v.inicio).toLocaleDateString();
          const finStr = parseFechaLocal(v.fin).toLocaleDateString();
  
          return `
                      <div class="periodo-item">
                          <span class="periodo-fecha">${inicioStr} – ${finStr}</span>
                          <span class="periodo-acciones">
                              <button onclick="editar(${indexReal})">✏</button>
                              <button onclick="eliminar(${indexReal})">🗑</button>
                          </span>
                      </div>
                  `;
        })
        .join("");
  
      fila.innerHTML = `
              <td>
                  <span class="color-dot" style="background:${entry.color}"></span>
                  ${entry.nombre}
              </td>
              <td colspan="3">
                  ${periodosHtml}
              </td>
          `;
  
      tbody.appendChild(fila);
    });
  }
  
  // puntito de color junto al nombre en la tabla (añade esto a tu CSS)
  const styleDot = document.createElement("style");
  styleDot.textContent = `
  .color-dot {
      display:inline-block;
      width:10px;
      height:10px;
      border-radius:50%;
      margin-right:6px;
      vertical-align:middle;
  }
  `;
  document.head.appendChild(styleDot);
  
  window.editar = (index) => {
    const vac = vacaciones[restauranteActual][index];
    nombreEmpleadoInput.value = vac.empleado;
  
    // Llevar el calendario al mes/año de esa vacación
    const ini = parseFechaLocal(vac.inicio);
    currentYear = ini.getFullYear();
    currentMonth = ini.getMonth();
    generarCalendario(currentMonth, currentYear);
  
    // Guardar cuál estamos editando
    editIndex = index;
  
    // Dejar que el usuario marque un nuevo rango
    fechaInicio = null;
    fechaFin = null;
    limpiarSeleccionTemporal();
  
    calendarioContainer.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  
  
  
  window.eliminar = (index) => {
    vacaciones[restauranteActual].splice(index, 1);
    localStorage.setItem("vacaciones", JSON.stringify(vacaciones));
    renderTabla();
    generarCalendario(currentMonth, currentYear);
  };
  
  // 👉 Devuelve cuántos días hay entre inicio y fin QUE PERTENEZCAN a ese año concreto
  function contarDiasEnAnio(inicioDate, finDate, añoObjetivo) {
    let contador = 0;
    const actual = new Date(inicioDate);
  
    while (actual <= finDate) {
      if (actual.getFullYear() === añoObjetivo) {
        contador++;
      }
      actual.setDate(actual.getDate() + 1);
    }
    return contador;
  }
  
  // 👉 Suma de días ya usados por un empleado en un año, en un restaurante
  // excludeIndex permite ignorar el registro que estamos editando (para no contarlo dos veces)
  function calcularDiasUsados(
    restaurante,
    empleado,
    añoObjetivo,
    excludeIndex = null
  ) {
    let total = 0;
    const lista = vacaciones[restaurante] || [];
  
    lista.forEach((v, idx) => {
      if (excludeIndex !== null && idx === excludeIndex) return;
      if (v.empleado.toLowerCase() !== empleado.toLowerCase()) return;
  
      const ini = parseFechaLocal(v.inicio);
      const fin = parseFechaLocal(v.fin);
      total += contarDiasEnAnio(ini, fin, añoObjetivo);
    });
  
    return total;
  }
  
  // Convierte 'YYYY-MM-DD' a Date en LOCAL, sin UTC
  function parseFechaLocal(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  
  // Convierte Date a 'YYYY-MM-DD' en LOCAL, sin UTC
  function aISO(fecha) {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, "0");
    const day = String(fecha.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  








