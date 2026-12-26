/**
 * =====================================================================
 * CONFIGURACIÓN GENERAL — FARO DIGITAL (PORTAL DE RECURSOS JA)
 * =====================================================================
 * Seguridad: La contraseña NUNCA se guarda en texto plano. Solo se
 * almacena el hash SHA-256 con sal (adminAuthHash). Puedes generar un
 * nuevo hash desde la pestaña "Seguridad" dentro de admin.html.
 */
window.PORTAL_CONFIG = {
  brandName: "Faro Digital",
  brandTagline: "Plataforma Creativa para Jóvenes, Clubes y Cabinas",
  brandVerse: "«Vosotros sois la luz del mundo» — Mateo 5:14",
  heroHeadline: "Recursos modernos para encender tu iglesia",
  heroSubtitle:
    "Cantos tema en HD, software de proyección para cabinas, juegos bíblicos interactivos y material visual diseñado para la nueva generación.",

  // Seguridad de acceso a admin.html (SHA-256 con sal — cero contraseñas en texto plano)
  authSalt: "FaroDigital::JA::v2::9xK4m",
  adminAuthHash: "bd29d3ff6c4184289100c38c9a46c0529c3d43ae0b0bc7e99db5303a0a0d2b48",
  maxLoginAttempts: 5,
  lockoutSeconds: 30,
  sessionTimeoutMinutes: 30,

  // Número de WhatsApp para consultas y ventas (con código de país sin +, ej. "529831234567")
  whatsappSalesNumber: "",

  // URL de Google Apps Script Web App (para sincronizar recursos y sugerencias en la nube)
  backendUrl: "",

  // Chips de búsqueda rápida en el Hero
  quickSearches: ["100 Adventistas", "Proyecciones", "Discípulo 13", "Camporee", "Worship"],

  presetCovers: [
    { label: "Cantos Tema & Adoración", value: "assets/images/cover_cantos.jpg" },
    { label: "Apps y Cabina Multimedia", value: "assets/images/cover_apps.jpg" },
    { label: "Juegos Bíblicos Juveniles", value: "assets/images/cover_juegos.jpg" },
    { label: "Clubes y Campamentos", value: "assets/images/cover_clubes.jpg" },
    { label: "Multimedia y Fogata", value: "assets/images/cover_multimedia.jpg" }
  ],

  categories: [
    { id: "all", label: "Todos", icon: "✦" },
    { id: "cantos", label: "Cantos Tema", icon: "🎵" },
    { id: "apps", label: "Apps y Programas", icon: "💻" },
    { id: "juegos", label: "Juegos Bíblicos", icon: "🎮" },
    { id: "clubes", label: "Clubes", icon: "🏕️" },
    { id: "multimedia", label: "Multimedia", icon: "🎨" }
  ],

  defaultResources: [
    {
      id: "res-100-adventistas",
      title: "100 Adventistas Dijeron",
      category: "juegos",
      badge: "Juego Bíblico • Licencia Pro",
      forSale: true,
      price: "Consultar precio",
      featured: true,
      description:
        "Dinámica bíblica juvenil profesional al estilo programa de televisión para sociedades de jóvenes, congresos, retiros y campamentos. Incluye rondas editables, puntajes en vivo, efectos de sonido y tablero listo para pantalla gigante.",
      url: "",
      urlLabel: "Comprar / Pedir Info",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_juegos.jpg",
      createdAt: "2026-12-26T12:00:00Z"
    },
    {
      id: "res-ja-proyecciones-lab",
      title: "JA Proyecciones Lab",
      category: "apps",
      badge: "Windows / macOS • Gratis",
      forSale: false,
      price: "",
      featured: true,
      description:
        "Sistema moderno de proyección diseñado especialmente para cabinas de iglesia: Biblia con búsqueda rápida, himnario vinculado a video, ideales de clubes, cantos JA y control profesional de culto.",
      url: "https://github.com/IsaacMPP/Ja_ProyeccionesLab",
      urlLabel: "Ver Proyecto y Descargas",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_apps.jpg",
      createdAt: "2026-12-24T12:00:00Z"
    },
    {
      id: "res-canto-discipulo-13",
      title: "Discípulo 13 — Video Canto Tema",
      category: "cantos",
      badge: "Video HD 1080p • Gratis",
      forSale: false,
      price: "",
      featured: true,
      description:
        "Edición juvenil cinematográfica con tipografía cinética sincronizada ideal para sociedades de jóvenes, congresos y proyección en iglesia.",
      url: "",
      urlLabel: "Ver / Descargar Video",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_cantos.jpg",
      createdAt: "2026-12-20T12:00:00Z"
    },
    {
      id: "res-canto-enciende-tu-fe",
      title: "Enciende tu Fe — Video Canto Tema",
      category: "cantos",
      badge: "Video HD 1080p • Worship",
      forSale: false,
      price: "",
      featured: false,
      description:
        "Video karaoke estilo cinema worship en tonos dorados con emblemas luminosos de Biblia, Paloma y Llama, listo para momentos de adoración y consagración juvenil.",
      url: "",
      urlLabel: "Ver / Descargar Video",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_cantos.jpg",
      createdAt: "2026-12-19T12:00:00Z"
    },
    {
      id: "res-canto-fe-en-fuego",
      title: "Fe en Fuego — Video Canto Tema",
      category: "cantos",
      badge: "Video HD 1080p • Camporee",
      forSale: false,
      price: "",
      featured: false,
      description:
        "Edición épica estilo camporee con estética de fuego, tarjetas 3D y tipografía juvenil pensada para Conquistadores y Jóvenes Adventistas.",
      url: "",
      urlLabel: "Ver / Descargar Video",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_cantos.jpg",
      createdAt: "2026-12-18T12:00:00Z"
    },
    {
      id: "res-canto-yo-voy",
      title: "¡Yo Voy! — Video Canto Tema JA",
      category: "cantos",
      badge: "Video HD 1080p • Neón 3D",
      forSale: false,
      price: "",
      featured: false,
      description:
        "Canto oficial juvenil editado con estilo vibrante azul eléctrico y amarillo, animación palabra por palabra y acabado de alta legibilidad para pantalla grande.",
      url: "",
      urlLabel: "Ver / Descargar Video",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_cantos.jpg",
      createdAt: "2026-12-17T12:00:00Z"
    }
  ]
};
