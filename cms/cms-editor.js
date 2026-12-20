// ============================================================================
// CMS-EDITOR.JS v2 — ESTUDIO VISUAL COMPLETO Y SENCILLO EN TIEMPO REAL
// 6 pestañas claras:
//   ⚡ Rápido     — Edita lo esencial en 60s + 6 paletas de diseño en 1 clic
//   ⊞ Secciones  — Pon, quita y reordena secciones nativas + 10 plantillas
//   🎨 Estilo    — Inspector del elemento + 24 Google Fonts + Rueda + Galería 3D
//   👥 Invitados — Límites por confirmación, cupo total, enlaces VIP ?pases= y CSV
//   🔗 Clientes  — Multi-invitación ilimitada (?id=slug) + clonar diseño
//   ☁ Nube       — Cuantización, almacenamiento Cloudflare $0, GC y PIN
// ============================================================================

(function (global) {
  "use strict";

  const FONT_OPTIONS = [
    { name: "Original de plantilla", value: "" },
    { name: "Sistema (Sans)", value: "ui-sans-serif, system-ui, sans-serif" },
    { name: "Inter", value: "'Inter', sans-serif" },
    { name: "Montserrat", value: "'Montserrat', sans-serif" },
    { name: "Poppins", value: "'Poppins', sans-serif" },
    { name: "Outfit", value: "'Outfit', sans-serif" },
    { name: "Space Grotesk", value: "'Space Grotesk', sans-serif" },
    { name: "DM Sans", value: "'DM Sans', sans-serif" },
    { name: "Raleway", value: "'Raleway', sans-serif" },
    { name: "Roboto", value: "'Roboto', sans-serif" },
    { name: "Nunito", value: "'Nunito', sans-serif" },
    { name: "Exo 2", value: "'Exo 2', sans-serif" },
    { name: "Syne", value: "'Syne', sans-serif" },
    { name: "Bebas Neue", value: "'Bebas Neue', cursive" },
    { name: "Anton", value: "'Anton', sans-serif" },
    { name: "Oswald", value: "'Oswald', sans-serif" },
    { name: "Righteous", value: "'Righteous', cursive" },
    { name: "Playfair Display", value: "'Playfair Display', serif" },
    { name: "Cinzel", value: "'Cinzel', serif" },
    { name: "Cormorant Garamond", value: "'Cormorant Garamond', serif" },
    { name: "Serif Clásico", value: "Georgia, 'Times New Roman', serif" },
    { name: "Dancing Script", value: "'Dancing Script', cursive" },
    { name: "Pacifico", value: "'Pacifico', cursive" },
    { name: "Lobster", value: "'Lobster', cursive" },
    { name: "Mono / Código", value: "'Courier New', Courier, monospace" },
  ];

  const COLOR_PALETTE = [
    { name: "Blanco", value: "#ffffff" },
    { name: "Marfil", value: "#f5f1e9" },
    { name: "Papel", value: "#fbf9f5" },
    { name: "Bronce", value: "#a58a5d" },
    { name: "Oro", value: "#fbbf24" },
    { name: "Esmeralda", value: "#10b981" },
    { name: "Salvia", value: "#6b8e78" },
    { name: "Rosa Palo", value: "#d8a7b1" },
    { name: "Carmín", value: "#f43f5e" },
    { name: "Borgoña", value: "#7f1d1d" },
    { name: "Púrpura", value: "#c084fc" },
    { name: "Violeta", value: "#7c3aed" },
    { name: "Índigo", value: "#6366f1" },
    { name: "Azul Marino", value: "#1e3a5f" },
    { name: "Azul Cielo", value: "#38bdf8" },
    { name: "Turquesa", value: "#14b8a6" },
    { name: "Crema", value: "#fef3c7" },
    { name: "Gris", value: "#6e6961" },
    { name: "Carbón", value: "#1c1a18" },
    { name: "Negro Fondo", value: "#09090b" },
  ];

  const THEME_PRESETS = [
    {
      name: "Marfil & Bronce",
      theme: { siteBgColor: "#f2eee6", paperBgColor: "#fbf9f5", textColor: "#1c1a18", accentColor: "#a58a5d", globalFont: "" },
    },
    {
      name: "Rosa & Champagne",
      theme: { siteBgColor: "#faf1f3", paperBgColor: "#fffafb", textColor: "#332227", accentColor: "#c47c8e", globalFont: "'Cormorant Garamond', serif" },
    },
    {
      name: "Salvia & Crema",
      theme: { siteBgColor: "#eef2ec", paperBgColor: "#f8faf6", textColor: "#1f2b22", accentColor: "#5c7a62", globalFont: "'Playfair Display', serif" },
    },
    {
      name: "Azul Real & Oro",
      theme: { siteBgColor: "#edf1f7", paperBgColor: "#f8faff", textColor: "#16243d", accentColor: "#b89047", globalFont: "'Cinzel', serif" },
    },
    {
      name: "Borgoña & Dorado",
      theme: { siteBgColor: "#f6efef", paperBgColor: "#fcf8f8", textColor: "#2d1418", accentColor: "#8b2635", globalFont: "'Playfair Display', serif" },
    },
    {
      name: "Editorial Moderno",
      theme: { siteBgColor: "#f4f4f5", paperBgColor: "#ffffff", textColor: "#111113", accentColor: "#52525b", globalFont: "'Montserrat', sans-serif" },
    },
  ];

  const PIN_SESSION_KEY = "inv_cms_admin_pin_v1";

  let adminPin = sessionStorage.getItem(PIN_SESSION_KEY) || "";
  let isEditMode = false;
  let isSidebarOpen = true;
  let activeTab = "quick"; // quick | sections | style | guests | clients | cloud
  let selectedId = null;
  let activeFloatPop = null; // null | 'font' | 'color' | 'bg' | 'image' | 'link'
  let selectedQuantPreset = "perceptual";
  let isSaving = false;
  let isDirty = false;
  let lastSavedInfo = "";
  let lastUploadBadge = "";
  let past = [];
  let future = [];
  let remoteInvitations = [];
  let remoteRsvps = { confirmedGuests: 0, declinedCount: 0, rsvps: [] };
  let remoteStats = null;
  let dragState = null;

  let sidebarEl = null;
  let fabEl = null;
  let floatBarEl = null;
  let inlineEditorEl = null;
  let toastEl = null;
  let toastTimer = 0;

  function cloneConfig(c) {
    return JSON.parse(JSON.stringify(c));
  }

  function getConfig() {
    return global.CMSRuntime.getConfig();
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showToast(msg, duration = 2800) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "cms-toast";
      toastEl.setAttribute("data-editor-ui", "true");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.style.display = "block";
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      if (toastEl) toastEl.style.display = "none";
    }, duration);
  }

  function commitChange(mutator, skipSidebarRerender) {
    const prev = cloneConfig(getConfig());
    const next = cloneConfig(prev);
    mutator(next);
    past = [...past.slice(-39), prev];
    future = [];
    isDirty = true;
    global.CMSRuntime.applyConfig(next);
    syncSelectionHighlight();
    renderFloatingToolbar();
    if (!skipSidebarRerender) renderSidebar();
    else updatePublishButtonState();
  }

  function updatePublishButtonState() {
    if (!sidebarEl) return;
    const pubBtn = sidebarEl.querySelector('[data-act="publish"]');
    if (pubBtn && !isSaving) {
      pubBtn.innerHTML = isDirty
        ? `<span class="cms-dirty-dot"></span> ☁ Publicar Cambios en Tiempo Real`
        : `☁ Publicar en Tiempo Real`;
    }
  }

  function undo() {
    if (past.length === 0) return;
    const prev = past.pop();
    future.unshift(cloneConfig(getConfig()));
    isDirty = true;
    global.CMSRuntime.applyConfig(prev);
    syncSelectionHighlight();
    renderFloatingToolbar();
    renderSidebar();
  }

  function redo() {
    if (future.length === 0) return;
    const next = future.shift();
    past.push(cloneConfig(getConfig()));
    isDirty = true;
    global.CMSRuntime.applyConfig(next);
    syncSelectionHighlight();
    renderFloatingToolbar();
    renderSidebar();
  }

  function updateElement(id, patch, skipSidebar) {
    commitChange((cfg) => {
      cfg.elements = cfg.elements || {};
      cfg.elements[id] = { ...(cfg.elements[id] || {}), ...patch };
    }, skipSidebar);
  }

  function resetElement(id) {
    commitChange((cfg) => {
      if (cfg.elements) delete cfg.elements[id];
    });
  }

  function updateTheme(patch) {
    commitChange((cfg) => {
      cfg.theme = { ...(cfg.theme || {}), ...patch };
    });
  }

  function updateRsvp(patch, skipSidebar) {
    commitChange((cfg) => {
      cfg.rsvp = { ...(cfg.rsvp || {}), ...patch };
    }, skipSidebar);
  }

  function updateLayout(patch) {
    commitChange((cfg) => {
      cfg.layout = { ...(cfg.layout || {}), ...patch };
    });
  }

  function getUnifiedSectionsList(cfg) {
    const builtins = global.CMSRuntime.getBuiltinSections();
    const custom = Array.isArray(cfg.sections) ? cfg.sections : [];
    const byId = new Map();
    builtins.forEach((b) => byId.set(b.id, { id: b.id, label: b.label, kind: "builtin", locked: Boolean(b.locked), selector: b.selector }));
    custom.forEach((s) => byId.set(s.id, { id: s.id, label: s.title || s.type, kind: "custom", type: s.type, data: s }));

    const defaultIds = [...builtins.map((b) => b.id), ...custom.map((s) => s.id)];
    const saved = Array.isArray(cfg.layout && cfg.layout.sectionOrder) ? cfg.layout.sectionOrder : [];
    const orderedIds = [];
    saved.forEach((id) => {
      if (byId.has(id) && !orderedIds.includes(id)) orderedIds.push(id);
    });
    defaultIds.forEach((id) => {
      if (byId.has(id) && !orderedIds.includes(id)) orderedIds.push(id);
    });
    return orderedIds.map((id) => byId.get(id));
  }

  function toggleSectionVisibility(sectionId) {
    commitChange((cfg) => {
      cfg.layout = cfg.layout || {};
      const set = new Set(Array.isArray(cfg.layout.hiddenSections) ? cfg.layout.hiddenSections : []);
      if (set.has(sectionId)) set.delete(sectionId);
      else set.add(sectionId);
      cfg.layout.hiddenSections = Array.from(set);
    });
  }

  function moveUnifiedSection(sectionId, dir) {
    commitChange((cfg) => {
      const list = getUnifiedSectionsList(cfg).map((x) => x.id);
      const idx = list.indexOf(sectionId);
      if (idx <= 0) return; // index 0 is locked hero
      const target = dir === "up" ? idx - 1 : idx + 1;
      if (target <= 0 || target >= list.length) return;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      cfg.layout = cfg.layout || {};
      cfg.layout.sectionOrder = list;
    });
  }

  function addSection(type) {
    const id = `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const templates = {
      dresscode: {
        id,
        type: "dresscode",
        eyebrow: "Sugerencia de atuendo",
        title: "Código de vestimenta",
        badge: "Etiqueta Formal",
        content: "Nos encantará verte lucir espectacular. Sugerimos evitar el color blanco y tonos reservados para la festejada.",
        note: "Sugerencia de paleta de colores para el evento.",
        colors: ["#1c1a18", "#a58a5d", "#6b8e78", "#2f3d56"],
      },
      gifts: {
        id,
        type: "gifts",
        eyebrow: "Obsequios",
        title: "Mesa de regalos",
        subtitle: "Tu presencia es nuestro mejor regalo, pero si deseas tener un detalle con nosotros:",
        items: [
          { kicker: "Tienda departamental", title: "Liverpool", description: "Número de evento: #00000000", linkText: "Ir a mesa de regalos", linkUrl: "https://mesaderegalos.liverpool.com.mx" },
          { kicker: "Lluvia de sobres", title: "Buzón en recepción", description: "Contaremos con un buzón especial en la entrada del salón el día del evento.", linkText: "", linkUrl: "" },
        ],
      },
      countdown: {
        id,
        type: "countdown",
        eyebrow: "Falta muy poco",
        title: "Cuenta regresiva",
        targetIso: "2027-04-17T18:00:00-06:00",
      },
      itinerary: {
        id,
        type: "itinerary",
        eyebrow: "Paso a paso",
        title: "Itinerario del evento",
        items: [
          { time: "5:30 p. m.", title: "Ceremonia religiosa", description: "Llegar 15 minutos antes para tomar lugar." },
          { time: "7:30 p. m.", title: "Cóctel de bienvenida", description: "Recepción en el jardín principal." },
          { time: "8:30 p. m.", title: "Cena y brindis", description: "Disfrutemos juntos de una noche inolvidable." },
          { time: "10:00 p. m.", title: "¡Se abre la pista!", description: "Música en vivo y baile hasta el amanecer." },
        ],
      },
      music: {
        id,
        type: "music",
        eyebrow: "Ambiente musical",
        title: "Playlist de la fiesta",
        content: "Agrega tus canciones favoritas para que no falten en la pista de baile.",
        buttonText: "Escuchar en Spotify ♫",
        buttonLink: "https://open.spotify.com",
        accentColor: "#1c1a18",
      },
      lodging: {
        id,
        type: "lodging",
        eyebrow: "Invitados foráneos",
        title: "Hospedaje recomendado",
        items: [
          { kicker: "A 5 min del salón", title: "Hotel Quinta Real", description: "Av. México 2727, Vallarta Norte, Guadalajara.", linkText: "Ver ubicación", linkUrl: "https://maps.google.com/?q=Quinta+Real+Guadalajara" },
          { kicker: "A 10 min del salón", title: "Hotel Fiesta Americana", description: "Aurelio Aceves 225, Minerva, Guadalajara.", linkText: "Ver ubicación", linkUrl: "https://maps.google.com/?q=Fiesta+Americana+Guadalajara" },
        ],
      },
      text: {
        id,
        type: "text",
        title: "Nota especial",
        content: "Haz doble clic sobre cualquier texto para editarlo directamente o usa las herramientas flotantes.",
      },
      features: {
        id,
        type: "features",
        title: "Información importante",
        subtitle: "Detalles clave para nuestros invitados",
        items: [
          { title: "Estacionamiento", description: "Servicio de valet parking disponible en la entrada." },
          { title: "Niños", description: "Amamos a los pequeños, consulta el número de pases en tu invitación." },
          { title: "Fotografías", description: "Comparte tus fotos usando nuestro hashtag oficial." },
        ],
      },
      banner: {
        id,
        type: "banner",
        title: "Comparte tus fotos",
        subtitle: "Usa el hashtag #NuestraCelebracion para guardar todos los recuerdos juntos.",
        buttonText: "Subir recuerdos",
        buttonLink: "#inicio",
        bgColor: "#1c1a18",
        textColor: "#fffefa",
      },
      gallery: {
        id,
        type: "gallery",
        title: "Más recuerdos",
        images: [
          global.CMSRuntime.site === "bodas" ? "assets/pareja-retrato.webp" : "assets/quince-portada.webp",
          "assets/templo-expiatorio.webp",
          "assets/salon-exterior.webp",
        ],
      },
      button: {
        id,
        type: "button",
        title: "¿Tienes alguna duda sobre el evento?",
        buttonText: "Escribir por WhatsApp",
        buttonLink: "https://wa.me/",
        accentColor: "#a58a5d",
      },
      divider: {
        id,
        type: "divider",
        title: "Separador editorial",
        accentColor: "#a58a5d",
      },
    };

    const newSec = templates[type] || templates.text;
    commitChange((cfg) => {
      cfg.sections = [...(cfg.sections || []), newSec];
      // Insertar justo antes de la sección de RSVP para que se vea natural de inmediato!
      const list = getUnifiedSectionsList(cfg).map((x) => x.id);
      const rsvpId = global.CMSRuntime.site === "bodas" ? "confirmacion" : "rsvp";
      const curIdx = list.indexOf(newSec.id);
      const rsvpIdx = list.indexOf(rsvpId);
      if (curIdx !== -1 && rsvpIdx !== -1 && curIdx > rsvpIdx) {
        list.splice(curIdx, 1);
        list.splice(rsvpIdx, 0, newSec.id);
        cfg.layout = cfg.layout || {};
        cfg.layout.sectionOrder = list;
      }
    });
    showToast(`Sección «${newSec.title}» agregada`);
    window.setTimeout(() => {
      const node = document.querySelector(`[data-cms-dynamic-section="${CSS.escape(newSec.id)}"]`);
      if (node) node.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  }

  function removeSection(id) {
    commitChange((cfg) => {
      cfg.sections = (cfg.sections || []).filter((s) => s.id !== id);
      if (cfg.layout && Array.isArray(cfg.layout.sectionOrder)) {
        cfg.layout.sectionOrder = cfg.layout.sectionOrder.filter((x) => x !== id);
      }
    });
    showToast("Sección eliminada");
  }

  function getSelectedDomEl() {
    if (!selectedId) return null;
    return document.querySelector(`[data-cms-id="${CSS.escape(selectedId)}"]`);
  }

  function syncSelectionHighlight() {
    document.querySelectorAll(".cms-selected").forEach((el) => el.classList.remove("cms-selected"));
    const el = getSelectedDomEl();
    if (el && isEditMode) el.classList.add("cms-selected");
  }

  function selectElement(id) {
    selectedId = id;
    activeFloatPop = null;
    closeInlineTextEditor();
    syncSelectionHighlight();
    renderFloatingToolbar();
    if (id && activeTab === "style") renderSidebar();
  }

  function getTextValue(id) {
    const cfg = getConfig();
    if (cfg.elements && cfg.elements[id] && cfg.elements[id].text !== undefined) {
      return cfg.elements[id].text;
    }
    const el = document.querySelector(`[data-cms-id="${CSS.escape(id)}"]`);
    return el ? el.innerText : "";
  }

  function getHrefValue(id) {
    const cfg = getConfig();
    if (cfg.elements && cfg.elements[id] && cfg.elements[id].href !== undefined) {
      return cfg.elements[id].href;
    }
    const el = document.querySelector(`[data-cms-id="${CSS.escape(id)}"]`);
    return el ? el.getAttribute("href") || "" : "";
  }

  // ---- ColorWheelPicker ----
  function createColorWheelPicker({ label, value, allowTransparent, onChange }) {
    const box = document.createElement("div");
    box.className = "cms-cw-box";

    const isTrans = allowTransparent && (!value || value === "transparent");
    const safeHex =
      value && /^#[0-9a-f]{6}$/i.test(value)
        ? value
        : value && /^#[0-9a-f]{3}$/i.test(value)
        ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
        : "#a58a5d";

    box.innerHTML = `
      <div class="cms-cw-head">
        <span>${label}</span>
        <span class="cms-cw-val">${isTrans ? "transparent" : value || "default"}</span>
      </div>
      <div class="cms-cw-row">
        <div class="cms-cw-wheel-wrap">
          <div class="cms-cw-wheel" title="Abrir rueda cromática completa"></div>
          <input class="cms-cw-native" type="color" value="${safeHex}" aria-label="${label}">
        </div>
        <input class="cms-ed-input" type="text" value="${isTrans ? "" : value || ""}" placeholder="#a58a5d" style="font-family:ui-monospace,monospace;">
      </div>
      <div class="cms-cw-palette"></div>
    `;

    const valSpan = box.querySelector(".cms-cw-val");
    const nativeInput = box.querySelector(".cms-cw-native");
    const hexInput = box.querySelector('input[type="text"]');
    const paletteWrap = box.querySelector(".cms-cw-palette");

    const emit = (c) => {
      valSpan.textContent = c || "default";
      hexInput.value = c === "transparent" ? "" : c || "";
      if (/^#[0-9a-f]{6}$/i.test(c)) nativeInput.value = c;
      onChange(c);
    };

    nativeInput.addEventListener("input", (e) => emit(e.target.value));
    hexInput.addEventListener("change", (e) => emit(e.target.value.trim()));

    if (allowTransparent) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.className = "cms-cw-swatch cms-cw-swatch-trans" + (isTrans ? " active" : "");
      tb.title = "Transparente";
      tb.addEventListener("click", () => emit("transparent"));
      paletteWrap.appendChild(tb);
    }

    COLOR_PALETTE.forEach((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cms-cw-swatch" + ((value || "").toLowerCase() === c.value.toLowerCase() ? " active" : "");
      b.title = c.name;
      b.style.backgroundColor = c.value;
      b.addEventListener("click", () => emit(c.value));
      paletteWrap.appendChild(b);
    });

    return box;
  }

  // ---- Toggle Switch helper ----
  function createToggleRow(labelText, isOn, onToggle) {
    const row = document.createElement("div");
    row.className = "cms-toggle-row";
    row.innerHTML = `<span>${labelText}</span><button type="button" class="cms-switch ${isOn ? "on" : ""}" aria-pressed="${isOn}"></button>`;
    row.querySelector("button").addEventListener("click", () => onToggle(!isOn));
    return row;
  }

  // ---- Inline Text Editor (Double-Click) ----
  function closeInlineTextEditor() {
    if (inlineEditorEl) {
      inlineEditorEl.remove();
      inlineEditorEl = null;
    }
  }

  function openInlineTextEditor(id) {
    const el = document.querySelector(`[data-cms-id="${CSS.escape(id)}"]`);
    if (!el) return;
    if ((el.dataset.cmsKind || "") === "image" || el.tagName === "IMG") return;

    closeInlineTextEditor();
    const currentText = getTextValue(id);
    const rect = el.getBoundingClientRect();

    inlineEditorEl = document.createElement("div");
    inlineEditorEl.className = "cms-inline-editor";
    inlineEditorEl.setAttribute("data-editor-ui", "true");
    inlineEditorEl.style.top = `${Math.max(16, Math.min(window.innerHeight - 190, rect.top))}px`;
    inlineEditorEl.style.left = `${Math.max(12, Math.min(window.innerWidth - 472, rect.left))}px`;

    inlineEditorEl.innerHTML = `
      <span class="cms-ed-label" style="margin-bottom:6px;color:#34d399;">Editando: ${esc(el.dataset.cmsLabel || id)}</span>
      <textarea class="cms-ed-textarea" rows="3" style="font-size:14px;line-height:1.45;"></textarea>
      <div style="display:flex;gap:8px;margin-top:9px;justify-content:flex-end;">
        <button type="button" class="cms-ed-btn" data-act="cancel">Cancelar</button>
        <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-act="apply">Aplicar texto</button>
      </div>
    `;

    const ta = inlineEditorEl.querySelector("textarea");
    ta.value = currentText;
    const apply = () => {
      updateElement(id, { text: ta.value });
      closeInlineTextEditor();
    };
    inlineEditorEl.querySelector('[data-act="apply"]').addEventListener("click", apply);
    inlineEditorEl.querySelector('[data-act="cancel"]').addEventListener("click", closeInlineTextEditor);
    ta.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeInlineTextEditor();
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        apply();
      }
    });

    document.body.appendChild(inlineEditorEl);
    ta.focus();
    ta.select();
  }

  // ---- Quantized Image Upload Helper ----
  async function handleQuantizedImageFile(file, isHero, onDone) {
    if (!file) return;
    showToast("Cuantizando y comprimiendo imagen...", 5000);
    try {
      const result = await global.CMSQuantizer.uploadQuantizedImage(
        file,
        global.CMSRuntime.API_BASE,
        adminPin,
        { preset: selectedQuantPreset, isHero }
      );
      const badge = `${global.CMSQuantizer.formatBytes(result.origBytes)} → ${global.CMSQuantizer.formatBytes(result.byteSize)} (-${result.savedPct}% · ${result.mime.replace("image/", "").toUpperCase()}${result.deduplicated ? " · Deduplicada" : ""})`;
      lastUploadBadge = badge;
      showToast(`Imagen lista: ${badge}`, 4200);
      onDone(result);
    } catch (err) {
      showToast(`Error: ${err.message || "No se pudo subir la imagen"}`, 4000);
    }
  }

  // ---- Floating Contextual Portal Toolbar ----
  function positionFloatingToolbar() {
    if (!floatBarEl || !selectedId) return;
    const el = getSelectedDomEl();
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const top = Math.max(10, Math.min(window.innerHeight - 72, rect.top - 52));
    const left = Math.min(window.innerWidth - 200, Math.max(180, rect.left + rect.width / 2));
    floatBarEl.style.top = `${top}px`;
    floatBarEl.style.left = `${left}px`;
  }

  function renderFloatingToolbar() {
    if (floatBarEl) {
      floatBarEl.remove();
      floatBarEl = null;
    }
    if (!isEditMode || !selectedId) return;
    const el = getSelectedDomEl();
    if (!el) return;

    const cfg = getConfig();
    const data = (cfg.elements && cfg.elements[selectedId]) || {};
    const kind = el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text");
    const isLink = el.tagName === "A";
    const label = el.dataset.cmsLabel || selectedId;

    floatBarEl = document.createElement("div");
    floatBarEl.className = "cms-float-bar";
    floatBarEl.setAttribute("data-editor-ui", "true");

    const row = document.createElement("div");
    row.className = "cms-float-row";

    const badge = document.createElement("span");
    badge.className = "cms-float-badge";
    badge.textContent = label;
    row.appendChild(badge);

    // Drag handle
    const dragBtn = document.createElement("button");
    dragBtn.type = "button";
    dragBtn.className = "cms-float-btn cms-float-drag";
    dragBtn.title = "Arrastra para mover X/Y";
    dragBtn.textContent = "✥";
    dragBtn.addEventListener("pointerdown", (e) => {
      e.stopPropagation();
      dragBtn.setPointerCapture(e.pointerId);
      dragState = {
        id: selectedId,
        startX: e.clientX,
        startY: e.clientY,
        baseX: data.offsetX || 0,
        baseY: data.offsetY || 0,
      };
    });
    dragBtn.addEventListener("pointermove", (e) => {
      if (!dragState) return;
      const dx = Math.round(e.clientX - dragState.startX);
      const dy = Math.round(e.clientY - dragState.startY);
      const c = getConfig();
      c.elements = c.elements || {};
      c.elements[dragState.id] = {
        ...(c.elements[dragState.id] || {}),
        offsetX: dragState.baseX + dx,
        offsetY: dragState.baseY + dy,
      };
      global.CMSRuntime.applyConfig(c);
      syncSelectionHighlight();
      positionFloatingToolbar();
    });
    dragBtn.addEventListener("pointerup", () => {
      if (!dragState) return;
      const d = dragState;
      dragState = null;
      const cur = (getConfig().elements && getConfig().elements[d.id]) || {};
      updateElement(d.id, { offsetX: cur.offsetX || 0, offsetY: cur.offsetY || 0 });
    });
    row.appendChild(dragBtn);

    const mkBtn = (txt, title, active, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cms-float-btn" + (active ? " active" : "");
      b.title = title;
      b.textContent = txt;
      b.addEventListener("click", (e) => {
        e.stopPropagation();
        fn();
      });
      row.appendChild(b);
    };

    if (kind === "text") {
      mkBtn("✎ Texto", "Editar texto (o doble clic)", false, () => openInlineTextEditor(selectedId));
      mkBtn("Aa", "Tipografía", activeFloatPop === "font", () => {
        activeFloatPop = activeFloatPop === "font" ? null : "font";
        renderFloatingToolbar();
      });
      mkBtn("🎨", "Color texto", activeFloatPop === "color", () => {
        activeFloatPop = activeFloatPop === "color" ? null : "color";
        renderFloatingToolbar();
      });
      mkBtn("▧", "Color fondo", activeFloatPop === "bg", () => {
        activeFloatPop = activeFloatPop === "bg" ? null : "bg";
        renderFloatingToolbar();
      });
      mkBtn("A−", "Reducir tamaño", false, () => {
        const curSize = data.fontSize || Math.round(parseFloat(getComputedStyle(el).fontSize) || 18);
        updateElement(selectedId, { fontSize: Math.max(10, curSize - 2) });
      });
      mkBtn("A+", "Aumentar tamaño", false, () => {
        const curSize = data.fontSize || Math.round(parseFloat(getComputedStyle(el).fontSize) || 18);
        updateElement(selectedId, { fontSize: Math.min(130, curSize + 2) });
      });
      mkBtn("B", "Negrita", Boolean(data.bold), () => updateElement(selectedId, { bold: !data.bold }));
      mkBtn("I", "Cursiva", Boolean(data.italic), () => updateElement(selectedId, { italic: !data.italic }));
      mkBtn("≡", "Alternar alineación (Izq/Centro/Der)", Boolean(data.align), () => {
        const order = ["left", "center", "right", undefined];
        const next = order[(order.indexOf(data.align) + 1) % order.length];
        updateElement(selectedId, { align: next });
      });
      if (isLink) {
        mkBtn("🔗", "Cambiar enlace / Mapa", activeFloatPop === "link", () => {
          activeFloatPop = activeFloatPop === "link" ? null : "link";
          renderFloatingToolbar();
        });
      }
    } else {
      mkBtn("🖼 Cambiar Imagen", "Subir foto cuantizada o pegar URL", activeFloatPop === "image", () => {
        activeFloatPop = activeFloatPop === "image" ? null : "image";
        renderFloatingToolbar();
      });
    }

    mkBtn(data.hidden ? "👁" : "🙈", data.hidden ? "Mostrar" : "Ocultar", Boolean(data.hidden), () =>
      updateElement(selectedId, { hidden: !data.hidden })
    );
    mkBtn("↺", "Restablecer elemento", false, () => resetElement(selectedId));

    floatBarEl.appendChild(row);

    // Popovers
    if (activeFloatPop === "font") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      const list = document.createElement("div");
      list.className = "cms-font-list";
      FONT_OPTIONS.forEach((f) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "cms-font-opt" + ((data.font || "") === f.value ? " active" : "");
        if (f.value) b.style.fontFamily = f.value;
        b.innerHTML = `<span>${f.name}</span><span style="opacity:.7">Aa</span>`;
        b.addEventListener("click", () => {
          updateElement(selectedId, { font: f.value || undefined });
          activeFloatPop = null;
          renderFloatingToolbar();
        });
        list.appendChild(b);
      });
      pop.appendChild(list);
      floatBarEl.appendChild(pop);
    }

    if (activeFloatPop === "color" || activeFloatPop === "bg") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      pop.style.padding = "0";
      pop.style.border = "0";
      const isBg = activeFloatPop === "bg";
      pop.appendChild(
        createColorWheelPicker({
          label: isBg ? "Color de Fondo" : "Color de Texto",
          value: isBg ? data.bgColor : data.color,
          allowTransparent: isBg,
          onChange: (c) => updateElement(selectedId, isBg ? { bgColor: c || undefined } : { color: c || undefined }),
        })
      );
      floatBarEl.appendChild(pop);
    }

    if (activeFloatPop === "link") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      const curHref = getHrefValue(selectedId);
      pop.innerHTML = `
        <span class="cms-ed-label">Enlace / Google Maps URL</span>
        <input class="cms-ed-input" type="url" value="${esc(curHref)}" placeholder="https://maps.google.com/...">
        <button type="button" class="cms-ed-btn cms-ed-btn-primary" style="width:100%;margin-top:8px;">Aplicar enlace</button>
      `;
      const inp = pop.querySelector("input");
      pop.querySelector("button").addEventListener("click", () => {
        updateElement(selectedId, { href: inp.value.trim() || undefined });
        activeFloatPop = null;
        renderFloatingToolbar();
      });
      floatBarEl.appendChild(pop);
    }

    if (activeFloatPop === "image") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      const curSrc = data.imageUrl || el.getAttribute("src") || "";
      const isHero = selectedId.includes("hero") || selectedId.includes("portada");
      pop.innerHTML = `
        <span class="cms-ed-label">Cuantización automática (Cloudflare \$0)</span>
        <select class="cms-ed-select" data-role="preset" style="margin-bottom:8px;">
          <option value="perceptual"${selectedQuantPreset === "perceptual" ? " selected" : ""}>Perceptual YCbCr (~28-42 KB)</option>
          <option value="ultra"${selectedQuantPreset === "ultra" ? " selected" : ""}>Ultra-Ligero 4:2:0 (~18-24 KB)</option>
          <option value="palette256"${selectedQuantPreset === "palette256" ? " selected" : ""}>Paleta 256 Median-Cut + Dither</option>
        </select>
        <input class="cms-ed-input" data-role="url" type="url" value="${esc(curSrc)}" placeholder="https://... URL de imagen">
        <div style="display:flex;gap:6px;margin-top:8px;">
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="apply-url" style="flex:1;">Usar URL</button>
          <button type="button" class="cms-ed-btn" data-role="upload">⬆ Subir foto</button>
          <input type="file" accept="image/*" style="display:none;" data-role="file">
        </div>
        ${lastUploadBadge ? `<p style="margin:7px 0 0;font-size:10px;color:#34d399;">${lastUploadBadge}</p>` : ""}
      `;

      pop.querySelector('[data-role="preset"]').addEventListener("change", (e) => (selectedQuantPreset = e.target.value));
      const urlInp = pop.querySelector('[data-role="url"]');
      const fileInp = pop.querySelector('[data-role="file"]');
      pop.querySelector('[data-role="apply-url"]').addEventListener("click", () => {
        if (urlInp.value.trim()) updateElement(selectedId, { imageUrl: urlInp.value.trim() });
        activeFloatPop = null;
        renderFloatingToolbar();
      });
      pop.querySelector('[data-role="upload"]').addEventListener("click", () => fileInp.click());
      fileInp.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        handleQuantizedImageFile(f, isHero, (res) => {
          updateElement(selectedId, { imageUrl: res.url });
          activeFloatPop = null;
          renderFloatingToolbar();
        });
      });
      floatBarEl.appendChild(pop);
    }

    document.body.appendChild(floatBarEl);
    positionFloatingToolbar();
  }

  // ---- Publish to Cloudflare D1 ----
  async function publishToCloudflare(targetSlugOverride) {
    if (isSaving) return false;
    isSaving = true;
    renderSidebar();
    try {
      const cfg = getConfig();
      const packed = await global.CMSQuantizer.compressConfigPayload(cfg);
      const headers = {
        "X-Admin-Pin": adminPin,
        "X-Raw-Bytes": String(packed.rawBytes),
      };
      if (packed.encoding === "deflate-raw") {
        headers["Content-Type"] = "application/octet-stream";
        headers["X-Content-Encoding"] = "deflate-raw";
      } else {
        headers["Content-Type"] = "application/json";
      }

      const targetSlug = targetSlugOverride || global.CMSRuntime.slug;
      const resp = await fetch(`${global.CMSRuntime.API_BASE}/api/config/${global.CMSRuntime.site}/${targetSlug}`, {
        method: "PUT",
        headers,
        body: packed.body,
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `Error ${resp.status}`);
      }
      if (!targetSlugOverride) {
        isDirty = false;
        global.CMSRuntime.saveLocalCache(cfg, data.version);
        lastSavedInfo = `v${data.version} · ${global.CMSQuantizer.formatBytes(data.byteSize)} (-${data.compressionPct}%)`;
        showToast(`¡Publicado en tiempo real! (${lastSavedInfo})`, 3600);
        global.CMSRuntime.fetchRsvpStatus();
      }
      loadCloudData();
      return true;
    } catch (err) {
      showToast(`Error al publicar: ${err.message}`, 4200);
      return false;
    } finally {
      isSaving = false;
      renderSidebar();
    }
  }

  async function loadCloudData() {
    if (!adminPin) return;
    const base = global.CMSRuntime.API_BASE;
    const site = global.CMSRuntime.site;
    const slug = global.CMSRuntime.slug;
    const h = { "X-Admin-Pin": adminPin };
    try {
      const [invR, rsvpR, statsR] = await Promise.all([
        fetch(`${base}/api/invitations/${site}`, { headers: h }).then((r) => r.json()).catch(() => null),
        fetch(`${base}/api/rsvp/${site}/${slug}`, { headers: h }).then((r) => r.json()).catch(() => null),
        fetch(`${base}/api/stats`, { headers: h }).then((r) => r.json()).catch(() => null),
      ]);
      if (invR && invR.ok) remoteInvitations = invR.invitations || [];
      if (rsvpR && rsvpR.ok) remoteRsvps = rsvpR;
      if (statsR && statsR.ok) remoteStats = statsR;
      renderSidebar();
    } catch (_) {}
  }

  function exportRsvpsCsv() {
    const list = (remoteRsvps && remoteRsvps.rsvps) || [];
    if (list.length === 0) {
      showToast("No hay confirmaciones para exportar");
      return;
    }
    const rows = [["Nombre", "Asistencia", "Personas", "Nota", "Fecha"]];
    list.forEach((r) => {
      rows.push([
        `"${String(r.guest_name || "").replace(/"/g, '""')}"`,
        r.attendance === "yes" ? "Si asiste" : "No asiste",
        String(r.guests || 0),
        `"${String(r.note || "").replace(/"/g, '""')}"`,
        r.created_at || "",
      ]);
    });
    const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `invitados-${global.CMSRuntime.site}-${global.CMSRuntime.slug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // ---- Build Quick Guided Input Helper ----
  function makeQuickField(label, cmsId, opts = {}) {
    const wrap = document.createElement("div");
    wrap.innerHTML = `<label class="cms-ed-label">${label}</label>`;
    const input = document.createElement(opts.multiline ? "textarea" : "input");
    input.className = opts.multiline ? "cms-ed-textarea" : "cms-ed-input";
    if (opts.multiline) input.rows = opts.rows || 2;
    else input.type = opts.type || "text";
    input.placeholder = opts.placeholder || "";
    input.value = opts.isHref ? getHrefValue(cmsId) : getTextValue(cmsId);
    input.addEventListener("input", (e) => {
      updateElement(cmsId, opts.isHref ? { href: e.target.value.trim() || undefined } : { text: e.target.value }, true);
    });
    wrap.appendChild(input);
    return wrap;
  }

  // ---- Render Right Dock Sidebar ----
  function renderSidebar() {
    if (fabEl) {
      fabEl.remove();
      fabEl = null;
    }
    if (sidebarEl) {
      sidebarEl.remove();
      sidebarEl = null;
    }

    if (!isEditMode || !isSidebarOpen) {
      fabEl = document.createElement("div");
      fabEl.className = "cms-ed-fab";
      fabEl.setAttribute("data-editor-ui", "true");
      fabEl.innerHTML = `<button type="button">${isEditMode ? "✦ Abrir Panel Editor" : "✎ Volver al Modo Editor"}</button>`;
      fabEl.querySelector("button").addEventListener("click", () => {
        setEditMode(true);
        isSidebarOpen = true;
        renderSidebar();
      });
      document.body.appendChild(fabEl);
      return;
    }

    const cfg = getConfig();
    const isBodas = global.CMSRuntime.site === "bodas";
    sidebarEl = document.createElement("aside");
    sidebarEl.className = "cms-ed-sidebar";
    sidebarEl.setAttribute("data-editor-ui", "true");
    sidebarEl.addEventListener("click", (e) => e.stopPropagation());

    // Header
    const header = document.createElement("div");
    header.className = "cms-ed-header";
    header.innerHTML = `
      <div>
        <h2 class="cms-ed-title"><span style="color:#10b981;">✦</span> Studio · ${isBodas ? "Bodas" : "XV Años"}</h2>
        <p class="cms-ed-sub">ID: <strong>${esc(global.CMSRuntime.slug)}</strong> ${lastSavedInfo ? `· ${esc(lastSavedInfo)}` : ""}</p>
      </div>
      <div class="cms-ed-hbtns">
        <button type="button" class="cms-ed-iconbtn" data-act="undo" title="Deshacer (Ctrl+Z)" ${past.length === 0 ? "disabled" : ""}>↶</button>
        <button type="button" class="cms-ed-iconbtn" data-act="redo" title="Rehacer (Ctrl+Y)" ${future.length === 0 ? "disabled" : ""}>↷</button>
        <button type="button" class="cms-ed-iconbtn" data-act="preview" title="Vista previa como invitado">👁</button>
        <button type="button" class="cms-ed-iconbtn" data-act="min" title="Minimizar panel">›</button>
      </div>
    `;
    header.querySelector('[data-act="undo"]').addEventListener("click", undo);
    header.querySelector('[data-act="redo"]').addEventListener("click", redo);
    header.querySelector('[data-act="preview"]').addEventListener("click", () => setEditMode(false));
    header.querySelector('[data-act="min"]').addEventListener("click", () => {
      isSidebarOpen = false;
      renderSidebar();
    });
    sidebarEl.appendChild(header);

    // 6-Tab Studio Bar
    const tabs = document.createElement("div");
    tabs.className = "cms-ed-tabs";
    [
      { id: "quick", ico: "⚡", label: "Rápido" },
      { id: "sections", ico: "⊞", label: "Secciones" },
      { id: "style", ico: "🎨", label: "Estilo" },
      { id: "guests", ico: "👥", label: "Invitados" },
      { id: "clients", ico: "🔗", label: "Clientes" },
      { id: "cloud", ico: "☁", label: "Nube" },
    ].forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cms-ed-tab" + (activeTab === t.id ? " active" : "");
      b.innerHTML = `<span class="ico">${t.ico}</span><span>${t.label}</span>`;
      b.addEventListener("click", () => {
        activeTab = t.id;
        if (t.id === "guests" || t.id === "clients" || t.id === "cloud") loadCloudData();
        renderSidebar();
      });
      tabs.appendChild(b);
    });
    sidebarEl.appendChild(tabs);

    const body = document.createElement("div");
    body.className = "cms-ed-body";

    // =========================================================================
    // TAB 1: ⚡ RÁPIDO (Personalización Guiada + Paletas en 1 Clic)
    // =========================================================================
    if (activeTab === "quick") {
      // Card 1: Portada & Foto Principal
      const heroCard = document.createElement("div");
      heroCard.className = "cms-ed-card";
      heroCard.innerHTML = `<span class="cms-ed-pill">1 · Portada Principal</span>`;
      heroCard.appendChild(
        makeQuickField(isBodas ? "Nombres / Título (2 líneas con Enter)" : "Nombre de la quinceañera (2 líneas con Enter)", "hero-title", {
          multiline: true,
          rows: 2,
        })
      );
      heroCard.appendChild(makeQuickField("Fecha y ciudad en portada", "hero-date"));
      if (!isBodas) {
        heroCard.appendChild(makeQuickField("Frase de portada", "hero-subtitle"));
      } else {
        const cdWrap = document.createElement("div");
        const curIso = (cfg.meta && cfg.meta.countdownIso) || "2027-04-17T17:30";
        cdWrap.innerHTML = `
          <label class="cms-ed-label">Fecha y hora de cuenta regresiva</label>
          <input class="cms-ed-input" type="datetime-local" value="${esc(curIso.slice(0, 16))}">
        `;
        cdWrap.querySelector("input").addEventListener("change", (e) => {
          if (!e.target.value) return;
          commitChange((c) => {
            c.meta = { ...(c.meta || {}), countdownIso: `${e.target.value}:00-06:00` };
          }, true);
        });
        heroCard.appendChild(cdWrap);
      }

      // Botón rápido para foto de portada con cuantización
      const upHeroWrap = document.createElement("div");
      upHeroWrap.innerHTML = `
        <button type="button" class="cms-ed-btn cms-ed-btn-primary" style="width:100%;">📷 Cambiar Foto de Portada (Cuantizada)</button>
        <input type="file" accept="image/*" style="display:none;">
      `;
      const heroFile = upHeroWrap.querySelector("input");
      upHeroWrap.querySelector("button").addEventListener("click", () => heroFile.click());
      heroFile.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        handleQuantizedImageFile(f, true, (res) => updateElement("hero-photo", { imageUrl: res.url }));
      });
      heroCard.appendChild(upHeroWrap);
      body.appendChild(heroCard);

      // Card 2: Paletas de Estilo en 1 Clic
      const presetCard = document.createElement("div");
      presetCard.className = "cms-ed-card";
      presetCard.innerHTML = `<span class="cms-ed-pill">2 · Estilo Visual en 1 Clic</span>`;
      const pGrid = document.createElement("div");
      pGrid.className = "cms-preset-grid";
      THEME_PRESETS.forEach((p) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cms-preset-btn";
        btn.innerHTML = `
          <div class="cms-preset-dots">
            <span style="background:${p.theme.siteBgColor}"></span>
            <span style="background:${p.theme.paperBgColor}"></span>
            <span style="background:${p.theme.accentColor}"></span>
            <span style="background:${p.theme.textColor}"></span>
          </div>
          <span style="font-size:11px;font-weight:600;">${p.name}</span>
        `;
        btn.addEventListener("click", () => {
          updateTheme(p.theme);
          showToast(`Estilo «${p.name}» aplicado`);
        });
        pGrid.appendChild(btn);
      });
      presetCard.appendChild(pGrid);
      body.appendChild(presetCard);

      // Card 3: Lugares & Mapas
      const placeCard = document.createElement("div");
      placeCard.className = "cms-ed-card";
      placeCard.innerHTML = `<span class="cms-ed-pill">3 · Ceremonia y Recepción</span>`;
      placeCard.appendChild(makeQuickField("Nombre Ceremonia", "place-1-name"));
      placeCard.appendChild(makeQuickField("Dirección Ceremonia", "place-1-addr", { multiline: true, rows: 2 }));
      placeCard.appendChild(makeQuickField("Enlace Google Maps (Ceremonia)", "place-1-map", { isHref: true, type: "url" }));
      placeCard.appendChild(makeQuickField("Nombre Recepción", "place-2-name"));
      placeCard.appendChild(makeQuickField("Dirección Recepción", "place-2-addr", { multiline: true, rows: 2 }));
      placeCard.appendChild(makeQuickField("Enlace Google Maps (Recepción)", "place-2-map", { isHref: true, type: "url" }));
      body.appendChild(placeCard);

      // Card 4: Familia & Padrinos
      const famCard = document.createElement("div");
      famCard.className = "cms-ed-card";
      famCard.innerHTML = `<span class="cms-ed-pill">4 · Familia y Padrinos</span>`;
      famCard.appendChild(makeQuickField(isBodas ? "Padres de la novia" : "Nombre de mamá", "fam-1-name"));
      famCard.appendChild(makeQuickField(isBodas ? "Padres del novio" : "Nombre de papá", "fam-2-name"));
      famCard.appendChild(makeQuickField("Padrinos", "fam-3-name"));
      body.appendChild(famCard);
    }

    // =========================================================================
    // TAB 2: ⊞ SECCIONES (Poner, Quitar, Reordenar Nativas + 10 Plantillas)
    // =========================================================================
    if (activeTab === "sections") {
      const hiddenSet = new Set(Array.isArray(cfg.layout && cfg.layout.hiddenSections) ? cfg.layout.hiddenSections : []);
      const unified = getUnifiedSectionsList(cfg);

      // 1. Secciones actuales (Activar/Desactivar + Reordenar)
      const activeCard = document.createElement("div");
      activeCard.className = "cms-ed-card";
      activeCard.innerHTML = `
        <span class="cms-ed-pill">Secciones de la Invitación (${unified.length})</span>
        <p class="cms-ed-help" style="margin-top:0;">Activa, oculta o reordena cualquier bloque de la página.</p>
      `;
      const stack = document.createElement("div");
      stack.style.cssText = "display:flex;flex-direction:column;gap:6px;";

      unified.forEach((item, idx) => {
        const isHidden = !item.locked && hiddenSet.has(item.id);
        const row = document.createElement("div");
        row.className = "cms-ed-sec-item" + (isHidden ? " is-hidden" : "");
        row.innerHTML = `
          <div style="min-width:0;flex:1;">
            <span class="cms-ed-pill ${item.kind === "builtin" ? "cms-ed-pill-muted" : ""}">${item.kind === "builtin" ? "Plantilla" : item.type}</span>
            <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(item.label)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:3px;flex-shrink:0;">
            <button type="button" class="cms-ed-iconbtn" data-act="jump" title="Ir a sección">🎯</button>
            ${
              !item.locked
                ? `
              <button type="button" class="cms-ed-iconbtn" data-act="up" title="Subir" ${idx <= 1 ? "disabled" : ""}>↑</button>
              <button type="button" class="cms-ed-iconbtn" data-act="down" title="Bajar" ${idx === unified.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="cms-switch ${!isHidden ? "on" : ""}" data-act="toggle" title="${isHidden ? "Mostrar sección" : "Ocultar sección"}"></button>
            `
                : `<span style="font-size:10px;color:#71717a;padding:0 4px;">Fija</span>`
            }
            ${item.kind === "custom" ? `<button type="button" class="cms-ed-iconbtn" data-act="del" title="Eliminar" style="color:#f87171;">🗑</button>` : ""}
          </div>
        `;

        row.querySelector('[data-act="jump"]').addEventListener("click", () => {
          const domNode =
            item.kind === "builtin"
              ? document.querySelector(item.selector)
              : document.querySelector(`[data-cms-dynamic-section="${CSS.escape(item.id)}"]`);
          if (domNode) domNode.scrollIntoView({ behavior: "smooth", block: "start" });
        });

        const upBtn = row.querySelector('[data-act="up"]');
        const downBtn = row.querySelector('[data-act="down"]');
        const togBtn = row.querySelector('[data-act="toggle"]');
        const delBtn = row.querySelector('[data-act="del"]');
        if (upBtn) upBtn.addEventListener("click", () => moveUnifiedSection(item.id, "up"));
        if (downBtn) downBtn.addEventListener("click", () => moveUnifiedSection(item.id, "down"));
        if (togBtn) togBtn.addEventListener("click", () => toggleSectionVisibility(item.id));
        if (delBtn) delBtn.addEventListener("click", () => removeSection(item.id));
        stack.appendChild(row);

        // Si es una sección dinámica de tipo "countdown", mostrar selector rápido de fecha
        if (item.kind === "custom" && item.type === "countdown") {
          const cdEdit = document.createElement("div");
          cdEdit.style.cssText = "padding:6px 9px;background:rgba(16,185,129,.08);border-radius:10px;border:1px solid rgba(16,185,129,.25);";
          cdEdit.innerHTML = `
            <label class="cms-ed-label" style="margin-bottom:4px;">Fecha objetivo de esta cuenta regresiva</label>
            <input class="cms-ed-input" type="datetime-local" value="${esc((item.data.targetIso || "2027-04-17T18:00").slice(0, 16))}">
          `;
          cdEdit.querySelector("input").addEventListener("change", (e) => {
            if (!e.target.value) return;
            commitChange((c) => {
              c.sections = (c.sections || []).map((s) =>
                s.id === item.id ? { ...s, targetIso: `${e.target.value}:00-06:00` } : s
              );
            }, true);
          });
          stack.appendChild(cdEdit);
        }
      });
      activeCard.appendChild(stack);
      body.appendChild(activeCard);

      // 2. Agregar nuevas secciones especializadas
      const addCard = document.createElement("div");
      addCard.className = "cms-ed-card";
      addCard.innerHTML = `<span class="cms-ed-pill">+ Agregar Nueva Sección</span>`;
      const addGrid = document.createElement("div");
      addGrid.className = "cms-ed-row2";
      [
        { type: "dresscode", label: "👗 Vestimenta" },
        { type: "gifts", label: "🎁 Mesa Regalos" },
        { type: "countdown", label: "⏱ Cuenta Regres." },
        { type: "itinerary", label: "📅 Itinerario" },
        { type: "music", label: "🎵 Playlist" },
        { type: "lodging", label: "🏨 Hospedaje" },
        { type: "text", label: "¶ Texto" },
        { type: "features", label: "⊞ Tarjetas" },
        { type: "banner", label: "⚑ Banner" },
        { type: "gallery", label: "🖼 Galería Extra" },
        { type: "button", label: "◉ Botón CTA" },
        { type: "divider", label: "— Separador" },
      ].forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cms-ed-btn";
        btn.textContent = b.label;
        btn.addEventListener("click", () => addSection(b.type));
        addGrid.appendChild(btn);
      });
      addCard.appendChild(addGrid);
      body.appendChild(addCard);

      // 3. Interruptores de detalles de la plantilla
      const subCard = document.createElement("div");
      subCard.className = "cms-ed-card";
      subCard.innerHTML = `<span class="cms-ed-pill">Elementos Opcionales</span>`;
      const lay = cfg.layout || {};
      subCard.appendChild(createToggleRow("Menú superior de navegación", !lay.hideNav, (on) => updateLayout({ hideNav: !on })));
      if (isBodas) {
        subCard.appendChild(createToggleRow("Cuenta regresiva en portada", !lay.hideCountdown, (on) => updateLayout({ hideCountdown: !on })));
      }
      subCard.appendChild(createToggleRow("Tira de horarios / cronología", !lay.hideTimeline, (on) => updateLayout({ hideTimeline: !on })));
      subCard.appendChild(createToggleRow("Tarjetas de lugares con foto", !lay.hidePlaces, (on) => updateLayout({ hidePlaces: !on })));
      subCard.appendChild(createToggleRow("Créditos de fotos de ejemplo (footer)", !lay.hideCredits, (on) => updateLayout({ hideCredits: !on })));
      body.appendChild(subCard);
    }

    // =========================================================================
    // TAB 3: 🎨 ESTILO (Inspector del Elemento + Tema Global + Galería 3D)
    // =========================================================================
    if (activeTab === "style") {
      const el = getSelectedDomEl();
      if (selectedId && el) {
        const data = (cfg.elements && cfg.elements[selectedId]) || {};
        const kind = el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text");
        const insCard = document.createElement("div");
        insCard.className = "cms-ed-card";
        insCard.style.borderColor = "rgba(16,185,129,.45)";
        insCard.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <span class="cms-ed-pill">Elemento Seleccionado</span>
              <div style="font-size:12px;font-weight:700;color:#fff;">${esc(el.dataset.cmsLabel || selectedId)}</div>
            </div>
            <button type="button" class="cms-ed-btn cms-ed-btn-danger" data-act="rst" style="padding:4px 8px;font-size:10px;">↺ Reset</button>
          </div>
        `;
        insCard.querySelector('[data-act="rst"]').addEventListener("click", () => resetElement(selectedId));

        if (kind === "text") {
          const tWrap = document.createElement("div");
          tWrap.innerHTML = `<label class="cms-ed-label">Texto</label><textarea class="cms-ed-textarea" rows="2"></textarea>`;
          const ta = tWrap.querySelector("textarea");
          ta.value = getTextValue(selectedId);
          ta.addEventListener("input", (e) => updateElement(selectedId, { text: e.target.value }, true));
          insCard.appendChild(tWrap);

          if (el.tagName === "A") {
            const hWrap = document.createElement("div");
            hWrap.innerHTML = `<label class="cms-ed-label">Enlace URL</label><input class="cms-ed-input" type="url" value="${esc(getHrefValue(selectedId))}">`;
            hWrap.querySelector("input").addEventListener("change", (e) => updateElement(selectedId, { href: e.target.value.trim() || undefined }));
            insCard.appendChild(hWrap);
          }

          const fSel = document.createElement("select");
          fSel.className = "cms-ed-select";
          FONT_OPTIONS.forEach((f) => {
            const o = document.createElement("option");
            o.value = f.value;
            o.textContent = f.value ? f.name : "Heredar fuente global";
            if ((data.font || "") === f.value) o.selected = true;
            fSel.appendChild(o);
          });
          fSel.addEventListener("change", (e) => updateElement(selectedId, { font: e.target.value || undefined }));
          insCard.appendChild(fSel);

          const sRow = document.createElement("div");
          sRow.className = "cms-ed-row2";
          sRow.innerHTML = `
            <div><label class="cms-ed-label">Tamaño px</label><input class="cms-ed-input" data-f="sz" type="number" min="10" max="140" placeholder="Auto" value="${data.fontSize || ""}"></div>
            <div><label class="cms-ed-label">Tracking px</label><input class="cms-ed-input" data-f="tr" type="number" min="-4" max="20" step="0.5" placeholder="0" value="${data.letterSpacing ?? ""}"></div>
          `;
          sRow.querySelector('[data-f="sz"]').addEventListener("change", (e) => updateElement(selectedId, { fontSize: e.target.value ? Number(e.target.value) : undefined }));
          sRow.querySelector('[data-f="tr"]').addEventListener("change", (e) => updateElement(selectedId, { letterSpacing: e.target.value !== "" ? Number(e.target.value) : undefined }));
          insCard.appendChild(sRow);

          insCard.appendChild(createColorWheelPicker({ label: "Color Texto", value: data.color, onChange: (color) => updateElement(selectedId, { color: color || undefined }) }));
          insCard.appendChild(createColorWheelPicker({ label: "Fondo Bloque", value: data.bgColor, allowTransparent: true, onChange: (bgColor) => updateElement(selectedId, { bgColor: bgColor || undefined }) }));
        } else {
          const isHero = selectedId.includes("hero") || selectedId.includes("portada");
          const upBtn = document.createElement("button");
          upBtn.type = "button";
          upBtn.className = "cms-ed-btn cms-ed-btn-primary";
          upBtn.textContent = "⬆ Reemplazar Imagen (Cuantizada)";
          const fInp = document.createElement("input");
          fInp.type = "file";
          fInp.accept = "image/*";
          fInp.style.display = "none";
          upBtn.addEventListener("click", () => fInp.click());
          fInp.addEventListener("change", (e) => {
            const f = e.target.files && e.target.files[0];
            if (f) handleQuantizedImageFile(f, isHero, (res) => updateElement(selectedId, { imageUrl: res.url }));
          });
          insCard.appendChild(upBtn);
          insCard.appendChild(fInp);
        }

        const pRow = document.createElement("div");
        pRow.className = "cms-ed-row2";
        pRow.innerHTML = `
          <div><label class="cms-ed-label">Mover X (px)</label><input class="cms-ed-input" data-f="x" type="number" value="${data.offsetX || 0}"></div>
          <div><label class="cms-ed-label">Mover Y (px)</label><input class="cms-ed-input" data-f="y" type="number" value="${data.offsetY || 0}"></div>
        `;
        pRow.querySelector('[data-f="x"]').addEventListener("change", (e) => updateElement(selectedId, { offsetX: Number(e.target.value) || 0 }));
        pRow.querySelector('[data-f="y"]').addEventListener("change", (e) => updateElement(selectedId, { offsetY: Number(e.target.value) || 0 }));
        insCard.appendChild(pRow);
        body.appendChild(insCard);
      } else {
        const hint = document.createElement("div");
        hint.className = "cms-ed-card";
        hint.innerHTML = `<p style="margin:0;font-size:11px;color:#a1a1aa;line-height:1.45;">💡 <strong style="color:#fff;">Tip:</strong> Haz clic en cualquier texto o imagen de la invitación para personalizar su fuente, color, fondo o posición libremente.</p>`;
        body.appendChild(hint);
      }

      // Tema Global
      const themeCard = document.createElement("div");
      themeCard.className = "cms-ed-card";
      themeCard.innerHTML = `<span class="cms-ed-pill">Tema Global de la Invitación</span>`;
      const gFontSel = document.createElement("select");
      gFontSel.className = "cms-ed-select";
      FONT_OPTIONS.forEach((f) => {
        const o = document.createElement("option");
        o.value = f.value;
        o.textContent = f.name;
        if ((cfg.theme.globalFont || "") === f.value) o.selected = true;
        gFontSel.appendChild(o);
      });
      gFontSel.addEventListener("change", (e) => updateTheme({ globalFont: e.target.value || undefined }));
      themeCard.appendChild(gFontSel);
      themeCard.appendChild(createColorWheelPicker({ label: "Fondo del Sitio", value: cfg.theme.siteBgColor, onChange: (siteBgColor) => updateTheme({ siteBgColor: siteBgColor || undefined }) }));
      themeCard.appendChild(createColorWheelPicker({ label: "Fondo Tarjetas / Papel", value: cfg.theme.paperBgColor, onChange: (paperBgColor) => updateTheme({ paperBgColor: paperBgColor || undefined }) }));
      themeCard.appendChild(createColorWheelPicker({ label: "Color Texto Global", value: cfg.theme.textColor, onChange: (textColor) => updateTheme({ textColor: textColor || undefined }) }));
      themeCard.appendChild(createColorWheelPicker({ label: "Color Acento / Detalles", value: cfg.theme.accentColor, onChange: (accentColor) => updateTheme({ accentColor: accentColor || undefined }) }));
      body.appendChild(themeCard);

      // Gestor de Galería 3D
      const galCard = document.createElement("div");
      galCard.className = "cms-ed-card";
      const galleryItems = Array.isArray(cfg.gallery) && cfg.gallery.length > 0 ? cfg.gallery : global.CMSRuntime.getDefaultGallery();
      galCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="cms-ed-pill">Galería 3D (${galleryItems.length} fotos)</span>
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="add-gal" style="padding:4px 8px;font-size:10px;">+ Subir Foto</button>
          <input type="file" accept="image/*" style="display:none;" data-role="add-gal-file">
        </div>
        <div data-role="gal-list" style="display:flex;flex-direction:column;gap:6px;"></div>
      `;
      const addGalFile = galCard.querySelector('[data-role="add-gal-file"]');
      galCard.querySelector('[data-role="add-gal"]').addEventListener("click", () => addGalFile.click());
      addGalFile.addEventListener("change", (e) => {
        const f = e.target.files && e.target.files[0];
        if (!f) return;
        handleQuantizedImageFile(f, false, (res) => {
          commitChange((c) => {
            const baseList = Array.isArray(c.gallery) && c.gallery.length > 0 ? [...c.gallery] : cloneConfig(global.CMSRuntime.getDefaultGallery());
            baseList.push({ id: `slide_${Date.now()}`, src: res.url, caption: "Nuevo recuerdo", alt: "Fotografía" });
            c.gallery = baseList;
          });
        });
      });

      const galList = galCard.querySelector('[data-role="gal-list"]');
      galleryItems.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className = "cms-ed-sec-item";
        row.innerHTML = `
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1;">
            ${item.src ? `<img src="${esc(item.src)}" alt="" style="width:30px;height:36px;object-fit:cover;border-radius:6px;flex-shrink:0;">` : `<span style="width:30px;height:36px;border-radius:6px;background:rgba(255,255,255,.08);display:grid;place-items:center;font-size:10px;color:#71717a;flex-shrink:0;">—</span>`}
            <input class="cms-ed-input" type="text" value="${esc(item.caption || "")}" placeholder="Pie de foto ${idx + 1}" style="padding:4px 7px;font-size:11px;">
          </div>
          <div style="display:flex;gap:3px;flex-shrink:0;">
            <button type="button" class="cms-ed-iconbtn" data-role="rep" title="Reemplazar foto">⬆</button>
            <button type="button" class="cms-ed-iconbtn" data-role="del" title="Quitar" style="color:#f87171;">✕</button>
            <input type="file" accept="image/*" style="display:none;" data-role="rep-file">
          </div>
        `;
        row.querySelector('input[type="text"]').addEventListener("change", (e) => {
          commitChange((c) => {
            const list = Array.isArray(c.gallery) && c.gallery.length > 0 ? [...c.gallery] : cloneConfig(global.CMSRuntime.getDefaultGallery());
            if (list[idx]) list[idx].caption = e.target.value;
            c.gallery = list;
          });
        });
        const repFile = row.querySelector('[data-role="rep-file"]');
        row.querySelector('[data-role="rep"]').addEventListener("click", () => repFile.click());
        repFile.addEventListener("change", (e) => {
          const f = e.target.files && e.target.files[0];
          if (!f) return;
          handleQuantizedImageFile(f, false, (res) => {
            commitChange((c) => {
              const list = Array.isArray(c.gallery) && c.gallery.length > 0 ? [...c.gallery] : cloneConfig(global.CMSRuntime.getDefaultGallery());
              list[idx] = { ...(list[idx] || {}), src: res.url, empty: false };
              c.gallery = list;
            });
          });
        });
        row.querySelector('[data-role="del"]').addEventListener("click", () => {
          if (galleryItems.length <= 1) return showToast("Debe quedar al menos 1 foto");
          commitChange((c) => {
            const list = Array.isArray(c.gallery) && c.gallery.length > 0 ? [...c.gallery] : cloneConfig(global.CMSRuntime.getDefaultGallery());
            list.splice(idx, 1);
            c.gallery = list;
          });
        });
        galList.appendChild(row);
      });
      body.appendChild(galCard);
    }

    // =========================================================================
    // TAB 4: 👥 INVITADOS (Límites RSVP + Pases VIP ?pases= + Lista + CSV)
    // =========================================================================
    if (activeTab === "guests") {
      const rsvpCfg = cfg.rsvp || {};
      const maxPer = parseInt(rsvpCfg.maxGuestsPerRsvp || 10, 10) || 10;
      const totalCap = parseInt(rsvpCfg.totalGuestCap || 0, 10) || 0;
      const confirmed = Number(remoteRsvps.confirmedGuests || 0);

      // 1. Reglas y Límites de Invitados
      const limCard = document.createElement("div");
      limCard.className = "cms-ed-card";
      limCard.innerHTML = `<span class="cms-ed-pill">Límites de Invitados (Validado en Cloudflare)</span>`;

      limCard.appendChild(createToggleRow("Recibir confirmaciones (RSVP abierto)", rsvpCfg.enabled !== false, (on) => updateRsvp({ enabled: on })));

      const limRow = document.createElement("div");
      limRow.className = "cms-ed-row2";
      limRow.innerHTML = `
        <div>
          <label class="cms-ed-label">Máx. por familia</label>
          <input class="cms-ed-input" data-r="max" type="number" min="1" max="50" value="${maxPer}">
        </div>
        <div>
          <label class="cms-ed-label">Cupo total (0 = sin límite)</label>
          <input class="cms-ed-input" data-r="cap" type="number" min="0" max="5000" value="${totalCap}">
        </div>
      `;
      limRow.querySelector('[data-r="max"]').addEventListener("change", (e) => {
        updateRsvp({ maxGuestsPerRsvp: Math.min(50, Math.max(1, parseInt(e.target.value, 10) || 1)) });
      });
      limRow.querySelector('[data-r="cap"]').addEventListener("change", (e) => {
        updateRsvp({ totalGuestCap: Math.max(0, parseInt(e.target.value, 10) || 0) });
      });
      limCard.appendChild(limRow);

      if (totalCap > 0) {
        const pct = Math.min(100, Math.round((confirmed / totalCap) * 100));
        const capBar = document.createElement("div");
        capBar.innerHTML = `
          <div style="display:flex;justify-content:space-between;font-size:11px;">
            <span>Ocupación actual</span>
            <strong style="color:${pct >= 95 ? "#f87171" : "#34d399"};">${confirmed} / ${totalCap} (${pct}%)</strong>
          </div>
          <div class="cms-bar-track"><div class="cms-bar-fill" style="width:${pct}%"></div></div>
        `;
        limCard.appendChild(capBar);
      }

      limCard.appendChild(createToggleRow("Permitir nota / alergias / canción", rsvpCfg.showNote !== false, (on) => updateRsvp({ showNote: on })));

      const waWrap = document.createElement("div");
      waWrap.innerHTML = `
        <label class="cms-ed-label">WhatsApp opcional (ej. 523312345678)</label>
        <input class="cms-ed-input" type="tel" value="${esc(rsvpCfg.whatsappNumber || "")}" placeholder="Con código de país, sin +">
        <p class="cms-ed-help">Si lo llenas, al confirmar aparecerá un botón para avisarte también por WhatsApp.</p>
      `;
      waWrap.querySelector("input").addEventListener("change", (e) => updateRsvp({ whatsappNumber: e.target.value.trim() }, true));
      limCard.appendChild(waWrap);

      if (rsvpCfg.enabled === false) {
        const closedWrap = document.createElement("div");
        closedWrap.innerHTML = `
          <label class="cms-ed-label">Mensaje cuando RSVP está cerrado</label>
          <input class="cms-ed-input" type="text" value="${esc(rsvpCfg.closedMessage || "Las confirmaciones de asistencia están cerradas.")}">
        `;
        closedWrap.querySelector("input").addEventListener("change", (e) => updateRsvp({ closedMessage: e.target.value.trim() }, true));
        limCard.appendChild(closedWrap);
      }
      body.appendChild(limCard);

      // 2. Generador de Enlaces Personalizados por Familia (Pases VIP)
      const vipCard = document.createElement("div");
      vipCard.className = "cms-ed-card";
      vipCard.innerHTML = `
        <span class="cms-ed-pill">🎟 Generador de Pases por Familia</span>
        <p class="cms-ed-help" style="margin-top:0;">Crea un enlace exclusivo que prellena el nombre del invitado y limita sus pases exactos.</p>
        <div class="cms-ed-row2">
          <div>
            <label class="cms-ed-label">Nombre / Familia</label>
            <input class="cms-ed-input" data-v="name" type="text" placeholder="Ej. Familia Pérez">
          </div>
          <div>
            <label class="cms-ed-label">Pases asignados</label>
            <input class="cms-ed-input" data-v="passes" type="number" min="1" max="25" value="2">
          </div>
        </div>
        <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-v="copy" style="width:100%;">📋 Copiar enlace con pases</button>
      `;
      vipCard.querySelector('[data-v="copy"]').addEventListener("click", () => {
        const nm = vipCard.querySelector('[data-v="name"]').value.trim();
        const ps = Math.max(1, parseInt(vipCard.querySelector('[data-v="passes"]').value, 10) || 1);
        const u = new URL(window.location.href);
        u.searchParams.delete("editor");
        if (global.CMSRuntime.slug === "default") u.searchParams.delete("id");
        else u.searchParams.set("id", global.CMSRuntime.slug);
        if (nm) u.searchParams.set("invitado", nm);
        u.searchParams.set("pases", String(ps));
        navigator.clipboard.writeText(u.toString()).then(() => showToast(`Enlace copiado (${nm || "Invitado"} · ${ps} ${ps === 1 ? "pase" : "pases"})`));
      });
      body.appendChild(vipCard);

      // 3. Lista de Confirmaciones en Vivo + Exportar CSV
      const listCard = document.createElement("div");
      listCard.className = "cms-ed-card";
      const list = (remoteRsvps && remoteRsvps.rsvps) || [];
      listCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="cms-ed-pill">Confirmaciones (${list.length})</span>
          <button type="button" class="cms-ed-btn" data-act="csv" style="padding:4px 8px;font-size:10px;">📥 Excel CSV</button>
        </div>
        <div style="display:flex;gap:12px;font-size:11px;">
          <span style="color:#34d399;">✓ Asisten: <strong>${confirmed}</strong></span>
          <span style="color:#fca5a5;">✕ No asisten: <strong>${remoteRsvps.declinedCount || 0}</strong></span>
        </div>
        <div data-role="rsvp-list" style="display:flex;flex-direction:column;gap:5px;max-height:220px;overflow-y:auto;"></div>
      `;
      listCard.querySelector('[data-act="csv"]').addEventListener("click", exportRsvpsCsv);
      const rsvpListEl = listCard.querySelector('[data-role="rsvp-list"]');
      if (list.length === 0) {
        rsvpListEl.innerHTML = `<p class="cms-ed-help">Sin respuestas registradas todavía.</p>`;
      } else {
        list.forEach((item) => {
          const r = document.createElement("div");
          r.className = "cms-ed-sec-item";
          r.innerHTML = `
            <div style="font-size:11px;min-width:0;">
              <div><strong style="color:#fff;">${esc(item.guest_name)}</strong>
                <span style="color:${item.attendance === "yes" ? "#34d399" : "#fca5a5"};margin-left:5px;">
                  ${item.attendance === "yes" ? `Sí (${item.guests})` : "No asiste"}
                </span>
              </div>
              ${item.note ? `<div style="font-size:10px;color:#a1a1aa;margin-top:2px;">“${esc(item.note)}”</div>` : ""}
            </div>
            <button type="button" class="cms-ed-iconbtn" style="color:#f87171;">✕</button>
          `;
          r.querySelector("button").addEventListener("click", async () => {
            await fetch(`${global.CMSRuntime.API_BASE}/api/rsvp/${global.CMSRuntime.site}/${global.CMSRuntime.slug}?id=${item.id}`, {
              method: "DELETE",
              headers: { "X-Admin-Pin": adminPin },
            });
            loadCloudData();
            global.CMSRuntime.fetchRsvpStatus();
          });
          rsvpListEl.appendChild(r);
        });
      }
      body.appendChild(listCard);
    }

    // =========================================================================
    // TAB 5: 🔗 CLIENTES (Multi-Invitación ilimitada ?id=slug)
    // =========================================================================
    if (activeTab === "clients") {
      const createCard = document.createElement("div");
      createCard.className = "cms-ed-card";
      createCard.innerHTML = `
        <span class="cms-ed-pill">Crear o Clonar Invitación</span>
        <p class="cms-ed-help" style="margin-top:0;">Genera miles de invitaciones distintas con la misma plantilla usando <code>?id=cliente</code>.</p>
        <input class="cms-ed-input" type="text" placeholder="ej. sofia-xv o ana-y-carlos" data-role="new-slug">
        <div class="cms-ed-row2">
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="new-blank">Nueva limpia</button>
          <button type="button" class="cms-ed-btn" data-role="clone-cur">Clonar actual</button>
        </div>
      `;
      const slugInput = createCard.querySelector('[data-role="new-slug"]');
      const cleanSlug = () =>
        slugInput.value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");

      createCard.querySelector('[data-role="new-blank"]').addEventListener("click", () => {
        const s = cleanSlug();
        if (!s) return showToast("Escribe un nombre válido (ej. sofia-2026)");
        const u = new URL(window.location.href);
        u.searchParams.set("id", s);
        u.searchParams.set("editor", "1");
        window.location.href = u.toString();
      });
      createCard.querySelector('[data-role="clone-cur"]').addEventListener("click", async () => {
        const s = cleanSlug();
        if (!s) return showToast("Escribe un nombre para el clon");
        const ok = await publishToCloudflare(s);
        if (ok) {
          showToast(`Clonada a «${s}», abriendo...`);
          const u = new URL(window.location.href);
          u.searchParams.set("id", s);
          u.searchParams.set("editor", "1");
          window.location.href = u.toString();
        }
      });
      body.appendChild(createCard);

      const shareCard = document.createElement("div");
      shareCard.className = "cms-ed-card";
      const publicUrl = (() => {
        const u = new URL(window.location.href);
        u.searchParams.delete("editor");
        u.searchParams.delete("invitado");
        u.searchParams.delete("pases");
        if (global.CMSRuntime.slug === "default") u.searchParams.delete("id");
        else u.searchParams.set("id", global.CMSRuntime.slug);
        return u.toString();
      })();
      shareCard.innerHTML = `
        <span class="cms-ed-pill">Enlace Público Actual</span>
        <div style="font-size:11px;color:#34d399;word-break:break-all;">${esc(publicUrl)}</div>
        <button type="button" class="cms-ed-btn" style="width:100%;">📋 Copiar enlace público</button>
      `;
      shareCard.querySelector("button").addEventListener("click", () => {
        navigator.clipboard.writeText(publicUrl).then(() => showToast("Enlace público copiado"));
      });
      body.appendChild(shareCard);

      const listCard = document.createElement("div");
      listCard.className = "cms-ed-card";
      listCard.innerHTML = `<span class="cms-ed-pill">Guardadas en Cloudflare (${remoteInvitations.length})</span>`;
      if (remoteInvitations.length === 0) {
        listCard.innerHTML += `<p class="cms-ed-help">Presiona «Publicar en Tiempo Real» para guardar esta invitación en la nube.</p>`;
      } else {
        remoteInvitations.forEach((inv) => {
          const row = document.createElement("div");
          row.className = "cms-ed-sec-item";
          row.innerHTML = `
            <div style="min-width:0;">
              <div style="font-size:12px;font-weight:700;color:${inv.slug === global.CMSRuntime.slug ? "#34d399" : "#fff"};">${esc(inv.slug)}</div>
              <div style="font-size:10px;color:#a1a1aa;">v${inv.version} · ${global.CMSQuantizer.formatBytes(inv.byte_size)}</div>
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="cms-ed-btn" data-act="open" style="padding:4px 8px;font-size:10px;">Abrir</button>
              ${inv.slug !== "default" ? `<button type="button" class="cms-ed-btn cms-ed-btn-danger" data-act="del" style="padding:4px 7px;font-size:10px;">✕</button>` : ""}
            </div>
          `;
          row.querySelector('[data-act="open"]').addEventListener("click", () => {
            const u = new URL(window.location.href);
            if (inv.slug === "default") u.searchParams.delete("id");
            else u.searchParams.set("id", inv.slug);
            u.searchParams.set("editor", "1");
            window.location.href = u.toString();
          });
          const delBtn = row.querySelector('[data-act="del"]');
          if (delBtn) {
            delBtn.addEventListener("click", async () => {
              if (!window.confirm(`¿Eliminar "${inv.slug}" de Cloudflare?`)) return;
              await fetch(`${global.CMSRuntime.API_BASE}/api/config/${global.CMSRuntime.site}/${inv.slug}`, {
                method: "DELETE",
                headers: { "X-Admin-Pin": adminPin },
              });
              loadCloudData();
              showToast(`Eliminada «${inv.slug}»`);
            });
          }
          listCard.appendChild(row);
        });
      }
      body.appendChild(listCard);
    }

    // =========================================================================
    // TAB 6: ☁ NUBE (Cuantización + Almacenamiento $0 + GC + PIN)
    // =========================================================================
    if (activeTab === "cloud") {
      // Modo de cuantización predeterminado
      const qCard = document.createElement("div");
      qCard.className = "cms-ed-card";
      qCard.innerHTML = `
        <span class="cms-ed-pill">Motor de Cuantización de Imágenes</span>
        <select class="cms-ed-select">
          <option value="perceptual"${selectedQuantPreset === "perceptual" ? " selected" : ""}>Perceptual YCbCr (~28-42 KB · Recomendado)</option>
          <option value="ultra"${selectedQuantPreset === "ultra" ? " selected" : ""}>Ultra-Ligero 4:2:0 (~18-24 KB · Máximo ahorro)</option>
          <option value="palette256"${selectedQuantPreset === "palette256" ? " selected" : ""}>Paleta 256 Median-Cut + Dither</option>
        </select>
        <p class="cms-ed-help">Todas las imágenes se cuantizan en tu navegador, se dedupican por SHA-256 y se guardan en binario puro (sin base64).</p>
      `;
      qCard.querySelector("select").addEventListener("change", (e) => {
        selectedQuantPreset = e.target.value;
        showToast("Modo de cuantización actualizado");
      });
      body.appendChild(qCard);

      // Telemetría Cloudflare D1
      const stCard = document.createElement("div");
      stCard.className = "cms-ed-card";
      if (!remoteStats) {
        stCard.innerHTML = `<span class="cms-ed-pill">Cloudflare D1 (5 GB Gratis)</span><p class="cms-ed-help">Cargando estadísticas...</p>`;
      } else {
        const pct = Math.min(100, Math.max(0.4, remoteStats.usedPct || 0));
        stCard.innerHTML = `
          <span class="cms-ed-pill">Almacenamiento Cloudflare D1 (5 GB Gratis)</span>
          <div style="display:flex;justify-content:space-between;font-size:11px;">
            <span>Usado: <strong>${global.CMSQuantizer.formatBytes(remoteStats.totalUsedBytes)}</strong></span>
            <span style="color:#34d399;">Ahorrado: ${global.CMSQuantizer.formatBytes(remoteStats.savedBytes)}</span>
          </div>
          <div class="cms-bar-track"><div class="cms-bar-fill" style="width:${pct}%"></div></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;font-size:10.5px;color:#a1a1aa;">
            <div>Invitaciones: <strong style="color:#fff;">${remoteStats.invitationsCount}</strong></div>
            <div>Imágenes únicas: <strong style="color:#fff;">${remoteStats.assetsCount}</strong></div>
            <div>RSVPs totales: <strong style="color:#fff;">${remoteStats.rsvpsCount}</strong></div>
            <div>Capacidad est.: <strong style="color:#34d399;">~${remoteStats.estimatedMaxInvitations.toLocaleString("es-MX")}</strong></div>
          </div>
          <button type="button" class="cms-ed-btn" data-role="gc" style="width:100%;">🧹 Limpiar imágenes sin uso (GC)</button>
        `;
        stCard.querySelector('[data-role="gc"]').addEventListener("click", async () => {
          const r = await fetch(`${global.CMSRuntime.API_BASE}/api/assets/gc`, {
            method: "POST",
            headers: { "X-Admin-Pin": adminPin },
          }).then((res) => res.json());
          showToast(`Limpieza lista: ${r.removed || 0} imágenes (${global.CMSQuantizer.formatBytes(r.freedBytes || 0)} liberados)`);
          loadCloudData();
        });
      }
      body.appendChild(stCard);

      // Cambiar PIN
      const pinCard = document.createElement("div");
      pinCard.className = "cms-ed-card";
      pinCard.innerHTML = `
        <span class="cms-ed-pill">Seguridad · PIN de Administrador</span>
        <div style="display:flex;gap:6px;">
          <input class="cms-ed-input" type="password" placeholder="Nuevo PIN (4+ caracteres)" data-role="npin">
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="save-pin">Guardar</button>
        </div>
      `;
      pinCard.querySelector('[data-role="save-pin"]').addEventListener("click", async () => {
        const np = pinCard.querySelector('[data-role="npin"]').value.trim();
        if (np.length < 4) return showToast("El PIN debe tener al menos 4 caracteres");
        const r = await fetch(`${global.CMSRuntime.API_BASE}/api/auth/pin`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Admin-Pin": adminPin },
          body: JSON.stringify({ newPin: np }),
        }).then((res) => res.json());
        if (r && r.ok) {
          adminPin = np;
          sessionStorage.setItem(PIN_SESSION_KEY, np);
          pinCard.querySelector('[data-role="npin"]').value = "";
          showToast("PIN actualizado en Cloudflare");
        } else {
          showToast(r.error || "Error al cambiar PIN");
        }
      });
      body.appendChild(pinCard);
    }

    sidebarEl.appendChild(body);

    // Footer
    const footer = document.createElement("div");
    footer.className = "cms-ed-footer";
    footer.innerHTML = `
      <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-act="publish" style="width:100%;padding:10px;" ${isSaving ? "disabled" : ""}>
        ${isSaving ? "Publicando en Cloudflare..." : isDirty ? '<span class="cms-dirty-dot"></span> ☁ Publicar Cambios en Tiempo Real' : "☁ Publicar en Tiempo Real"}
      </button>
      <div class="cms-ed-footer-row">
        <button type="button" class="cms-ed-btn" data-act="export">↓ JSON</button>
        <button type="button" class="cms-ed-btn" data-act="import">↑ Importar</button>
        <button type="button" class="cms-ed-btn cms-ed-btn-danger" data-act="reset">↺ Reset</button>
        <input type="file" accept="application/json" style="display:none;" data-act="import-file">
      </div>
    `;

    footer.querySelector('[data-act="publish"]').addEventListener("click", () => publishToCloudflare());
    footer.querySelector('[data-act="export"]').addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(getConfig(), null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invitacion-${global.CMSRuntime.site}-${global.CMSRuntime.slug}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
    const impFile = footer.querySelector('[data-act="import-file"]');
    footer.querySelector('[data-act="import"]').addEventListener("click", () => impFile.click());
    impFile.addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.target.result));
          commitChange((c) => {
            c.theme = parsed.theme || {};
            c.elements = parsed.elements || {};
            c.sections = Array.isArray(parsed.sections) ? parsed.sections : [];
            c.gallery = Array.isArray(parsed.gallery) ? parsed.gallery : null;
            c.meta = parsed.meta || {};
            c.rsvp = parsed.rsvp || {};
            c.layout = parsed.layout || {};
          });
          showToast("JSON importado. Presiona Publicar para subir a Cloudflare.");
        } catch (_) {
          showToast("Archivo JSON inválido");
        }
      };
      reader.readAsText(f);
    });
    footer.querySelector('[data-act="reset"]').addEventListener("click", () => {
      if (!window.confirm("¿Restablecer esta invitación a los valores originales de la plantilla?")) return;
      commitChange((c) => {
        c.theme = {};
        c.elements = {};
        c.sections = [];
        c.gallery = null;
        c.meta = {};
        c.rsvp = {};
        c.layout = {};
      });
      global.CMSRuntime.clearLocalCache();
      selectElement(null);
      showToast("Plantilla restablecida. Presiona Publicar para guardar en Cloudflare.");
    });

    sidebarEl.appendChild(footer);
    document.body.appendChild(sidebarEl);
  }

  // ---- Global Page Listeners ----
  let listenersBound = false;

  function bindPageListeners() {
    if (listenersBound) return;
    listenersBound = true;

    document.addEventListener(
      "click",
      (e) => {
        if (!isEditMode) return;
        if (e.target.closest('[data-editor-ui="true"]')) return;
        const cmsTarget = e.target.closest("[data-cms-id]");
        if (cmsTarget) {
          e.preventDefault();
          e.stopPropagation();
          selectElement(cmsTarget.dataset.cmsId);
        } else {
          selectElement(null);
        }
      },
      true
    );

    document.addEventListener(
      "dblclick",
      (e) => {
        if (!isEditMode) return;
        if (e.target.closest('[data-editor-ui="true"]')) return;
        const cmsTarget = e.target.closest("[data-cms-id]");
        if (cmsTarget) {
          e.preventDefault();
          e.stopPropagation();
          openInlineTextEditor(cmsTarget.dataset.cmsId);
        }
      },
      true
    );

    window.addEventListener("scroll", positionFloatingToolbar, true);
    window.addEventListener("resize", positionFloatingToolbar);

    window.addEventListener("keydown", (e) => {
      if (!isEditMode) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        publishToCloudflare();
        return;
      }
      const tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape") selectElement(null);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "y" || (e.shiftKey && e.key.toLowerCase() === "z"))) {
        e.preventDefault();
        redo();
      }
    });
  }

  function setEditMode(active) {
    isEditMode = Boolean(active);
    document.body.classList.toggle("cms-edit-active", isEditMode);
    global.CMSRuntime.setEditModeActive(isEditMode);
    if (!isEditMode) {
      selectElement(null);
      closeInlineTextEditor();
    } else {
      global.CMSRuntime.ensureGoogleFontsLoaded();
      bindPageListeners();
      loadCloudData();
    }
    renderFloatingToolbar();
    renderSidebar();
  }

  // ---- PIN Unlock Modal ----
  function openPinModal() {
    if (document.querySelector(".cms-pin-backdrop")) return;
    const backdrop = document.createElement("div");
    backdrop.className = "cms-pin-backdrop";
    backdrop.setAttribute("data-editor-ui", "true");
    backdrop.innerHTML = `
      <form class="cms-pin-card">
        <h3>✦ Studio Editor en Tiempo Real</h3>
        <p>Ingresa tu PIN de administrador para abrir el panel de edición global conectado a Cloudflare.</p>
        <input class="cms-pin-input" type="password" autocomplete="current-password" placeholder="••••" autofocus>
        <p class="cms-pin-err"></p>
        <div class="cms-pin-actions">
          <button type="button" class="cms-ed-btn" data-act="cancel" style="flex:1;">Cancelar</button>
          <button type="submit" class="cms-ed-btn cms-ed-btn-primary" style="flex:1;">Desbloquear</button>
        </div>
      </form>
    `;

    const form = backdrop.querySelector("form");
    const inp = backdrop.querySelector("input");
    const err = backdrop.querySelector(".cms-pin-err");

    backdrop.querySelector('[data-act="cancel"]').addEventListener("click", () => backdrop.remove());
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) backdrop.remove();
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const val = inp.value.trim();
      if (!val) {
        err.textContent = "Ingresa el PIN.";
        return;
      }
      err.textContent = "Verificando con Cloudflare...";
      try {
        const resp = await fetch(`${global.CMSRuntime.API_BASE}/api/auth/verify`, {
          method: "POST",
          headers: { "X-Admin-Pin": val },
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data.ok) {
          adminPin = val;
          sessionStorage.setItem(PIN_SESSION_KEY, val);
          backdrop.remove();
          isSidebarOpen = true;
          setEditMode(true);
          showToast("Studio Editor activado · Usa el panel o haz clic en cualquier texto/foto");
        } else {
          err.textContent = "PIN incorrecto.";
        }
      } catch (_) {
        err.textContent = "No se pudo conectar con Cloudflare.";
      }
    });

    document.body.appendChild(backdrop);
    inp.focus();
  }

  async function launch() {
    if (adminPin) {
      try {
        const r = await fetch(`${global.CMSRuntime.API_BASE}/api/auth/verify`, {
          method: "POST",
          headers: { "X-Admin-Pin": adminPin },
        });
        if (r.ok) {
          isSidebarOpen = true;
          setEditMode(true);
          showToast("Studio Editor activado");
          return;
        }
      } catch (_) {}
      adminPin = "";
      sessionStorage.removeItem(PIN_SESSION_KEY);
    }
    openPinModal();
  }

  global.CMSVisualEditor = {
    launch,
    setEditMode,
  };
})(window);
