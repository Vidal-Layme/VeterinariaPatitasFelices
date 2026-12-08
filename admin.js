document.addEventListener("DOMContentLoaded", () => {
  const loginGate = document.getElementById("adminLoginGate");
  const dashboard = document.getElementById("adminDashboard");
  const pageLoginForm = document.getElementById("pageAdminLoginForm");
  const btnLogout = document.getElementById("btnAdminLogout");

  function verificarSesionAdmin() {
    if (sessionStorage.getItem("pf_admin_logged") === "true") {
      loginGate.style.display = "none";
      dashboard.style.display = "block";
      const adminName = sessionStorage.getItem("pf_admin_name") || "Vidal (Dueño)";
      document.getElementById("adminWelcomeText").textContent =
          `Sesión activa: ${adminName} — Gestión integral de propietarios, mascotas, citas y consultas.`;
      renderTodoAdmin();
    } else {
      loginGate.style.display = "block";
      dashboard.style.display = "none";
    }
  }

  if (pageLoginForm) {
    pageLoginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const user = document.getElementById("pageAdminUser").value.trim().toLowerCase();
      const pass = document.getElementById("pageAdminPass").value.trim();

      if ((user === "admin" || user === "vidal") && pass === "1234") {
        sessionStorage.setItem("pf_admin_logged", "true");
        sessionStorage.setItem("pf_admin_name", user === "vidal" ? "Vidal (Dueño)" : "Administrador");
        verificarSesionAdmin();
      } else {
        alert("Login o Password incorrectos. Usa: admin (o vidal) / 1234");
      }
    });
  }

  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      sessionStorage.removeItem("pf_admin_logged");
      sessionStorage.removeItem("pf_admin_name");
      window.location.href = "index.html";
    });
  }

  // Registro interno de propietario y mascota
  const adminRegForm = document.getElementById("adminRegForm");
  if (adminRegForm) {
    adminRegForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = window.PatitasDB.get();
      const nombre = document.getElementById("admPropNombre").value.trim();
      const email = document.getElementById("admPropEmail").value.trim().toLowerCase();
      const telefono = document.getElementById("admPropTel").value.trim();
      const mascNombre = document.getElementById("admMascNombre").value.trim();
      const mascEspecie = document.getElementById("admMascEspecie").value.trim();
      const mascEdad = document.getElementById("admMascEdad").value.trim();

      let cliente = db.clientes.find((c) => c.email === email);
      if (!cliente) {
        cliente = {
          id: "cli-" + Date.now(),
          nombre,
          email,
          telefono,
          password: "123",
          fechaRegistro: new Date().toISOString().split("T")[0]
        };
        db.clientes.push(cliente);
      }

      db.mascotas.push({
        id: "mas-" + Date.now(),
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        nombre: mascNombre,
        especie: mascEspecie,
        edad: mascEdad
      });

      window.PatitasDB.save(db);
      adminRegForm.reset();
      alert("Propietario y mascota registrados correctamente.");
      renderTodoAdmin();
    });
  }

  // Agregar horario
  const formAgregarHorario = document.getElementById("formAgregarHorario");
  if (formAgregarHorario) {
    formAgregarHorario.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = document.getElementById("nuevoHorarioInput").value.trim().toUpperCase();
      if (!val) return;
      const db = window.PatitasDB.get();
      if (!db.horarios.includes(val)) {
        db.horarios.push(val);
        window.PatitasDB.save(db);
      }
      document.getElementById("nuevoHorarioInput").value = "";
      renderTodoAdmin();
    });
  }

  // Selector dinámico de mascotas en historial clínico
  const histSelectCliente = document.getElementById("histSelectCliente");
  const histSelectMascota = document.getElementById("histSelectMascota");
  if (histSelectCliente && histSelectMascota) {
    histSelectCliente.addEventListener("change", () => {
      const db = window.PatitasDB.get();
      const cliId = histSelectCliente.value;
      const mascotasCli = db.mascotas.filter((m) => m.clienteId === cliId);
      histSelectMascota.innerHTML = `<option value="">2. Selecciona una mascota...</option>`;
      mascotasCli.forEach((m) => {
        histSelectMascota.innerHTML += `<option value="${m.nombre}">${m.nombre} (${m.especie})</option>`;
      });
    });
  }

  // Guardar ficha clínica
  const formHistorialClinico = document.getElementById("formHistorialClinico");
  if (formHistorialClinico) {
    formHistorialClinico.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = window.PatitasDB.get();
      const cliId = histSelectCliente.value;
      const cliente = db.clientes.find((c) => c.id === cliId);
      const mascotaNombre = histSelectMascota.value;

      if (!cliente || !mascotaNombre) {
        alert("Selecciona un propietario y una mascota.");
        return;
      }

      db.historial.unshift({
        id: "his-" + Date.now(),
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        mascotaNombre,
        tipo: document.getElementById("histTipo").value,
        titulo: document.getElementById("histTitulo").value.trim(),
        dosis: document.getElementById("histDosis").value.trim(),
        diagnostico: document.getElementById("histDiagnostico").value.trim(),
        fecha: new Date().toISOString().split("T")[0]
      });

      window.PatitasDB.save(db);
      formHistorialClinico.reset();
      alert("Registro clínico guardado en la ficha de la mascota.");
      renderTodoAdmin();
    });
  }

  function renderTodoAdmin() {
    const db = window.PatitasDB.get();

    // Estadísticas
    document.getElementById("statClientes").textContent = db.clientes.length;
    document.getElementById("statMascotas").textContent = db.mascotas.length;
    document.getElementById("statCitasPend").textContent = db.citas.filter((c) => c.estado === "Pendiente").length;
    document.getElementById("statCitasConf").textContent = db.citas.filter((c) => c.estado === "Confirmada").length;
    document.getElementById("statMensajes").textContent = db.mensajes.length;

    // Tabla de propietarios registrados y sus mascotas
    const tablaClientes = document.getElementById("tablaClientesBody");
    tablaClientes.innerHTML = "";
    db.clientes.forEach((cli) => {
      const susMascotas = db.mascotas.filter((m) => m.clienteId === cli.id);
      const mascotasTexto = susMascotas.length
          ? susMascotas.map((m) => `<strong>${m.nombre}</strong> (${m.especie})`).join("<br>")
          : "<span style='color:#94a3b8;'>Sin mascotas aún</span>";

      tablaClientes.innerHTML += `
        <tr>
          <td><strong>${cli.nombre}</strong></td>
          <td>${cli.email}<br><small>${cli.telefono || "—"}</small></td>
          <td>${mascotasTexto}</td>
          <td>${cli.fechaRegistro}</td>
        </tr>
      `;
    });

    // Horarios
    const horariosList = document.getElementById("adminHorariosList");
    horariosList.innerHTML = "";
    db.horarios.forEach((h, idx) => {
      const chip = document.createElement("span");
      chip.className = "slot-chip";
      chip.innerHTML = `${h} <button type="button" title="Eliminar">&times;</button>`;
      chip.querySelector("button").addEventListener("click", () => {
        db.horarios.splice(idx, 1);
        window.PatitasDB.save(db);
        renderTodoAdmin();
      });
      horariosList.appendChild(chip);
    });

    // Tabla de citas
    const tablaCitas = document.getElementById("tablaCitasAdminBody");
    tablaCitas.innerHTML = db.citas.length
        ? ""
        : `<tr><td colspan="6" style="text-align:center; color:#64748b;">No hay citas registradas todavía.</td></tr>`;

    db.citas.forEach((cita) => {
      const badgeClass =
          cita.estado === "Confirmada"
              ? "badge-confirmed"
              : cita.estado === "Rechazada"
                  ? "badge-rejected"
                  : "badge-pending";

      tablaCitas.innerHTML += `
        <tr>
          <td>${cita.clienteNombre}</td>
          <td><strong>${cita.mascotaNombre}</strong></td>
          <td>${cita.servicio}</td>
          <td>${cita.fecha} — <strong>${cita.hora}</strong></td>
          <td><span class="badge-pill ${badgeClass}">${cita.estado}</span></td>
          <td style="display:flex; gap:0.4rem;">
            <button type="button" class="btn-teal" style="padding:0.35rem 0.65rem; font-size:0.78rem;" onclick="cambiarEstadoCita('${cita.id}', 'Confirmada')">Confirmar ✓</button>
            <button type="button" class="btn-coral" style="padding:0.35rem 0.65rem; font-size:0.78rem;" onclick="cambiarEstadoCita('${cita.id}', 'Rechazada')">Rechazar ✕</button>
          </td>
        </tr>
      `;
    });

    // Select de clientes para historial clínico
    histSelectCliente.innerHTML = `<option value="">1. Selecciona un propietario...</option>`;
    db.clientes.forEach((cli) => {
      histSelectCliente.innerHTML += `<option value="${cli.id}">${cli.nombre}</option>`;
    });

    // Tabla historial clínico
    const tablaHistorial = document.getElementById("tablaHistorialBody");
    tablaHistorial.innerHTML = "";
    db.historial.forEach((h) => {
      tablaHistorial.innerHTML += `
        <tr>
          <td>${h.fecha}</td>
          <td>${h.clienteNombre}<br><strong>🐾 ${h.mascotaNombre}</strong></td>
          <td><span class="badge-pill badge-confirmed">${h.tipo}</span></td>
          <td><strong>${h.titulo}</strong><br><small>${h.dosis}</small></td>
          <td>${h.diagnostico}</td>
        </tr>
      `;
    });

    // Consultas y mensajes de clientes
    const mensajesList = document.getElementById("adminMensajesList");
    mensajesList.innerHTML = db.mensajes.length
        ? ""
        : `<p style="color:#64748b;">No hay consultas recibidas todavía.</p>`;

    db.mensajes.forEach((msg) => {
      const card = document.createElement("div");
      card.style.cssText = `
        border: 1.5px solid ${msg.leido ? "#e2e8f0" : "#14967f"};
        background: ${msg.leido ? "#f8fafc" : "#e6f5f2"};
        border-radius: 12px;
        padding: 1rem 1.25rem;
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        flex-wrap: wrap;
      `;
      card.innerHTML = `
        <div>
          <div style="font-weight: 700; color: #1e293b;">
            ${msg.nombre} <span style="font-weight:400; color:#526375;">(${msg.email})</span>
            ${msg.leido ? '<span class="badge-pill" style="background:#e2e8f0; color:#475569;">Leído</span>' : '<span class="badge-pill badge-pending">Nueva Consulta</span>'}
          </div>
          <div style="font-size: 0.84rem; color: #0f7664; font-weight: 600; margin-top: 0.2rem;">Asunto: ${msg.asunto || "Consulta General"} • ${msg.fecha}</div>
          <p style="margin-top: 0.45rem; font-size: 0.92rem; color: #1e293b;">"${msg.texto}"</p>
        </div>
        <div style="display:flex; gap:0.5rem;">
          <button type="button" class="btn-teal" style="padding:0.4rem 0.75rem; font-size:0.8rem;" onclick="marcarMensajeLeido('${msg.id}')">Marcar Leído ✓</button>
          <button type="button" class="btn-coral" style="padding:0.4rem 0.75rem; font-size:0.8rem;" onclick="borrarMensaje('${msg.id}')">Borrar</button>
        </div>
      `;
      mensajesList.appendChild(card);
    });
  }

  window.cambiarEstadoCita = (id, nuevoEstado) => {
    const db = window.PatitasDB.get();
    const cita = db.citas.find((c) => c.id === id);
    if (cita) {
      cita.estado = nuevoEstado;
      window.PatitasDB.save(db);
      renderTodoAdmin();
    }
  };

  window.marcarMensajeLeido = (id) => {
    const db = window.PatitasDB.get();
    const msg = db.mensajes.find((m) => m.id === id);
    if (msg) {
      msg.leido = true;
      window.PatitasDB.save(db);
      renderTodoAdmin();
    }
  };

  window.borrarMensaje = (id) => {
    const db = window.PatitasDB.get();
    db.mensajes = db.mensajes.filter((m) => m.id !== id);
    window.PatitasDB.save(db);
    renderTodoAdmin();
  };

  verificarSesionAdmin();
});