import { db } from "./firebase-config.js";
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const sesion = JSON.parse(localStorage.getItem("sesionActiva"));
if (!sesion) {
  window.location.href = "index.html";
}

const saludoCliente = document.getElementById("saludo-cliente");
if (saludoCliente && sesion) {
  saludoCliente.textContent = `Hola, ${sesion.nombre.split(" ")[0]} 🐶`;
}

window.cerrarSesionCliente = function () {
  localStorage.removeItem("sesionActiva");
  window.location.href = "index.html";
};

// MENÚ DESPLEGABLE DE 3 RAYAS
const btnHamburguesa = document.getElementById("btn-menu-hamburguesa");
const dropdownCliente = document.getElementById("dropdown-cliente");
const menuWrapper = document.getElementById("menu-hamburguesa-wrapper");

if (btnHamburguesa && dropdownCliente && menuWrapper) {
  btnHamburguesa.addEventListener("click", (e) => {
    e.stopPropagation();
    const abierto = dropdownCliente.classList.toggle("abierto");
    btnHamburguesa.setAttribute("aria-expanded", abierto ? "true" : "false");
  });

  dropdownCliente.querySelectorAll("a").forEach((enlace) => {
    enlace.addEventListener("click", () => {
      dropdownCliente.classList.remove("abierto");
      btnHamburguesa.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", (e) => {
    if (!menuWrapper.contains(e.target)) {
      dropdownCliente.classList.remove("abierto");
      btnHamburguesa.setAttribute("aria-expanded", "false");
    }
  });
}

// 1. CATÁLOGO DE SERVICIOS VETERINARIOS
const SERVICIOS_VET = [
  { nombre: "Consulta General", duracion: "30 min", precio: "Bs. 50", desc: "Revisión física completa, diagnóstico inicial y orientación médica." },
  { nombre: "Vacunación", duracion: "20 min", precio: "Bs. 70", desc: "Aplicación de vacunas de calendario y registro de refuerzo." },
  { nombre: "Desparasitación", duracion: "15 min", precio: "Bs. 40", desc: "Control antiparasitario interno y externo según peso." },
  { nombre: "Baño y Peluquería", duracion: "60 min", precio: "Bs. 65", desc: "Baño medicado o higiénico, secado, cepillado y corte." },
  { nombre: "Emergencia / Urgencia", duracion: "Inmediata", precio: "Según caso", desc: "Atención prioritaria ante cuadros agudos, golpes o malestar." },
  { nombre: "Cirugía Menor", duracion: "45 - 90 min", precio: "Evaluación previa", desc: "Procedimientos programados bajo evaluación clínica previa." }
];

const contenedorServicios = document.getElementById("lista-servicios-cliente");
const selectServicio = document.getElementById("cita-servicio");

if (contenedorServicios && selectServicio) {
  selectServicio.innerHTML = `<option value="">Selecciona un servicio</option>` +
    SERVICIOS_VET.map(s => `<option value="${s.nombre}">${s.nombre} (${s.precio})</option>`).join("");

  contenedorServicios.innerHTML = SERVICIOS_VET.map(s => `
    <div class="servicio-card">
      <div>
        <h3>${s.nombre}</h3>
        <p style="color: #475569; font-size: 0.88rem; margin: 0.4rem 0 0.7rem;">${s.desc}</p>
      </div>
      <div>
        <div class="servicio-meta">
          <span>⏱️ ${s.duracion}</span>
          <span>💵 ${s.precio}</span>
        </div>
        <button type="button" class="btn-outline" style="width: 100%; margin-top: 0.65rem;" onclick="seleccionarServicioCita('${s.nombre}')">
          Agendar este servicio
        </button>
      </div>
    </div>
  `).join("");
}

window.seleccionarServicioCita = function (nombreServicio) {
  if (selectServicio) selectServicio.value = nombreServicio;
  document.getElementById("seccion-citas")?.scrollIntoView({ behavior: "smooth" });
};

// 2. MASCOTAS Y FICHA CLÍNICA (HISTORIAL, VACUNAS, RECETAS)
let mascotaActivaFicha = null;
let registrosClinicosCache = [];
let citasClienteCache = [];

const formMascota = document.getElementById("form-agregar-mascota");
const listaMascotas = document.getElementById("lista-mascotas-cliente");
const selectMascotaCita = document.getElementById("cita-mascota");

if (formMascota && sesion) {
  formMascota.addEventListener("submit", async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "mascotas"), {
      duenoEmail: sesion.email,
      nombre: document.getElementById("mascota-nombre").value.trim(),
      especie: document.getElementById("mascota-especie").value,
      raza: document.getElementById("mascota-raza").value.trim(),
      edad: document.getElementById("mascota-edad").value.trim(),
      peso: document.getElementById("mascota-peso").value.trim() || "No registrado",
      notas: document.getElementById("mascota-notas").value.trim() || "Sin observaciones",
      timestamp: Date.now()
    });
    formMascota.reset();
  });
}

if (sesion && listaMascotas) {
  const qMascotas = query(collection(db, "mascotas"), where("duenoEmail", "==", sesion.email));
  onSnapshot(qMascotas, (snap) => {
    const mascotas = [];
    snap.forEach(d => mascotas.push({ id: d.id, ...d.data() }));

    if (selectMascotaCita) {
      selectMascotaCita.innerHTML = `<option value="">Selecciona tu mascota</option>` +
        mascotas.map(m => `<option value="${m.nombre}">${m.nombre} (${m.especie})</option>`).join("");
    }

    if (!mascotas.length) {
      listaMascotas.innerHTML = `<p style="color: #64748b;">Aún no tienes mascotas registradas.</p>`;
      return;
    }

    listaMascotas.innerHTML = mascotas.map(m => `
      <div class="item-tarjeta-cliente">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
          <strong style="color:#047857; font-size:1.05rem;">🐾 ${m.nombre}</strong>
          <span style="font-size:0.82rem; color:#065f46; font-weight:600;">${m.especie} • ${m.raza}</span>
        </div>
        <p><strong>Edad:</strong> ${m.edad} | <strong>Peso:</strong> ${m.peso}</p>
        <p><strong>Notas / Alergias:</strong> ${m.notas}</p>
        <div style="display:flex; gap:0.5rem; margin-top:0.8rem; flex-wrap:wrap;">
          <button type="button" class="btn-outline" onclick="abrirFichaClinica('${m.id}', '${m.nombre}', '${m.especie} - ${m.raza}')">
            📋 Ficha, Vacunas y Recetas
          </button>
          <button type="button" class="btn-outline" onclick="eliminarMascotaCliente('${m.id}')">
            Eliminar
          </button>
        </div>
      </div>
    `).join("");
  });
}

window.eliminarMascotaCliente = async function (id) {
  await deleteDoc(doc(db, "mascotas", id));
};

window.abrirFichaClinica = function (id, nombre, subtitulo) {
  mascotaActivaFicha = { id, nombre, subtitulo };
  const panel = document.getElementById("panel-ficha-clinica");
  const titulo = document.getElementById("ficha-titulo-mascota");
  const sub = document.getElementById("ficha-subtitulo-mascota");
  if (panel && titulo && sub) {
    titulo.textContent = `📋 Ficha Clínica de ${nombre}`;
    sub.textContent = `${subtitulo} — Historial de consultas, vacunas, próximas fechas y recetas`;
    panel.style.display = "block";
    panel.scrollIntoView({ behavior: "smooth" });
    renderizarRegistrosClinicos();
  }
};

window.cerrarFichaClinica = function () {
  mascotaActivaFicha = null;
  const panel = document.getElementById("panel-ficha-clinica");
  if (panel) panel.style.display = "none";
};

const formClinico = document.getElementById("form-registro-clinico");
if (formClinico && sesion) {
  formClinico.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!mascotaActivaFicha) return;

    await addDoc(collection(db, "historial_clinico"), {
      duenoEmail: sesion.email,
      mascotaNombre: mascotaActivaFicha.nombre,
      tipo: document.getElementById("clinico-tipo").value,
      titulo: document.getElementById("clinico-titulo").value.trim(),
      fecha: document.getElementById("clinico-fecha").value,
      proximaFecha: document.getElementById("clinico-proxima").value || "",
      dosis: document.getElementById("clinico-dosis").value.trim() || "No aplica",
      detalle: document.getElementById("clinico-detalle").value.trim(),
      timestamp: Date.now()
    });
    formClinico.reset();
  });
}

function renderizarRegistrosClinicos() {
  const contenedor = document.getElementById("lista-registros-clinicos");
  if (!contenedor || !mascotaActivaFicha) return;

  const filtrados = registrosClinicosCache.filter(r => r.mascotaNombre === mascotaActivaFicha.nombre);
  if (!filtrados.length) {
    contenedor.innerHTML = `<p style="color:#64748b;">No hay vacunas, consultas ni recetas registradas para ${mascotaActivaFicha.nombre} todavía.</p>`;
    return;
  }

  contenedor.innerHTML = filtrados.map(r => `
    <div class="item-tarjeta-cliente">
      <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
        <strong style="color:#047857;">[${r.tipo}] ${r.titulo}</strong>
        <span style="font-size:0.82rem; color:#64748b;">Fecha: ${r.fecha}</span>
      </div>
      <p><strong>Indicaciones / Dosis:</strong> ${r.dosis}</p>
      <p><strong>Detalle:</strong> ${r.detalle}</p>
      ${r.proximaFecha ? `<p style="color:#047857;"><strong>⏰ Próximo control / refuerzo:</strong> ${r.proximaFecha}</p>` : ""}
    </div>
  `).join("");
}

// 3. RECORDATORIOS (VACUNAS PRÓXIMAS + CITAS CONFIRMADAS)
function renderizarRecordatorios() {
  const cont = document.getElementById("lista-recordatorios-cliente");
  if (!cont) return;

  const alertas = [];

  registrosClinicosCache.forEach(r => {
    if (r.proximaFecha) {
      alertas.push(`
        <div class="recordatorio-alerta">
          <strong style="color:#047857;">💉 ${r.mascotaNombre} — ${r.titulo}</strong>
          <p style="margin:0.25rem 0 0; font-size:0.88rem; color:#1e293b;">Próxima fecha: <strong>${r.proximaFecha}</strong> (${r.tipo})</p>
        </div>
      `);
    }
  });

  citasClienteCache.filter(c => c.estado === "Confirmada").forEach(c => {
    alertas.push(`
      <div class="recordatorio-alerta">
        <strong style="color:#047857;">📅 Cita Confirmada — ${c.mascota}</strong>
        <p style="margin:0.25rem 0 0; font-size:0.88rem; color:#1e293b;">${c.servicio} el <strong>${c.fecha}</strong> a las <strong>${c.hora}</strong></p>
      </div>
    `);
  });

  cont.innerHTML = alertas.length
    ? alertas.join("")
    : `<p style="color:#64748b;">No tienes recordatorios pendientes por ahora.</p>`;
}

if (sesion) {
  const qClinico = query(collection(db, "historial_clinico"), where("duenoEmail", "==", sesion.email));
  onSnapshot(qClinico, (snap) => {
    registrosClinicosCache = [];
    snap.forEach(d => registrosClinicosCache.push({ id: d.id, ...d.data() }));
    registrosClinicosCache.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
    renderizarRegistrosClinicos();
    renderizarRecordatorios();
  });
}

// 4. HORARIOS Y CITAS DEL CLIENTE
const selectHoraCita = document.getElementById("cita-hora");
const inputFechaCita = document.getElementById("cita-fecha");
let horariosBase = ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"];
let citasConfirmadasGlobal = [];

onSnapshot(collection(db, "config"), (snap) => {
  snap.forEach(d => {
    if (d.id === "horarios" && Array.isArray(d.data().lista) && d.data().lista.length) {
      horariosBase = d.data().lista;
    }
  });
  actualizarHorasDisponibles();
});

onSnapshot(collection(db, "citas"), (snap) => {
  citasConfirmadasGlobal = [];
  citasClienteCache = [];
  snap.forEach(d => {
    const data = { id: d.id, ...d.data() };
    if (data.estado === "Confirmada") {
      citasConfirmadasGlobal.push(data);
    }
    if (sesion && data.clienteEmail === sesion.email) {
      citasClienteCache.push(data);
    }
  });

  actualizarHorasDisponibles();
  renderizarRecordatorios();

  const listaCitas = document.getElementById("lista-citas-cliente");
  if (listaCitas) {
    if (!citasClienteCache.length) {
      listaCitas.innerHTML = `<p style="color:#64748b;">Aún no tienes citas solicitadas.</p>`;
    } else {
      listaCitas.innerHTML = citasClienteCache.map(c => `
        <div class="item-tarjeta-cliente">
          <div style="display:flex; justify-content:space-between; gap:0.5rem;">
            <strong style="color:#047857;">🐾 ${c.mascota} — ${c.servicio}</strong>
            <span style="font-size:0.82rem; font-weight:700; color:#059669;">${c.estado || "Pendiente"}</span>
          </div>
          <p><strong>Fecha y Hora:</strong> ${c.fecha} a las ${c.hora}</p>
          ${c.motivo ? `<p><strong>Nota:</strong> ${c.motivo}</p>` : ""}
        </div>
      `).join("");
    }
  }
});

function actualizarHorasDisponibles() {
  if (!selectHoraCita) return;
  const fechaSel = inputFechaCita ? inputFechaCita.value : "";
  const ocupadas = citasConfirmadasGlobal
    .filter(c => !fechaSel || c.fecha === fechaSel)
    .map(c => c.hora);

  const disponibles = horariosBase.filter(h => !ocupadas.includes(h));
  selectHoraCita.innerHTML = `<option value="">Selecciona un horario</option>` +
    disponibles.map(h => `<option value="${h}">${h}</option>`).join("");
}

if (inputFechaCita) {
  inputFechaCita.addEventListener("change", actualizarHorasDisponibles);
}

const formCita = document.getElementById("form-solicitar-cita");
if (formCita && sesion) {
  formCita.addEventListener("submit", async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "citas"), {
      clienteNombre: sesion.nombre,
      clienteEmail: sesion.email,
      mascota: document.getElementById("cita-mascota").value,
      servicio: document.getElementById("cita-servicio").value,
      fecha: document.getElementById("cita-fecha").value,
      hora: document.getElementById("cita-hora").value,
      motivo: document.getElementById("cita-motivo").value.trim(),
      estado: "Pendiente",
      timestamp: Date.now()
    });
    formCita.reset();
    alert("✅ Solicitud de cita enviada. El administrador la revisará pronto.");
  });
}

// 5. MENSAJES DEL CLIENTE (TEXTO COMPLETO SIN RECORTES)
const formMensajeCliente = document.getElementById("form-mensaje-cliente");
if (formMensajeCliente && sesion) {
  formMensajeCliente.addEventListener("submit", async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "mensajes"), {
      nombre: sesion.nombre,
      correo: sesion.email,
      asunto: document.getElementById("mensaje-asunto-cliente").value.trim(),
      texto: document.getElementById("mensaje-texto-cliente").value.trim(),
      fecha: new Date().toLocaleString([], { dateStyle: "short", timeStyle: "short" }),
      timestamp: Date.now(),
      leido: false
    });
    formMensajeCliente.reset();
  });
}

if (sesion) {
  const qMensajes = query(collection(db, "mensajes"), where("correo", "==", sesion.email));
  onSnapshot(qMensajes, (snap) => {
    const listaMensajes = document.getElementById("lista-mensajes-cliente");
    if (!listaMensajes) return;
    const msgs = [];
    snap.forEach(d => msgs.push({ id: d.id, ...d.data() }));
    msgs.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    if (!msgs.length) {
      listaMensajes.innerHTML = `<p style="color:#64748b;">No has enviado mensajes todavía.</p>`;
      return;
    }

    listaMensajes.innerHTML = msgs.map(m => `
      <div class="item-tarjeta-cliente">
        <div style="display:flex; justify-content:space-between; gap:0.5rem; flex-wrap:wrap;">
          <strong style="color:#047857;">${m.asunto || "Consulta"}</strong>
          <span style="font-size:0.8rem; color:#64748b;">${m.fecha || ""}</span>
        </div>
        <p>${m.texto}</p>
      </div>
    `).join("");
  });
}
