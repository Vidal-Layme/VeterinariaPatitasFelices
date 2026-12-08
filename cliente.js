document.addEventListener("DOMContentLoaded", () => {
  const authSection = document.getElementById("clienteAuthSection");
  const dashboard = document.getElementById("clienteDashboard");

  function getClienteActual() {
    const cliId = sessionStorage.getItem("pf_cliente_id");
    if (!cliId) return null;
    const db = window.PatitasDB.get();
    return db.clientes.find((c) => c.id === cliId) || null;
  }

  function actualizarVistaCliente() {
    const cliente = getClienteActual();
    if (cliente) {
      authSection.style.display = "none";
      dashboard.style.display = "block";
      document.getElementById("clienteSaludo").textContent = `Hola, ${cliente.nombre} 🐾`;
      renderDatosCliente(cliente);
    } else {
      authSection.style.display = "grid";
      dashboard.style.display = "none";
    }
  }

  // Registro en cliente.html
  const regForm = document.getElementById("pageCliRegForm");
  if (regForm) {
    regForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = window.PatitasDB.get();
      const nombre = document.getElementById("pRegNombre").value.trim();
      const email = document.getElementById("pRegEmail").value.trim().toLowerCase();
      const telefono = document.getElementById("pRegTel").value.trim();
      const password = document.getElementById("pRegPass").value.trim();

      if (db.clientes.some((c) => c.email === email)) {
        alert("Este correo ya está registrado. Inicia sesión.");
        return;
      }

      const nuevo = {
        id: "cli-" + Date.now(),
        nombre,
        email,
        telefono,
        password,
        fechaRegistro: new Date().toISOString().split("T")[0]
      };
      db.clientes.push(nuevo);
      window.PatitasDB.save(db);
      sessionStorage.setItem("pf_cliente_id", nuevo.id);
      actualizarVistaCliente();
    });
  }

  // Login en cliente.html
  const loginForm = document.getElementById("pageCliLoginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const db = window.PatitasDB.get();
      const email = document.getElementById("pLoginEmail").value.trim().toLowerCase();
      const password = document.getElementById("pLoginPass").value.trim();
      const encontrado = db.clientes.find((c) => c.email === email && c.password === password);
      if (!encontrado) {
        alert("Correo o contraseña incorrectos.");
        return;
      }
      sessionStorage.setItem("pf_cliente_id", encontrado.id);
      actualizarVistaCliente();
    });
  }

  // Salir
  const btnLogout = document.getElementById("btnClienteLogout");
  if (btnLogout) {
    btnLogout.addEventListener("click", () => {
      sessionStorage.removeItem("pf_cliente_id");
      actualizarVistaCliente();
    });
  }

  // Agregar mascota
  const formMascota = document.getElementById("formClienteMascota");
  if (formMascota) {
    formMascota.addEventListener("submit", (e) => {
      e.preventDefault();
      const cliente = getClienteActual();
      if (!cliente) return;
      const db = window.PatitasDB.get();
      db.mascotas.push({
        id: "mas-" + Date.now(),
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        nombre: document.getElementById("cliMascNombre").value.trim(),
        especie: document.getElementById("cliMascEspecie").value.trim(),
        edad: document.getElementById("cliMascEdad").value.trim()
      });
      window.PatitasDB.save(db);
      formMascota.reset();
      alert("¡Mascota registrada!");
      renderDatosCliente(cliente);
    });
  }

  // Agendar cita
  const formCita = document.getElementById("formAgendarCita");
  if (formCita) {
    formCita.addEventListener("submit", (e) => {
      e.preventDefault();
      const cliente = getClienteActual();
      if (!cliente) return;
      const db = window.PatitasDB.get();
      const mascotaNombre = document.getElementById("citaSelectMascota").value;
      if (!mascotaNombre) {
        alert("Primero registra o selecciona una mascota.");
        return;
      }
      db.citas.unshift({
        id: "cit-" + Date.now(),
        clienteId: cliente.id,
        clienteNombre: cliente.nombre,
        mascotaNombre,
        servicio: document.getElementById("citaServicio").value,
        fecha: document.getElementById("citaFecha").value,
        hora: document.getElementById("citaSelectHora").value,
        estado: "Pendiente"
      });
      window.PatitasDB.save(db);
      formCita.reset();
      alert("Cita reservada correctamente. El administrador la confirmará pronto.");
      renderDatosCliente(cliente);
    });
  }

  // Enviar mensaje directo al veterinario
  const formMsg = document.getElementById("formMensajeCliente");
  if (formMsg) {
    formMsg.addEventListener("submit", (e) => {
      e.preventDefault();
      const cliente = getClienteActual();
      if (!cliente) return;
      const db = window.PatitasDB.get();
      db.mensajes.unshift({
        id: "msg-" + Date.now(),
        nombre: cliente.nombre,
        email: cliente.email,
        asunto: document.getElementById("cliMsgAsunto").value.trim(),
        texto: document.getElementById("cliMsgTexto").value.trim(),
        fecha: new Date().toLocaleString("es-BO"),
        leido: false
      });
      window.PatitasDB.save(db);
      formMsg.reset();
      alert("Consulta enviada al veterinario.");
      renderDatosCliente(cliente);
    });
  }

  function renderDatosCliente(cliente) {
    const db = window.PatitasDB.get();

    // Horarios disponibles
    const chipsWrap = document.getElementById("clienteHorariosChips");
    const selectHora = document.getElementById("citaSelectHora");
    chipsWrap.innerHTML = "";
    selectHora.innerHTML = "";
    db.horarios.forEach((h) => {
      const span = document.createElement("span");
      span.className = "slot-chip";
      span.textContent = h;
      span.addEventListener("click", () => {
        selectHora.value = h;
      });
      chipsWrap.appendChild(span);
      selectHora.innerHTML += `<option value="${h}">${h}</option>`;
    });

    // Mascotas del cliente
    const misMascotas = db.mascotas.filter((m) => m.clienteId === cliente.id);
    const selectMasc = document.getElementById("citaSelectMascota");
    selectMasc.innerHTML = `<option value="">Selecciona tu mascota...</option>`;
    misMascotas.forEach((m) => {
      selectMasc.innerHTML += `<option value="${m.nombre}">${m.nombre} (${m.especie})</option>`;
    });

    // Citas del cliente
    const misCitas = db.citas.filter((c) => c.clienteId === cliente.id);
    const citasDiv = document.getElementById("misCitasList");
    citasDiv.innerHTML = misCitas.length
        ? ""
        : `<p style="font-size:0.85rem; color:#64748b;">Aún no tienes citas reservadas.</p>`;
    misCitas.forEach((c) => {
      const badge = c.estado === "Confirmada" ? "badge-confirmed" : c.estado === "Rechazada" ? "badge-rejected" : "badge-pending";
      citasDiv.innerHTML += `
        <div style="padding:0.65rem; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:0.5rem; font-size:0.86rem;">
          <strong>🐾 ${c.mascotaNombre}</strong> — ${c.servicio}<br>
          📅 ${c.fecha} a las <strong>${c.hora}</strong> • <span class="badge-pill ${badge}">${c.estado}</span>
        </div>
      `;
    });

    // Mensajes enviados
    const misMensajes = db.mensajes.filter((m) => m.email === cliente.email);
    const msgsDiv = document.getElementById("misMensajesList");
    msgsDiv.innerHTML = misMensajes.length
        ? ""
        : `<p style="font-size:0.85rem; color:#64748b;">No has enviado consultas todavía.</p>`;
    misMensajes.forEach((m) => {
      msgsDiv.innerHTML += `
        <div style="padding:0.65rem; border:1px solid #e2e8f0; border-radius:8px; margin-bottom:0.5rem; font-size:0.86rem;">
          <strong>${m.asunto}</strong> <small style="color:#64748b;">(${m.fecha})</small><br>
          "${m.texto}"
        </div>
      `;
    });

    // Historial clínico
    const miHist = db.historial.filter((h) => h.clienteId === cliente.id);
    const histDiv = document.getElementById("miHistorialList");
    histDiv.innerHTML = miHist.length
        ? ""
        : `<p style="font-size:0.85rem; color:#64748b;">Sin registros clínicos todavía.</p>`;
    miHist.forEach((h) => {
      histDiv.innerHTML += `
        <div style="padding:0.75rem; background:#f8fafc; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:0.5rem; font-size:0.86rem;">
          <strong>🐾 ${h.mascotaNombre}</strong> — <span class="badge-pill badge-confirmed">${h.tipo}</span> (${h.fecha})<br>
          <strong>${h.titulo}:</strong> ${h.dosis}<br>
          <small style="color:#526375;">Diagnóstico: ${h.diagnostico}</small>
        </div>
      `;
    });
  }

  actualizarVistaCliente();
});