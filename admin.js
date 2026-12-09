import { db } from "./firebase-config.js";
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  setDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const sesion = JSON.parse(localStorage.getItem("sesionActiva"));
if (!sesion || sesion.rol !== "admin") {
  window.location.href = "index.html";
}

window.cerrarSesionAdmin = function () {
  localStorage.removeItem("sesionActiva");
  window.location.href = "index.html";
};

// 1. HORARIOS
let horariosActuales = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
const listaHorariosAdmin = document.getElementById("lista-horarios-admin");
const formHorario = document.getElementById("form-agregar-horario");

onSnapshot(collection(db, "config"), (snap) => {
  snap.forEach(d => {
    if (d.id === "horarios" && Array.isArray(d.data().lista)) {
      horariosActuales = d.data().lista;
    }
  });
  renderHorariosAdmin();
});

function renderHorariosAdmin() {
  if (!listaHorariosAdmin) return;
  if (!horariosActuales.length) {
    listaHorariosAdmin.innerHTML = `<p style="color:#64748b;">No hay horarios configurados.</p>`;
    return;
  }
  listaHorariosAdmin.innerHTML = horariosActuales.map(h => `
    <span class="chip-hora-admin">
      ${h}
      <button type="button" title="Eliminar horario" onclick="eliminarHorarioAdmin('${h}')">✕</button>
    </span>
  `).join("");
}

if (formHorario) {
  formHorario.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nuevaHora = document.getElementById("nuevo-horario-input").value;
    if (!nuevaHora) return;
    if (!horariosActuales.includes(nuevaHora)) {
      const actualizada = [...horariosActuales, nuevaHora].sort();
      await setDoc(doc(db, "config", "horarios"), { lista: actualizada }, { merge: true });
    }
    formHorario.reset();
  });
}

window.eliminarHorarioAdmin = async function (hora) {
  const filtrada = horariosActuales.filter(h => h !== hora);
  await setDoc(doc(db, "config", "horarios"), { lista: filtrada }, { merge: true });
};

// 2. CITAS Y MÉTRICAS
const listaCitasAdmin = document.getElementById("lista-citas-admin");
const metricaPendientes = document.getElementById("metrica-citas-pendientes");
const metricaConfirmadas = document.getElementById("metrica-citas-confirmadas");
const metricaMascotas = document.getElementById("metrica-mascotas");
const metricaMensajes = document.getElementById("metrica-mensajes");

onSnapshot(collection(db, "citas"), (snap) => {
  const citas = [];
  snap.forEach(d => citas.push({ id: d.id, ...d.data() }));
  citas.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  if (metricaPendientes) {
    metricaPendientes.textContent = citas.filter(c => (c.estado || "Pendiente") === "Pendiente").length;
  }
  if (metricaConfirmadas) {
    metricaConfirmadas.textContent = citas.filter(c => c.estado === "Confirmada").length;
  }

  if (!listaCitasAdmin) return;
  if (!citas.length) {
    listaCitasAdmin.innerHTML = `<p style="color:#64748b;">No hay citas registradas todavía.</p>`;
    return;
  }

  listaCitasAdmin.innerHTML = citas.map(c => `
    <div class="tarjeta-admin-item">
      <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
        <strong style="color:#047857;">🐾 ${c.mascota} — ${c.servicio}</strong>
        <span style="font-size:0.84rem; font-weight:700; color:#059669;">Estado: ${c.estado || "Pendiente"}</span>
      </div>
      <p><strong>Cliente:</strong> ${c.clienteNombre} (${c.clienteEmail})</p>
      <p><strong>Fecha y Hora:</strong> ${c.fecha} a las ${c.hora}</p>
      ${c.motivo ? `<p><strong>Motivo:</strong> ${c.motivo}</p>` : ""}
      <div style="display:flex; gap:0.5rem; margin-top:0.8rem; flex-wrap:wrap;">
        <button type="button" class="btn-outline" onclick="cambiarEstadoCita('${c.id}', 'Confirmada')">Confirmar ✅</button>
        <button type="button" class="btn-outline" onclick="cambiarEstadoCita('${c.id}', 'Rechazada')">Rechazar ❌</button>
        <button type="button" class="btn-outline" onclick="eliminarCitaAdmin('${c.id}')">Eliminar</button>
      </div>
    </div>
  `).join("");
});

window.cambiarEstadoCita = async function (id, nuevoEstado) {
  await updateDoc(doc(db, "citas", id), { estado: nuevoEstado });
};

window.eliminarCitaAdmin = async function (id) {
  await deleteDoc(doc(db, "citas", id));
};

// 3. MASCOTAS Y FICHA CLÍNICA DESDE ADMIN
let todasMascotas = [];
let todosRegistrosClinicos = [];
const selectClienteAdmin = document.getElementById("admin-select-cliente");
const selectMascotaAdmin = document.getElementById("admin-select-mascota");
const listaClinicoAdmin = document.getElementById("lista-clinico-admin");

onSnapshot(collection(db, "mascotas"), (snap) => {
  todasMascotas = [];
  snap.forEach(d => todasMascotas.push({ id: d.id, ...d.data() }));
  if (metricaMascotas) metricaMascotas.textContent = todasMascotas.length;

  if (selectClienteAdmin) {
    const duenos = [...new Set(todasMascotas.map(m => m.duenoEmail).filter(Boolean))];
    const prevCliente = selectClienteAdmin.value;
    selectClienteAdmin.innerHTML = `<option value="">Selecciona un cliente</option>` +
      duenos.map(email => `<option value="${email}">${email}</option>`).join("");
    if (duenos.includes(prevCliente)) selectClienteAdmin.value = prevCliente;
  }
  actualizarSelectMascotasAdmin();
});

function actualizarSelectMascotasAdmin() {
  if (!selectMascotaAdmin || !selectClienteAdmin) return;
  const clienteSel = selectClienteAdmin.value;
  const mascotasFiltradas = todasMascotas.filter(m => !clienteSel || m.duenoEmail === clienteSel);
  const prevMascota = selectMascotaAdmin.value;

  selectMascotaAdmin.innerHTML = `<option value="">Selecciona una mascota</option>` +
    mascotasFiltradas.map(m => `<option value="${m.nombre}" data-dueno="${m.duenoEmail}">${m.nombre} (${m.especie})</option>`).join("");

  if (mascotasFiltradas.some(m => m.nombre === prevMascota)) {
    selectMascotaAdmin.value = prevMascota;
  }
  renderClinicoAdmin();
}

if (selectClienteAdmin) {
  selectClienteAdmin.addEventListener("change", actualizarSelectMascotasAdmin);
}
if (selectMascotaAdmin) {
  selectMascotaAdmin.addEventListener("change", renderClinicoAdmin);
}

onSnapshot(collection(db, "historial_clinico"), (snap) => {
  todosRegistrosClinicos = [];
  snap.forEach(d => todosRegistrosClinicos.push({ id: d.id, ...d.data() }));
  todosRegistrosClinicos.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  renderClinicoAdmin();
});

const formAdminClinico = document.getElementById("form-admin-clinico");
if (formAdminClinico) {
  formAdminClinico.addEventListener("submit", async (e) => {
    e.preventDefault();
    const mascotaNombre = selectMascotaAdmin?.value;
    const opcionSel = selectMascotaAdmin?.selectedOptions[0];
    const duenoEmail = selectClienteAdmin?.value || opcionSel?.dataset?.dueno || "";

    if (!mascotaNombre || !duenoEmail) {
      alert("Selecciona primero un cliente y su mascota.");
      return;
    }

    await addDoc(collection(db, "historial_clinico"), {
      duenoEmail,
      mascotaNombre,
      tipo: document.getElementById("admin-clinico-tipo").value,
      titulo: document.getElementById("admin-clinico-titulo").value.trim(),
      fecha: document.getElementById("admin-clinico-fecha").value,
      proximaFecha: document.getElementById("admin-clinico-proxima").value || "",
      dosis: document.getElementById("admin-clinico-dosis").value.trim() || "No aplica",
      detalle: document.getElementById("admin-clinico-detalle").value.trim(),
      timestamp: Date.now()
    });
    formAdminClinico.reset();
  });
}

function renderClinicoAdmin() {
  if (!listaClinicoAdmin) return;
  const clienteSel = selectClienteAdmin?.value || "";
  const mascotaSel = selectMascotaAdmin?.value || "";

  const filtrados = todosRegistrosClinicos.filter(r => {
    if (clienteSel && r.duenoEmail !== clienteSel) return false;
    if (mascotaSel && r.mascotaNombre !== mascotaSel) return false;
    return true;
  });

  if (!filtrados.length) {
    listaClinicoAdmin.innerHTML = `<p style="color:#64748b;">No hay registros clínicos para el filtro seleccionado.</p>`;
    return;
  }

  listaClinicoAdmin.innerHTML = filtrados.map(r => `
    <div class="tarjeta-admin-item">
      <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
        <strong style="color:#047857;">[${r.tipo}] ${r.mascotaNombre} — ${r.titulo}</strong>
        <span style="font-size:0.82rem; color:#64748b;">Fecha: ${r.fecha}</span>
      </div>
      <p><strong>Dueño:</strong> ${r.duenoEmail}</p>
      <p><strong>Dosis / Indicaciones:</strong> ${r.dosis}</p>
      <p><strong>Detalle:</strong> ${r.detalle}</p>
      ${r.proximaFecha ? `<p style="color:#047857;"><strong>Próxima fecha:</strong> ${r.proximaFecha}</p>` : ""}
    </div>
  `).join("");
}

// 4. MENSAJES RECIBIDOS (TEXTO COMPLETO SIN CORTES)
const listaMensajesAdmin = document.getElementById("lista-mensajes-admin");
onSnapshot(collection(db, "mensajes"), (snap) => {
  const msgs = [];
  snap.forEach(d => msgs.push({ id: d.id, ...d.data() }));
  msgs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

  if (metricaMensajes) metricaMensajes.textContent = msgs.length;
  if (!listaMensajesAdmin) return;

  if (!msgs.length) {
    listaMensajesAdmin.innerHTML = `<p style="color:#64748b;">No hay mensajes recibidos todavía.</p>`;
    return;
  }

  listaMensajesAdmin.innerHTML = msgs.map(m => `
    <div class="tarjeta-admin-item">
      <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
        <strong style="color:#047857;">${m.nombre || "Usuario"} (${m.correo || ""})</strong>
        <span style="font-size:0.8rem; color:#64748b;">${m.fecha || ""}</span>
      </div>
      <p><strong>Asunto:</strong> ${m.asunto || "Consulta"}</p>
      <p>${m.texto}</p>
      <div style="margin-top:0.75rem;">
        <button type="button" class="btn-outline" onclick="eliminarMensajeAdmin('${m.id}')">Eliminar</button>
      </div>
    </div>
  `).join("");
});

window.eliminarMensajeAdmin = async function (id) {
  await deleteDoc(doc(db, "mensajes", id));
};
