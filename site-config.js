/**
 * =====================================================================
 * CONFIGURACIÓN GENERAL — FARO DIGITAL (PORTAL DE RECURSOS JA)
 * =====================================================================
 * Puedes cambiar el nombre de la marca, PIN del Panel Admin o conectar
 * tu enlace de Google Apps Script (backendUrl) en segundos.
 */
window.PORTAL_CONFIG = {
  brandName: "Faro Digital",
  brandTagline: "Recursos Creativos para Jóvenes, Clubes y Cabinas Adventistas",
  brandVerse: "«Vosotros sois la luz del mundo» — Mateo 5:14",
  heroHeadline: "Herramientas, Cantos y Recursos para Encender tu Iglesia",
  heroSubtitle:
    "Un espacio gratuito creado para jóvenes, directivos de clubes y equipos de cabina: descarga cantos tema, programas de proyección, juegos bíblicos y material listo para usar.",

  // PIN de acceso para admin.html (cámbialo al que prefieras)
  adminPin: "2027",

  // URL de Google Apps Script Web App (para guardar/editar recursos desde cualquier celular o PC)
  // Pega aquí el enlace que termina en "/exec" cuando actives google-apps-script.gs
  backendUrl: "",

  // Portadas rápidas pre-incluidas para elegir al subir un recurso nuevo en el Panel Admin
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
    { id: "clubes", label: "Clubes e Invitaciones", icon: "🏕️" },
    { id: "multimedia", label: "Multimedia", icon: "🎨" }
  ],

  // Catálogo inicial (puedes editar, completar enlaces o borrar cualquiera desde admin.html)
  defaultResources: [
    {
      id: "res-ja-proyecciones-lab",
      title: "JA Proyecciones Lab",
      category: "apps",
      badge: "Windows / macOS • Gratis",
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
      id: "res-100-adventistas",
      title: "100 Adventistas Dijeron",
      category: "juegos",
      badge: "Juego Bíblico • Interactivo",
      featured: true,
      description:
        "Dinámica bíblica juvenil al estilo programa de televisión para sociedades de jóvenes, retiros y campamentos. Incluye rondas, puntajes, sonidos y tablero listo para proyectar.",
      url: "https://github.com/IsaacMPP/100_AdventistaDijeron",
      urlLabel: "Abrir / Descargar Juego",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_juegos.jpg",
      createdAt: "2026-12-22T12:00:00Z"
    },
    {
      id: "res-invitacion-ebenezer",
      title: "Invitación 3D — Aspirantes a Guías Mayores",
      category: "clubes",
      badge: "Web Interactiva • En Vivo",
      featured: true,
      description:
        "Convocatoria interactiva cinematográfica con música de fondo, efectos parallax 3D, generación automática de Pase Oficial PNG descargable y panel de control para directivos.",
      url: "https://isaacmpp.github.io/guias-mayores-eben-ezer/",
      urlLabel: "Ver Invitación en Vivo",
      secondaryUrl: "https://github.com/IsaacMPP/guias-mayores-eben-ezer",
      secondaryLabel: "Ver Código en GitHub",
      cover: "assets/images/cover_clubes.jpg",
      createdAt: "2026-12-26T12:00:00Z"
    },
    {
      id: "res-canto-discipulo-13",
      title: "Discípulo 13 — Video Canto Tema",
      category: "cantos",
      badge: "Video HD 1080p • Letra Cinética",
      featured: false,
      description:
        "Edición juvenil cinematográfica con tipografía cinética sincronizada ideal para sociedades de jóvenes, congresos y proyección en iglesia. (Agrega el enlace de Drive o YouTube desde el Panel Admin).",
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
      featured: false,
      description:
        "Canto oficial juvenil editado con estilo vibrante azul eléctrico y amarillo, animación palabra por palabra y acabado de alta legibilidad para pantalla grande.",
      url: "",
      urlLabel: "Ver / Descargar Video",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_cantos.jpg",
      createdAt: "2026-12-17T12:00:00Z"
    },
    {
      id: "res-ja-office-suite",
      title: "JA Office Suite — Utilidades de Iglesia",
      category: "apps",
      badge: "Herramientas JA • Código Abierto",
      featured: false,
      description:
        "Colección de utilidades digitales orientadas a facilitar la organización, programación y operación multimedia de actividades juveniles en la iglesia local.",
      url: "https://github.com/IsaacMPP/JA_OfficeSuite",
      urlLabel: "Explorar en GitHub",
      secondaryUrl: "",
      secondaryLabel: "",
      cover: "assets/images/cover_multimedia.jpg",
      createdAt: "2026-12-15T12:00:00Z"
    }
  ]
};
