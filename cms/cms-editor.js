// ============================================================================
// CMS-EDITOR.JS — EDITOR VISUAL COMPLETO EN TIEMPO REAL + CLOUDFLARE D1
// Integra todas las capacidades del Editor Visual Base:
// - 24 Google Fonts, ColorWheelPicker (rueda RGB + HEX + 20 colores + transp.)
// - Edición inline por doble clic, arrastre libre X/Y (mouse + touch)
// - Barra flotante contextual + Panel lateral de 5 pestañas:
//   Global | Secciones | Elemento | Clientes (?id=) | Nube & RSVP
// - Subida de imágenes con cuantización avanzada (Perceptual/Ultra/Median-Cut)
//   y deduplicación SHA-256 antes de publicar en Cloudflare D1
// - Historial Undo/Redo (Ctrl+Z / Ctrl+Y), Exportar/Importar JSON, Reset
// ============================================================================

(function (global) {
  "use strict";

  const FONT_OPTIONS = [
    { name: "Original de plantilla", value: "", category: "default" },
    { name: "Sistema (Sans)", value: "ui-sans-serif, system-ui, sans-serif", category: "sans" },
    { name: "Inter", value: "'Inter', sans-serif", category: "sans" },
    { name: "Montserrat", value: "'Montserrat', sans-serif", category: "sans" },
    { name: "Poppins", value: "'Poppins', sans-serif", category: "sans" },
    { name: "Outfit", value: "'Outfit', sans-serif", category: "sans" },
    { name: "Space Grotesk", value: "'Space Grotesk', sans-serif", category: "sans" },
    { name: "DM Sans", value: "'DM Sans', sans-serif", category: "sans" },
    { name: "Raleway", value: "'Raleway', sans-serif", category: "sans" },
    { name: "Roboto", value: "'Roboto', sans-serif", category: "sans" },
    { name: "Nunito", value: "'Nunito', sans-serif", category: "sans" },
    { name: "Exo 2", value: "'Exo 2', sans-serif", category: "sans" },
    { name: "Syne", value: "'Syne', sans-serif", category: "display" },
    { name: "Bebas Neue", value: "'Bebas Neue', cursive", category: "display" },
    { name: "Anton", value: "'Anton', sans-serif", category: "display" },
    { name: "Oswald", value: "'Oswald', sans-serif", category: "display" },
    { name: "Righteous", value: "'Righteous', cursive", category: "display" },
    { name: "Playfair Display", value: "'Playfair Display', serif", category: "serif" },
    { name: "Cinzel", value: "'Cinzel', serif", category: "serif" },
    { name: "Cormorant Garamond", value: "'Cormorant Garamond', serif", category: "serif" },
    { name: "Serif Clásico", value: "Georgia, 'Times New Roman', serif", category: "serif" },
    { name: "Dancing Script", value: "'Dancing Script', cursive", category: "script" },
    { name: "Pacifico", value: "'Pacifico', cursive", category: "script" },
    { name: "Lobster", value: "'Lobster', cursive", category: "script" },
    { name: "Mono / Código", value: "'Courier New', Courier, monospace", category: "mono" },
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

  const PIN_SESSION_KEY = "inv_cms_admin_pin_v1";

  let adminPin = sessionStorage.getItem(PIN_SESSION_KEY) || "";
  let isEditMode = false;
  let isSidebarOpen = true;
  let activeTab = "theme"; // theme | sections | inspector | clients | cloud
  let selectedId = null;
  let activeFloatPop = null; // null | 'font' | 'color' | 'image' | 'link'
  let selectedQuantPreset = "perceptual";
  let isSaving = false;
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

  function commitChange(mutator) {
    const prev = cloneConfig(getConfig());
    const next = cloneConfig(prev);
    mutator(next);
    past = [...past.slice(-39), prev];
    future = [];
    global.CMSRuntime.applyConfig(next);
    syncSelectionHighlight();
    renderFloatingToolbar();
    renderSidebar();
  }

  function undo() {
    if (past.length === 0) return;
    const prev = past.pop();
    future.unshift(cloneConfig(getConfig()));
    global.CMSRuntime.applyConfig(prev);
    syncSelectionHighlight();
    renderFloatingToolbar();
    renderSidebar();
  }

  function redo() {
    if (future.length === 0) return;
    const next = future.shift();
    past.push(cloneConfig(getConfig()));
    global.CMSRuntime.applyConfig(next);
    syncSelectionHighlight();
    renderFloatingToolbar();
    renderSidebar();
  }

  function updateElement(id, patch) {
    commitChange((cfg) => {
      cfg.elements = cfg.elements || {};
      cfg.elements[id] = { ...(cfg.elements[id] || {}), ...patch };
    });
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

  function addSection(type) {
    const id = `sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const templates = {
      text: {
        id,
        type: "text",
        title: "Código de vestimenta",
        content: "Etiqueta formal. Nos encantará verte lucir espectacular en esta ocasión tan especial.",
      },
      features: {
        id,
        type: "features",
        title: "Detalles importantes",
        subtitle: "Información útil para disfrutar al máximo",
        items: [
          { title: "Vestimenta", description: "Formal / Gala. Se sugiere calzado cómodo para el baile." },
          { title: "Mesa de regalos", description: "Tu presencia es nuestro mejor regalo. También contamos con buzón de sobres." },
          { title: "Hospedaje", description: "Hoteles cercanos disponibles a 10 minutos de la recepción." },
        ],
      },
      banner: {
        id,
        type: "banner",
        title: "Mesa de regalos",
        subtitle: "Lo más valioso para nosotros es compartir este día contigo.",
        buttonText: "Ver mesa de regalos",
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
        title: "¿Necesitas indicaciones o tienes alguna duda?",
        buttonText: "Enviar mensaje por WhatsApp",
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

    commitChange((cfg) => {
      cfg.sections = [...(cfg.sections || []), templates[type] || templates.text];
    });
    showToast("Sección agregada al final de la invitación");
  }

  function removeSection(id) {
    commitChange((cfg) => {
      cfg.sections = (cfg.sections || []).filter((s) => s.id !== id);
    });
  }

  function moveSection(id, dir) {
    commitChange((cfg) => {
      const list = [...(cfg.sections || [])];
      const idx = list.findIndex((s) => s.id === id);
      if (idx === -1) return;
      const target = dir === "up" ? idx - 1 : idx + 1;
      if (target < 0 || target >= list.length) return;
      const [item] = list.splice(idx, 1);
      list.splice(target, 0, item);
      cfg.sections = list;
    });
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
    if (id && activeTab === "inspector") renderSidebar();
  }

  // ---- ColorWheelPicker DOM Builder ----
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
    const cfg = getConfig();
    const currentText = (cfg.elements && cfg.elements[id] && cfg.elements[id].text) ?? el.innerText;
    const rect = el.getBoundingClientRect();

    inlineEditorEl = document.createElement("div");
    inlineEditorEl.className = "cms-inline-editor";
    inlineEditorEl.setAttribute("data-editor-ui", "true");
    inlineEditorEl.style.top = `${Math.max(16, Math.min(window.innerHeight - 190, rect.top))}px`;
    inlineEditorEl.style.left = `${Math.max(12, Math.min(window.innerWidth - 472, rect.left))}px`;

    inlineEditorEl.innerHTML = `
      <span class="cms-ed-label" style="margin-bottom:6px;color:#34d399;">Editando: ${el.dataset.cmsLabel || id}</span>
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
    const top = Math.max(10, Math.min(window.innerHeight - 70, rect.top - 52));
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

    // Label badge
    const badge = document.createElement("span");
    badge.className = "cms-float-badge";
    badge.textContent = label;
    row.appendChild(badge);

    // Drag handle (Pointer Events X/Y)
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

    if (kind === "text") {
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

      mkBtn("✎ Texto", "Editar texto (o doble clic)", false, () => openInlineTextEditor(selectedId));
      mkBtn("Aa", "Cambiar tipografía", activeFloatPop === "font", () => {
        activeFloatPop = activeFloatPop === "font" ? null : "font";
        renderFloatingToolbar();
      });
      mkBtn("🎨", "Color de texto", activeFloatPop === "color", () => {
        activeFloatPop = activeFloatPop === "color" ? null : "color";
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

      if (isLink) {
        mkBtn("🔗", "Cambiar enlace / Mapa", activeFloatPop === "link", () => {
          activeFloatPop = activeFloatPop === "link" ? null : "link";
          renderFloatingToolbar();
        });
      }
    } else {
      const imgBtn = document.createElement("button");
      imgBtn.type = "button";
      imgBtn.className = "cms-float-btn" + (activeFloatPop === "image" ? " active" : "");
      imgBtn.textContent = "🖼 Cambiar Imagen";
      imgBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        activeFloatPop = activeFloatPop === "image" ? null : "image";
        renderFloatingToolbar();
      });
      row.appendChild(imgBtn);
    }

    // Hide / Show
    const hideBtn = document.createElement("button");
    hideBtn.type = "button";
    hideBtn.className = "cms-float-btn" + (data.hidden ? " active" : "");
    hideBtn.title = data.hidden ? "Mostrar en vista pública" : "Ocultar en vista pública";
    hideBtn.textContent = data.hidden ? "👁" : "🙈";
    hideBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      updateElement(selectedId, { hidden: !data.hidden });
    });
    row.appendChild(hideBtn);

    // Reset element
    const rstBtn = document.createElement("button");
    rstBtn.type = "button";
    rstBtn.className = "cms-float-btn";
    rstBtn.title = "Restablecer este elemento";
    rstBtn.textContent = "↺";
    rstBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      resetElement(selectedId);
    });
    row.appendChild(rstBtn);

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

    if (activeFloatPop === "color") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      pop.style.padding = "0";
      pop.style.border = "0";
      pop.appendChild(
        createColorWheelPicker({
          label: "Color de Texto",
          value: data.color,
          onChange: (c) => updateElement(selectedId, { color: c || undefined }),
        })
      );
      floatBarEl.appendChild(pop);
    }

    if (activeFloatPop === "link") {
      const pop = document.createElement("div");
      pop.className = "cms-float-pop";
      const curHref = data.href || el.getAttribute("href") || "";
      pop.innerHTML = `
        <span class="cms-ed-label">Enlace / Google Maps URL</span>
        <input class="cms-ed-input" type="url" value="${curHref.replace(/"/g, "&quot;")}" placeholder="https://maps.google.com/...">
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
        <input class="cms-ed-input" data-role="url" type="url" value="${curSrc.replace(/"/g, "&quot;")}" placeholder="https://... URL de imagen">
        <div style="display:flex;gap:6px;margin-top:8px;">
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="apply-url" style="flex:1;">Usar URL</button>
          <button type="button" class="cms-ed-btn" data-role="upload">⬆ Subir foto</button>
          <input type="file" accept="image/*" style="display:none;" data-role="file">
        </div>
        ${lastUploadBadge ? `<p style="margin:7px 0 0;font-size:10px;color:#34d399;">${lastUploadBadge}</p>` : ""}
      `;

      const presetSel = pop.querySelector('[data-role="preset"]');
      const urlInp = pop.querySelector('[data-role="url"]');
      const fileInp = pop.querySelector('[data-role="file"]');
      presetSel.addEventListener("change", (e) => {
        selectedQuantPreset = e.target.value;
      });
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

  // ---- Publish to Cloudflare D1 (Deflate-Raw Binary Compression) ----
  async function publishToCloudflare() {
    if (isSaving) return;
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

      const resp = await fetch(
        `${global.CMSRuntime.API_BASE}/api/config/${global.CMSRuntime.site}/${global.CMSRuntime.slug}`,
        { method: "PUT", headers, body: packed.body }
      );
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        throw new Error(data.error || `Error ${resp.status}`);
      }
      global.CMSRuntime.saveLocalCache(cfg, data.version);
      lastSavedInfo = `v${data.version} · ${global.CMSQuantizer.formatBytes(data.byteSize)} (-${data.compressionPct}%)`;
      showToast(`¡Publicado en tiempo real! (${lastSavedInfo})`, 3600);
      loadCloudData();
    } catch (err) {
      showToast(`Error al publicar: ${err.message}`, 4200);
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
      fabEl.innerHTML = `<button type="button">${isEditMode ? "Abrir Panel Editor" : "✎ Volver al Modo Editor"}</button>`;
      fabEl.querySelector("button").addEventListener("click", () => {
        setEditMode(true);
        isSidebarOpen = true;
        renderSidebar();
      });
      document.body.appendChild(fabEl);
      return;
    }

    const cfg = getConfig();
    sidebarEl = document.createElement("aside");
    sidebarEl.className = "cms-ed-sidebar";
    sidebarEl.setAttribute("data-editor-ui", "true");
    sidebarEl.addEventListener("click", (e) => e.stopPropagation());

    // Header
    const header = document.createElement("div");
    header.className = "cms-ed-header";
    header.innerHTML = `
      <div>
        <h2 class="cms-ed-title"><span style="color:#10b981;">✦</span> Editor Visual · ${global.CMSRuntime.site.toUpperCase()}</h2>
        <p class="cms-ed-sub">ID: <strong>${global.CMSRuntime.slug}</strong> ${lastSavedInfo ? `· ${lastSavedInfo}` : ""}</p>
      </div>
      <div class="cms-ed-hbtns">
        <button type="button" class="cms-ed-iconbtn" data-act="undo" title="Deshacer (Ctrl+Z)" ${past.length === 0 ? "disabled" : ""}>↶</button>
        <button type="button" class="cms-ed-iconbtn" data-act="redo" title="Rehacer (Ctrl+Y)" ${future.length === 0 ? "disabled" : ""}>↷</button>
        <button type="button" class="cms-ed-iconbtn" data-act="preview" title="Ver como invitado">👁</button>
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

    // Tabs
    const tabs = document.createElement("div");
    tabs.className = "cms-ed-tabs";
    [
      { id: "theme", label: "Global" },
      { id: "sections", label: "Secciones" },
      { id: "inspector", label: "Elemento" },
      { id: "clients", label: "Clientes" },
      { id: "cloud", label: "Nube" },
    ].forEach((t) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "cms-ed-tab" + (activeTab === t.id ? " active" : "");
      b.textContent = t.label;
      b.addEventListener("click", () => {
        activeTab = t.id;
        if (t.id === "clients" || t.id === "cloud") loadCloudData();
        renderSidebar();
      });
      tabs.appendChild(b);
    });
    sidebarEl.appendChild(tabs);

    // Body
    const body = document.createElement("div");
    body.className = "cms-ed-body";

    // TAB 1: GLOBAL THEME + COUNTDOWN + 3D GALLERY MANAGER
    if (activeTab === "theme") {
      const fontWrap = document.createElement("div");
      fontWrap.innerHTML = `<label class="cms-ed-label">Tipografía Global del Sitio</label>`;
      const fontSel = document.createElement("select");
      fontSel.className = "cms-ed-select";
      FONT_OPTIONS.forEach((f) => {
        const opt = document.createElement("option");
        opt.value = f.value;
        opt.textContent = f.name;
        if ((cfg.theme.globalFont || "") === f.value) opt.selected = true;
        fontSel.appendChild(opt);
      });
      fontSel.addEventListener("change", (e) => updateTheme({ globalFont: e.target.value || undefined }));
      fontWrap.appendChild(fontSel);
      body.appendChild(fontWrap);

      body.appendChild(
        createColorWheelPicker({
          label: "Fondo del Sitio",
          value: cfg.theme.siteBgColor,
          onChange: (siteBgColor) => updateTheme({ siteBgColor: siteBgColor || undefined }),
        })
      );
      body.appendChild(
        createColorWheelPicker({
          label: "Fondo de Tarjetas / Papel",
          value: cfg.theme.paperBgColor,
          onChange: (paperBgColor) => updateTheme({ paperBgColor: paperBgColor || undefined }),
        })
      );
      body.appendChild(
        createColorWheelPicker({
          label: "Color de Texto Global",
          value: cfg.theme.textColor,
          onChange: (textColor) => updateTheme({ textColor: textColor || undefined }),
        })
      );
      body.appendChild(
        createColorWheelPicker({
          label: "Color de Acento / Detalles",
          value: cfg.theme.accentColor,
          onChange: (accentColor) => updateTheme({ accentColor: accentColor || undefined }),
        })
      );

      // Cuenta regresiva (Bodas)
      if (global.CMSRuntime.site === "bodas") {
        const cdCard = document.createElement("div");
        cdCard.className = "cms-ed-card";
        const curIso = (cfg.meta && cfg.meta.countdownIso) || "2027-04-17T17:30";
        const localVal = curIso.slice(0, 16);
        cdCard.innerHTML = `
          <label class="cms-ed-label">Fecha de Cuenta Regresiva</label>
          <input class="cms-ed-input" type="datetime-local" value="${localVal}">
        `;
        cdCard.querySelector("input").addEventListener("change", (e) => {
          if (!e.target.value) return;
          commitChange((c) => {
            c.meta = { ...(c.meta || {}), countdownIso: `${e.target.value}:00-06:00` };
          });
        });
        body.appendChild(cdCard);
      }

      // Gestor de fotos de la Galería 3D (con cuantización automática)
      const galCard = document.createElement("div");
      galCard.className = "cms-ed-card";
      const galleryItems =
        Array.isArray(cfg.gallery) && cfg.gallery.length > 0
          ? cfg.gallery
          : global.CMSRuntime.getDefaultGallery();

      galCard.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span class="cms-ed-label" style="margin:0;">Galería 3D (${galleryItems.length} fotos)</span>
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="add-gal" style="padding:4px 8px;font-size:10px;">+ Foto</button>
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
            const baseList =
              Array.isArray(c.gallery) && c.gallery.length > 0
                ? [...c.gallery]
                : cloneConfig(global.CMSRuntime.getDefaultGallery());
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
            ${
              item.src
                ? `<img src="${item.src}" alt="" style="width:32px;height:38px;object-fit:cover;border-radius:6px;flex-shrink:0;">`
                : `<span style="width:32px;height:38px;border-radius:6px;background:rgba(255,255,255,.08);display:grid;place-items:center;font-size:10px;color:#71717a;flex-shrink:0;">—</span>`
            }
            <input class="cms-ed-input" type="text" value="${(item.caption || "").replace(/"/g, "&quot;")}" placeholder="Pie de foto ${idx + 1}" style="padding:4px 7px;font-size:11px;">
          </div>
          <div style="display:flex;gap:3px;flex-shrink:0;">
            <button type="button" class="cms-ed-iconbtn" data-role="rep" title="Subir / reemplazar con cuantización">⬆</button>
            <button type="button" class="cms-ed-iconbtn" data-role="del" title="Quitar foto" style="color:#f87171;">✕</button>
            <input type="file" accept="image/*" style="display:none;" data-role="rep-file">
          </div>
        `;
        row.querySelector('input[type="text"]').addEventListener("change", (e) => {
          commitChange((c) => {
            const list =
              Array.isArray(c.gallery) && c.gallery.length > 0
                ? [...c.gallery]
                : cloneConfig(global.CMSRuntime.getDefaultGallery());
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
              const list =
                Array.isArray(c.gallery) && c.gallery.length > 0
                  ? [...c.gallery]
                  : cloneConfig(global.CMSRuntime.getDefaultGallery());
              list[idx] = { ...(list[idx] || {}), src: res.url, empty: false };
              c.gallery = list;
            });
          });
        });
        row.querySelector('[data-role="del"]').addEventListener("click", () => {
          if (galleryItems.length <= 1) {
            showToast("Debe quedar al menos 1 espacio en la galería");
            return;
          }
          commitChange((c) => {
            const list =
              Array.isArray(c.gallery) && c.gallery.length > 0
                ? [...c.gallery]
                : cloneConfig(global.CMSRuntime.getDefaultGallery());
            list.splice(idx, 1);
            c.gallery = list;
          });
        });
        galList.appendChild(row);
      });
      body.appendChild(galCard);
    }

    // TAB 2: DYNAMIC SECTIONS
    if (activeTab === "sections") {
      const addWrap = document.createElement("div");
      addWrap.innerHTML = `<span class="cms-ed-label">Agregar Nueva Sección</span>`;
      const grid = document.createElement("div");
      grid.className = "cms-ed-row2";
      [
        { type: "text", label: "¶ Texto" },
        { type: "features", label: "⊞ Tarjetas" },
        { type: "banner", label: "⚑ Banner" },
        { type: "gallery", label: "🖼 Galería" },
        { type: "button", label: "◉ Botón CTA" },
        { type: "divider", label: "— Separador" },
      ].forEach((b) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "cms-ed-btn";
        btn.textContent = b.label;
        btn.addEventListener("click", () => addSection(b.type));
        grid.appendChild(btn);
      });
      addWrap.appendChild(grid);
      body.appendChild(addWrap);

      const listWrap = document.createElement("div");
      const sections = cfg.sections || [];
      listWrap.innerHTML = `<span class="cms-ed-label" style="margin-top:6px;">Secciones Activas (${sections.length})</span>`;
      if (sections.length === 0) {
        const p = document.createElement("p");
        p.style.cssText = "font-size:11px;color:#71717a;font-style:italic;margin:0;";
        p.textContent = "Aún no agregas secciones dinámicas. Usa los botones de arriba para insertar bloques editables.";
        listWrap.appendChild(p);
      } else {
        const stack = document.createElement("div");
        stack.style.cssText = "display:flex;flex-direction:column;gap:7px;";
        sections.forEach((sec, i) => {
          const item = document.createElement("div");
          item.className = "cms-ed-sec-item";
          item.innerHTML = `
            <div style="min-width:0;">
              <span class="cms-ed-pill">${sec.type}</span>
              <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${sec.title || sec.type}</div>
            </div>
            <div style="display:flex;gap:2px;flex-shrink:0;">
              <button type="button" class="cms-ed-iconbtn" data-act="up" ${i === 0 ? "disabled" : ""}>↑</button>
              <button type="button" class="cms-ed-iconbtn" data-act="down" ${i === sections.length - 1 ? "disabled" : ""}>↓</button>
              <button type="button" class="cms-ed-iconbtn" data-act="del" style="color:#f87171;">🗑</button>
            </div>
          `;
          item.querySelector('[data-act="up"]').addEventListener("click", () => moveSection(sec.id, "up"));
          item.querySelector('[data-act="down"]').addEventListener("click", () => moveSection(sec.id, "down"));
          item.querySelector('[data-act="del"]').addEventListener("click", () => removeSection(sec.id));
          stack.appendChild(item);
        });
        listWrap.appendChild(stack);
      }
      body.appendChild(listWrap);
    }

    // TAB 3: ELEMENT INSPECTOR
    if (activeTab === "inspector") {
      const el = getSelectedDomEl();
      if (!selectedId || !el) {
        body.innerHTML = `
          <div style="text-align:center;padding:32px 12px;color:#a1a1aa;">
            <div style="font-size:24px;color:#10b981;margin-bottom:8px;">↖</div>
            <p style="margin:0 0 6px;font-size:13px;font-weight:700;color:#fff;">Selecciona un elemento en la invitación</p>
            <p style="margin:0;font-size:11px;line-height:1.5;">Haz clic sobre cualquier título, fecha, dirección, botón o foto para editar fuente, color, enlace, tamaño y posición X/Y. Doble clic edita el texto directamente.</p>
          </div>
        `;
      } else {
        const data = (cfg.elements && cfg.elements[selectedId]) || {};
        const kind = el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text");
        const head = document.createElement("div");
        head.style.cssText = "display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid rgba(255,255,255,.1);";
        head.innerHTML = `
          <div>
            <span class="cms-ed-pill">Elemento Activo</span>
            <div style="font-size:12px;font-weight:700;color:#fff;">${el.dataset.cmsLabel || selectedId}</div>
          </div>
          <button type="button" class="cms-ed-btn cms-ed-btn-danger" style="padding:5px 8px;font-size:10px;">↺ Reset</button>
        `;
        head.querySelector("button").addEventListener("click", () => resetElement(selectedId));
        body.appendChild(head);

        if (kind === "text") {
          const txtWrap = document.createElement("div");
          txtWrap.innerHTML = `<label class="cms-ed-label">Contenido de Texto</label><textarea class="cms-ed-textarea" rows="3"></textarea>`;
          const ta = txtWrap.querySelector("textarea");
          ta.value = data.text ?? el.innerText;
          ta.addEventListener("change", (e) => updateElement(selectedId, { text: e.target.value }));
          body.appendChild(txtWrap);

          if (el.tagName === "A") {
            const hrefWrap = document.createElement("div");
            hrefWrap.innerHTML = `<label class="cms-ed-label">Enlace / Google Maps</label><input class="cms-ed-input" type="url" value="${(data.href || el.getAttribute("href") || "").replace(/"/g, "&quot;")}">`;
            hrefWrap.querySelector("input").addEventListener("change", (e) => updateElement(selectedId, { href: e.target.value.trim() || undefined }));
            body.appendChild(hrefWrap);
          }

          const fWrap = document.createElement("div");
          fWrap.innerHTML = `<label class="cms-ed-label">Tipografía</label>`;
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
          fWrap.appendChild(fSel);
          body.appendChild(fWrap);

          const sizeRow = document.createElement("div");
          sizeRow.className = "cms-ed-row2";
          sizeRow.innerHTML = `
            <div>
              <label class="cms-ed-label">Tamaño (px)</label>
              <input class="cms-ed-input" data-f="size" type="number" min="10" max="140" placeholder="Auto" value="${data.fontSize || ""}">
            </div>
            <div>
              <label class="cms-ed-label">Tracking (px)</label>
              <input class="cms-ed-input" data-f="track" type="number" min="-4" max="20" step="0.5" placeholder="0" value="${data.letterSpacing ?? ""}">
            </div>
          `;
          sizeRow.querySelector('[data-f="size"]').addEventListener("change", (e) =>
            updateElement(selectedId, { fontSize: e.target.value ? Number(e.target.value) : undefined })
          );
          sizeRow.querySelector('[data-f="track"]').addEventListener("change", (e) =>
            updateElement(selectedId, { letterSpacing: e.target.value !== "" ? Number(e.target.value) : undefined })
          );
          body.appendChild(sizeRow);
        } else {
          const imgBox = document.createElement("div");
          imgBox.className = "cms-ed-card";
          const isHero = selectedId.includes("hero") || selectedId.includes("portada");
          imgBox.innerHTML = `
            <label class="cms-ed-label">Reemplazar con Cuantización</label>
            <select class="cms-ed-select" data-role="preset" style="margin-bottom:8px;">
              <option value="perceptual"${selectedQuantPreset === "perceptual" ? " selected" : ""}>Perceptual YCbCr (Equilibrado)</option>
              <option value="ultra"${selectedQuantPreset === "ultra" ? " selected" : ""}>Ultra-Ligero 4:2:0 (~18-24 KB)</option>
              <option value="palette256"${selectedQuantPreset === "palette256" ? " selected" : ""}>Paleta 256 Median-Cut + Dither</option>
            </select>
            <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="up" style="width:100%;">⬆ Subir Imagen Cuantizada</button>
            <input type="file" accept="image/*" style="display:none;" data-role="file">
          `;
          imgBox.querySelector('[data-role="preset"]').addEventListener("change", (e) => (selectedQuantPreset = e.target.value));
          const fInp = imgBox.querySelector('[data-role="file"]');
          imgBox.querySelector('[data-role="up"]').addEventListener("click", () => fInp.click());
          fInp.addEventListener("change", (e) => {
            const f = e.target.files && e.target.files[0];
            if (!f) return;
            handleQuantizedImageFile(f, isHero, (res) => updateElement(selectedId, { imageUrl: res.url }));
          });
          body.appendChild(imgBox);
        }

        const posRow = document.createElement("div");
        posRow.className = "cms-ed-row2";
        posRow.innerHTML = `
          <div>
            <label class="cms-ed-label">Posición X (px)</label>
            <input class="cms-ed-input" data-f="x" type="number" value="${data.offsetX || 0}">
          </div>
          <div>
            <label class="cms-ed-label">Posición Y (px)</label>
            <input class="cms-ed-input" data-f="y" type="number" value="${data.offsetY || 0}">
          </div>
        `;
        posRow.querySelector('[data-f="x"]').addEventListener("change", (e) => updateElement(selectedId, { offsetX: Number(e.target.value) || 0 }));
        posRow.querySelector('[data-f="y"]').addEventListener("change", (e) => updateElement(selectedId, { offsetY: Number(e.target.value) || 0 }));
        body.appendChild(posRow);

        if (kind === "text") {
          body.appendChild(
            createColorWheelPicker({
              label: "Color del Texto",
              value: data.color,
              onChange: (color) => updateElement(selectedId, { color: color || undefined }),
            })
          );
          body.appendChild(
            createColorWheelPicker({
              label: "Fondo del Bloque",
              value: data.bgColor,
              allowTransparent: true,
              onChange: (bgColor) => updateElement(selectedId, { bgColor: bgColor || undefined }),
            })
          );
        }
      }
    }

    // TAB 4: MULTI-INVITATION CLIENTS (?id=slug)
    if (activeTab === "clients") {
      const createCard = document.createElement("div");
      createCard.className = "cms-ed-card";
      createCard.innerHTML = `
        <span class="cms-ed-label">Crear Invitación Independiente</span>
        <p style="margin:0 0 8px;font-size:11px;color:#a1a1aa;line-height:1.4;">Crea miles de invitaciones únicas usando esta misma URL de GitHub Pages con <code>?id=nombre</code>.</p>
        <div style="display:flex;gap:6px;">
          <input class="cms-ed-input" type="text" placeholder="ej. sofia-xv o ana-y-luis" data-role="new-slug">
          <button type="button" class="cms-ed-btn cms-ed-btn-primary" data-role="go">Abrir</button>
        </div>
      `;
      const slugInput = createCard.querySelector('[data-role="new-slug"]');
      createCard.querySelector('[data-role="go"]').addEventListener("click", () => {
        const clean = slugInput.value
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "-")
          .replace(/-+/g, "-")
          .replace(/^-|-$/g, "");
        if (!clean) {
          showToast("Escribe un identificador válido (ej. sofia-2026)");
          return;
        }
        const u = new URL(window.location.href);
        u.searchParams.set("id", clean);
        u.searchParams.set("editor", "1");
        window.location.href = u.toString();
      });
      body.appendChild(createCard);

      const shareCard = document.createElement("div");
      shareCard.className = "cms-ed-card";
      const publicUrl = (() => {
        const u = new URL(window.location.href);
        u.searchParams.delete("editor");
        if (global.CMSRuntime.slug === "default") u.searchParams.delete("id");
        else u.searchParams.set("id", global.CMSRuntime.slug);
        return u.toString();
      })();
      shareCard.innerHTML = `
        <span class="cms-ed-label">Enlace Público Actual</span>
        <div style="font-size:11px;color:#34d399;word-break:break-all;margin-bottom:8px;">${publicUrl}</div>
        <button type="button" class="cms-ed-btn" style="width:100%;">📋 Copiar enlace para invitados</button>
      `;
      shareCard.querySelector("button").addEventListener("click", () => {
        navigator.clipboard.writeText(publicUrl).then(() => showToast("Enlace público copiado"));
      });
      body.appendChild(shareCard);

      const listTitle = document.createElement("span");
      listTitle.className = "cms-ed-label";
      listTitle.textContent = `Invitaciones en Cloudflare (${remoteInvitations.length})`;
      body.appendChild(listTitle);

      if (remoteInvitations.length === 0) {
        const p = document.createElement("p");
        p.style.cssText = "font-size:11px;color:#71717a;margin:0;";
        p.textContent = "Aún no hay invitaciones publicadas en esta plantilla. Presiona «Publicar en Tiempo Real» para guardar la actual.";
        body.appendChild(p);
      } else {
        remoteInvitations.forEach((inv) => {
          const row = document.createElement("div");
          row.className = "cms-ed-sec-item";
          row.innerHTML = `
            <div style="min-width:0;">
              <div style="font-size:12px;font-weight:700;color:${inv.slug === global.CMSRuntime.slug ? "#34d399" : "#fff"};">${inv.slug}</div>
              <div style="font-size:10px;color:#a1a1aa;">v${inv.version} · ${global.CMSQuantizer.formatBytes(inv.byte_size)}</div>
            </div>
            <div style="display:flex;gap:4px;">
              <button type="button" class="cms-ed-btn" data-act="open" style="padding:4px 8px;font-size:10px;">Editar</button>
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
              if (!window.confirm(`¿Eliminar la invitación "${inv.slug}" de Cloudflare?`)) return;
              await fetch(`${global.CMSRuntime.API_BASE}/api/config/${global.CMSRuntime.site}/${inv.slug}`, {
                method: "DELETE",
                headers: { "X-Admin-Pin": adminPin },
              });
              loadCloudData();
              showToast(`Invitación "${inv.slug}" eliminada`);
            });
          }
          body.appendChild(row);
        });
      }
    }

    // TAB 5: CLOUDFLARE TELEMETRY, RSVP & PIN SECURITY
    if (activeTab === "cloud") {
      // Storage Telemetry
      const stCard = document.createElement("div");
      stCard.className = "cms-ed-card";
      if (!remoteStats) {
        stCard.innerHTML = `<span class="cms-ed-label">Cloudflare D1 (Plan \$0)</span><p style="font-size:11px;color:#a1a1aa;margin:0;">Cargando estadísticas...</p>`;
      } else {
        const pct = Math.min(100, Math.max(0.4, remoteStats.usedPct || 0));
        stCard.innerHTML = `
          <span class="cms-ed-label">Almacenamiento Cloudflare D1 (5 GB Gratis)</span>
          <div style="display:flex;justify-content:space-between;font-size:11px;">
            <span>Usado: <strong>${global.CMSQuantizer.formatBytes(remoteStats.totalUsedBytes)}</strong></span>
            <span style="color:#34d399;">Ahorro: ${global.CMSQuantizer.formatBytes(remoteStats.savedBytes)}</span>
          </div>
          <div class="cms-bar-track"><div class="cms-bar-fill" style="width:${pct}%"></div></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px;font-size:10px;color:#a1a1aa;">
            <div>Invitaciones: <strong style="color:#fff;">${remoteStats.invitationsCount}</strong></div>
            <div>Imágenes únicas: <strong style="color:#fff;">${remoteStats.assetsCount}</strong></div>
            <div>RSVPs totales: <strong style="color:#fff;">${remoteStats.rsvpsCount}</strong></div>
            <div>Capacidad est.: <strong style="color:#34d399;">~${remoteStats.estimatedMaxInvitations.toLocaleString("es-MX")}</strong></div>
          </div>
          <button type="button" class="cms-ed-btn" data-role="gc" style="width:100%;margin-top:9px;">🧹 Limpiar imágenes sin uso (GC)</button>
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

      // RSVPs for current invitation
      const rsvpCard = document.createElement("div");
      rsvpCard.className = "cms-ed-card";
      const list = (remoteRsvps && remoteRsvps.rsvps) || [];
      rsvpCard.innerHTML = `
        <span class="cms-ed-label">Confirmaciones RSVP (${global.CMSRuntime.slug})</span>
        <div style="display:flex;gap:12px;font-size:11px;margin-bottom:8px;">
          <span style="color:#34d399;">✓ Asisten: <strong>${remoteRsvps.confirmedGuests || 0}</strong></span>
          <span style="color:#fca5a5;">✕ No asisten: <strong>${remoteRsvps.declinedCount || 0}</strong></span>
        </div>
        <div data-role="rsvp-list" style="display:flex;flex-direction:column;gap:5px;max-height:170px;overflow-y:auto;"></div>
      `;
      const rsvpListEl = rsvpCard.querySelector('[data-role="rsvp-list"]');
      if (list.length === 0) {
        rsvpListEl.innerHTML = `<p style="font-size:11px;color:#71717a;margin:0;">Sin respuestas registradas aún.</p>`;
      } else {
        list.forEach((item) => {
          const r = document.createElement("div");
          r.className = "cms-ed-sec-item";
          r.innerHTML = `
            <div style="font-size:11px;min-width:0;">
              <strong style="color:#fff;">${item.guest_name}</strong>
              <span style="color:${item.attendance === "yes" ? "#34d399" : "#fca5a5"};margin-left:5px;">
                ${item.attendance === "yes" ? `Sí (${item.guests})` : "No asiste"}
              </span>
            </div>
            <button type="button" class="cms-ed-iconbtn" style="color:#f87171;">✕</button>
          `;
          r.querySelector("button").addEventListener("click", async () => {
            await fetch(
              `${global.CMSRuntime.API_BASE}/api/rsvp/${global.CMSRuntime.site}/${global.CMSRuntime.slug}?id=${item.id}`,
              { method: "DELETE", headers: { "X-Admin-Pin": adminPin } }
            );
            loadCloudData();
          });
          rsvpListEl.appendChild(r);
        });
      }
      body.appendChild(rsvpCard);

      // Change Admin PIN
      const pinCard = document.createElement("div");
      pinCard.className = "cms-ed-card";
      pinCard.innerHTML = `
        <span class="cms-ed-label">Cambiar PIN de Administrador</span>
        <div style="display:flex;gap:6px;">
          <input class="cms-ed-input" type="password" placeholder="Nuevo PIN (4+ chars)" data-role="npin">
          <button type="button" class="cms-ed-btn" data-role="save-pin">Guardar</button>
        </div>
      `;
      pinCard.querySelector('[data-role="save-pin"]').addEventListener("click", async () => {
        const np = pinCard.querySelector('[data-role="npin"]').value.trim();
        if (np.length < 4) {
          showToast("El PIN debe tener al menos 4 caracteres");
          return;
        }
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
        ${isSaving ? "Publicando en Cloudflare..." : "☁ Publicar en Tiempo Real"}
      </button>
      <div class="cms-ed-footer-row">
        <button type="button" class="cms-ed-btn" data-act="export">↓ JSON</button>
        <button type="button" class="cms-ed-btn" data-act="import">↑ Importar</button>
        <button type="button" class="cms-ed-btn cms-ed-btn-danger" data-act="reset">↺ Reset</button>
        <input type="file" accept="application/json" style="display:none;" data-act="import-file">
      </div>
    `;

    footer.querySelector('[data-act="publish"]').addEventListener("click", publishToCloudflare);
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
      });
      global.CMSRuntime.clearLocalCache();
      selectElement(null);
      showToast("Plantilla restablecida. Presiona Publicar para aplicar en la nube.");
    });

    sidebarEl.appendChild(footer);
    document.body.appendChild(sidebarEl);
  }

  // ---- Edit Mode Lifecycle & Global Page Listeners ----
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
        <h3>✦ Modo Editor en Tiempo Real</h3>
        <p>Ingresa tu PIN de administrador para desbloquear la edición global conectada a Cloudflare.</p>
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
          showToast("Modo Editor activado · Haz clic en cualquier elemento");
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
      // Verificar rápidamente que el PIN en sesión siga vigente
      try {
        const r = await fetch(`${global.CMSRuntime.API_BASE}/api/auth/verify`, {
          method: "POST",
          headers: { "X-Admin-Pin": adminPin },
        });
        if (r.ok) {
          isSidebarOpen = true;
          setEditMode(true);
          showToast("Modo Editor activado");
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
