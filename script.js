/* === BASE DE DATOS CENTRALIZADA (LOCALSTORAGE) === */
const DB_KEY = "patitas_felices_db_v1";

const DEFAULT_DB = {
  clientes: [
    {
      id: "cli-1",
      nombre: "Sergio Brandon Flores Capriles",
      email: "ser98ytr@gmail.com",
      password: "123",
      telefono: "71234567",
      fechaRegistro: "2026-11-13"
    }
  ],
  mascotas: [
    {
      id: "mas-1",
      clienteId: "cli-1",
      clienteNombre: "Sergio Brandon Flores Capriles",
      nombre: "Max",
      especie: "Perro - Mestizo",
      edad: "2 años"
    }
  ],
  horarios: [
    "09:00 AM",
    "10:30 AM",
    "12:00 PM",
    "03:00 PM",
    "04:30 PM",
    "06:00 PM"
  ],
  citas: [
    {
      id: "cit-1",
      clienteId: "cli-1",
      clienteNombre: "Sergio Brandon Flores Capriles",
      mascotaNombre: "Max",
      servicio: "Consulta Preventiva",
      fecha: "2026-12-10",
      hora: "09:00 AM",
      estado: "Pendiente"
    }
  ],
  historial: [
    {
      id: "his-1",
      clienteId: "cli-1",
      clienteNombre: "Sergio Brandon Flores Capriles",
      mascotaNombre: "Max",
      tipo: "Vacuna / Desparasitación",
      titulo: "Vacuna Séxtuple",
      dosis: "1 dosis subcutánea - Refuerzo anual",
      diagnostico: "Paciente sano, peso óptimo.",
      fecha: "2026-11-15"
    }
  ],
  mensajes: [
    {
      id: "msg-1",
      nombre: "Sergio Brandon Flores Capriles",
      email: "ser98ytr@gmail.com",
      asunto: "Consulta general",
      texto: "Hola doctor, quisiera consultar sobre el esquema de vacunación para mi mascota.",
      fecha: "13/11/26, 1:45 p.m.",
      leido: false
    }
  ]
};

window.PatitasDB = {
  get() {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_DB));
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_DB));
      return JSON.parse(JSON.stringify(DEFAULT_DB));
    }
  },
  save(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
  },
  reset() {
    localStorage.setItem(DB_KEY, JSON.stringify(DEFAULT_DB));
  }
};

/* === INICIALIZACIÓN GLOBAL EN TODAS LAS PÁGINAS === */
document.addEventListener("DOMContentLoaded", () => {
  // Asegurar que exista la BD inicializada
  window.PatitasDB.get();

  // 1. BOTÓN DE 3 LÍNEAS (HAMBURGUESA) EN TODAS LAS PÁGINAS
  const menuToggle = document.getElementById("menuToggle");
  const navMenu = document.getElementById("navMenu");

  if (menuToggle && navMenu) {
    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      navMenu.classList.toggle("open");
      menuToggle.textContent = navMenu.classList.contains("open") ? "✕" : "☰";
    });

    // Permitir abrir submenús al tocar en pantallas pequeñas
    const submenuTriggers = navMenu.querySelectorAll(".has-submenu > .nav-link");
    submenuTriggers.forEach((trigger) => {
      trigger.addEventListener("click", (e) => {
        if (window.innerWidth <= 1050) {
          const parent = trigger.parentElement;
          if (!parent.classList.contains("submenu-open")) {
            e.preventDefault();
            navMenu.querySelectorAll(".has-submenu").forEach((el) => el.classList.remove("submenu-open"));
            parent.classList.add("submenu-open");
          }
        }
      });
    });

    // Cerrar menú al hacer clic fuera
    document.addEventListener("click", (e) => {
      if (!navMenu.contains(e.target) && !menuToggle.contains(e.target)) {
        navMenu.classList.remove("open");
        menuToggle.textContent = "☰";
      }
    });
  }

  // 2. LOGIN DE ADMINISTRADOR DESDE LA TARJETA DE INDEX.HTML
  const homeAdminForm = document.getElementById("homeAdminLoginForm");
  if (homeAdminForm) {
    homeAdminForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const user = document.getElementById("homeAdminUser").value.trim().toLowerCase();
      const pass = document.getElementById("homeAdminPass").value.trim();

      if ((user === "admin" || user === "vidal") && pass === "1234") {
        sessionStorage.setItem("pf_admin_logged", "true");
        sessionStorage.setItem("pf_admin_name", user === "vidal" ? "Vidal (Dueño)" : "Administrador");
        window.location.href = "admin.html";
      } else {
        alert("Credenciales incorrectas. Usa Login: admin (o vidal) y Password: 1234");
      }
    });
  }

  // 3. MODAL DE REGISTRO / INICIO DE SESIÓN DE CLIENTES EN INDEX.HTML
  const authModal = document.getElementById("authModal");
  const btnOpenModal = document.getElementById("btnAbrirModalAuth");
  const btnCloseModal = document.getElementById("closeAuthModal");
  const tabLogin = document.getElementById("tabCliLogin");
  const tabReg = document.getElementById("tabCliReg");
  const formCliLogin = document.getElementById("modalCliLoginForm");
  const formCliReg = document.getElementById("modalCliRegForm");

  if (btnOpenModal && authModal) {
    btnOpenModal.addEventListener("click", () => authModal.classList.add("active"));
  }
  if (btnCloseModal && authModal) {
    btnCloseModal.addEventListener("click", () => authModal.classList.remove("active"));
  }
  if (tabLogin && tabReg && formCliLogin && formCliReg) {
    tabLogin.addEventListener("click", () => {
      tabLogin.classList.add("active");
      tabReg.classList.remove("active");
      formCliLogin.style.display = "flex";
      formCliReg.style.display = "none";
    });
    tabReg.addEventListener("click", () => {
      tabReg.classList.add("active");
      tabLogin.classList.remove("active");
      formCliReg.style.display = "flex";
      formCliLogin.style.display = "none";
    });
  }

  if (formCliReg) {
    formCliReg.addEventListener("submit", (e) => {
      e.preventDefault();
      const nombre = document.getElementById("modalRegNombre").value.trim();
      const email = document.getElementById("modalRegEmail").value.trim().toLowerCase();
      const telefono = document.getElementById("modalRegTel").value.trim();
      const password = document.getElementById("modalRegPass").value.trim();

      const db = window.PatitasDB.get();
      if (db.clientes.some((c) => c.email === email)) {
        alert("Este correo ya está registrado. Inicia sesión en la pestaña 'Iniciar Sesión'.");
        return;
      }

      const nuevoCliente = {
        id: "cli-" + Date.now(),
        nombre,
        email,
        telefono,
        password,
        fechaRegistro: new Date().toISOString().split("T")[0]
      };
      db.clientes.push(nuevoCliente);
      window.PatitasDB.save(db);

      sessionStorage.setItem("pf_cliente_id", nuevoCliente.id);
      alert("¡Cuenta creada con éxito! Ahora puedes registrar a tu mascota y agendar citas.");
      window.location.href = "cliente.html";
    });
  }

  if (formCliLogin) {
    formCliLogin.addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("modalLoginEmail").value.trim().toLowerCase();
      const password = document.getElementById("modalLoginPass").value.trim();

      const db = window.PatitasDB.get();
      const cliente = db.clientes.find((c) => c.email === email && c.password === password);
      if (!cliente) {
        alert("Correo o contraseña incorrectos. (Ejemplo: ser98ytr@gmail.com / 123)");
        return;
      }
      sessionStorage.setItem("pf_cliente_id", cliente.id);
      window.location.href = "cliente.html";
    });
  }
});