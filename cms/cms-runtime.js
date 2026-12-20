// ============================================================================
// CMS-RUNTIME.JS v2 — RUNTIME GLOBAL EN TIEMPO REAL DESDE CLOUDFLARE
// - Control total de secciones nativas + 10 tipos de secciones especializadas
//   (activar/desactivar y reordenar libremente en toda la invitación).
// - Límites reales de invitados (por confirmación, por enlace VIP ?pases=N
//   y cupo global validado en Cloudflare D1) + confirmación opcional WhatsApp.
// - Trigger oculto: 5 toques en el nombre superior (.brand) abre el Editor.
// ============================================================================

(function (global) {
  "use strict";

  const API_BASE = "https://invitaciones-cms.invitaciones-cms-uriel.workers.dev";
  const GOOGLE_FONTS_LINK =
    "https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Cinzel:wght@600;800&family=Cormorant+Garamond:ital,wght@0,600;1,400&family=DM+Sans:wght@400;700&family=Dancing+Script:wght@700&family=Exo+2:wght@500;800&family=Inter:wght@400;600;800&family=Lobster&family=Montserrat:wght@400;700;900&family=Nunito:wght@400;700&family=Oswald:wght@500;700&family=Outfit:wght@400;700;900&family=Pacifico&family=Playfair+Display:ital,wght@0,600;1,600&family=Poppins:wght@400;600;800&family=Raleway:wght@400;700&family=Righteous&family=Roboto:wght@400;700&family=Space+Grotesk:wght@500;700&family=Syne:wght@700;800&display=swap";

  const params = new URLSearchParams(window.location.search);
  const site = (document.body.dataset.cmsSite || "xv").toLowerCase();
  const rawSlug = params.get("id") || params.get("slug") || "default";
  const slug =
    rawSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 64) || "default";

  // Parámetros personalizados por invitado (ej. ?invitado=Familia+Lopez&pases=4)
  const invitedGuestName = (params.get("invitado") || params.get("guest") || "").trim().slice(0, 100);
  const invitedPassLimit = (() => {
    const raw = parseInt(params.get("pases") || params.get("passes") || "0", 10);
    return Number.isFinite(raw) && raw > 0 ? Math.min(25, raw) : 0;
  })();

  const BUILTIN_SECTIONS_DEF = {
    xv: [
      { id: "hero", label: "Portada Principal", selector: "main > section.hero", locked: true },
      { id: "intro", label: "Mensaje de Bienvenida", selector: "#celebracion" },
      { id: "programa", label: "Programa y Lugares", selector: "#programa" },
      { id: "familia", label: "Mi Familia y Padrinos", selector: "#familia" },
      { id: "fotos", label: "Galería de Fotos 3D", selector: "#fotos" },
      { id: "rsvp", label: "Confirmación RSVP", selector: "#rsvp" },
    ],
    bodas: [
      { id: "hero", label: "Portada Principal", selector: "main > section.hero", locked: true },
      { id: "intro", label: "Mensaje de Bienvenida", selector: "#detalles" },
      { id: "lugares", label: "Programa y Lugares", selector: "#lugares" },
      { id: "galeria", label: "Galería / Sesión 3D", selector: "#galeria" },
      { id: "familias", label: "Nuestras Familias", selector: "main > section.people" },
      { id: "confirmacion", label: "Confirmación RSVP", selector: "#confirmacion" },
    ],
  };

  const cacheStorageKey = `inv_cms_cache_v2:${site}:${slug}`;
  const defaultsMap = new Map();
  let currentConfig = {
    theme: {},
    elements: {},
    sections: [],
    gallery: null,
    meta: {},
    rsvp: {},
    layout: {},
  };
  let currentVersion = 0;
  let editorAssetsLoaded = false;
  let editorLoadingPromise = null;
  let isEditModeActive = false;
  let liveRsvpStatus = null;
  let rsvpCountState = 1;
  let dynamicCountdownTimer = 0;

  function ensureGoogleFontsLoaded() {
    const linkId = "visual-editor-google-fonts";
    if (document.getElementById(linkId)) return;
    const link = document.createElement("link");
    link.id = linkId;
    link.rel = "stylesheet";
    link.href = GOOGLE_FONTS_LINK;
    document.head.appendChild(link);
  }

  function needsGoogleFonts(cfg) {
    const fontValues = [];
    if (cfg.theme && cfg.theme.globalFont) fontValues.push(cfg.theme.globalFont);
    if (cfg.elements) {
      for (const el of Object.values(cfg.elements)) {
        if (el && el.font) fontValues.push(el.font);
      }
    }
    return fontValues.some(
      (f) => f && !f.includes("ui-sans-serif") && !f.includes("Georgia") && !f.includes("Courier New")
    );
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function captureDefaults() {
    document.querySelectorAll("[data-cms-id]").forEach((el) => {
      const id = el.dataset.cmsId;
      if (defaultsMap.has(id)) return;
      const kind = el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text");
      defaultsMap.set(id, {
        kind,
        html: kind === "image" ? null : el.innerHTML,
        text: kind === "image" ? null : el.innerText,
        src: kind === "image" ? el.getAttribute("src") : null,
        alt: kind === "image" ? el.getAttribute("alt") || "" : null,
        href: el.tagName === "A" ? el.getAttribute("href") : null,
        inlineStyle: el.getAttribute("style") || "",
      });
    });

    if (!defaultsMap.has("__gallery__")) {
      const slides = [];
      document.querySelectorAll("#carousel-stage [data-gallery-slide]").forEach((btn, idx) => {
        const img = btn.querySelector("img");
        const cap = btn.querySelector(".carousel-caption");
        slides.push({
          id: `slide_${idx}`,
          src: img ? img.getAttribute("src") : "",
          alt: img ? img.getAttribute("alt") || "" : "",
          caption: cap ? cap.textContent.trim() : "",
          empty: !img,
        });
      });
      defaultsMap.set("__gallery__", slides);
    }

    // Marcar secciones nativas con data-cms-builtin
    const defs = BUILTIN_SECTIONS_DEF[site] || [];
    defs.forEach((d) => {
      const el = document.querySelector(d.selector);
      if (el) el.dataset.cmsBuiltin = d.id;
    });
  }

  function setMultilineText(el, text) {
    const raw = String(text);
    if (el.tagName === "H1" && el.dataset.cmsStacked === "true") {
      const lines = raw.split(/\r?\n/);
      el.innerHTML = lines.map((line) => `<span>${escapeHtml(line)}</span>`).join("");
      return;
    }
    if (raw.includes("\n")) {
      el.innerHTML = raw.split(/\r?\n/).map(escapeHtml).join("<br>");
    } else {
      el.textContent = raw;
    }
  }

  function applyTheme(theme) {
    const t = theme || {};
    const root = document.documentElement;
    const isBodas = site === "bodas";

    if (t.siteBgColor) {
      root.style.setProperty(isBodas ? "--cream" : "--ivory", t.siteBgColor);
      document.body.style.backgroundColor = t.siteBgColor;
    } else {
      root.style.removeProperty(isBodas ? "--cream" : "--ivory");
      document.body.style.backgroundColor = "";
    }

    if (t.paperBgColor) root.style.setProperty("--paper", t.paperBgColor);
    else root.style.removeProperty("--paper");

    if (t.textColor) {
      root.style.setProperty("--ink", t.textColor);
      document.body.style.color = t.textColor;
    } else {
      root.style.removeProperty("--ink");
      document.body.style.color = "";
    }

    if (t.accentColor) {
      root.style.setProperty("--bronze", t.accentColor);
      root.style.setProperty("--cms-accent", t.accentColor);
    } else {
      root.style.removeProperty("--bronze");
      root.style.removeProperty("--cms-accent");
    }

    if (t.globalFont) {
      root.style.setProperty("--sans", t.globalFont);
      root.style.setProperty("--serif", t.globalFont);
      document.body.style.fontFamily = t.globalFont;
    } else {
      root.style.removeProperty("--sans");
      root.style.removeProperty("--serif");
      document.body.style.fontFamily = "";
    }
  }

  function applyElementOverride(el, data, def) {
    const st = data || {};
    const kind = el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text");

    if (kind === "image") {
      const nextSrc = st.imageUrl || (def && def.src) || "";
      if (nextSrc && el.getAttribute("src") !== nextSrc) {
        el.setAttribute("src", nextSrc);
      }
      const syncKey = el.dataset.cmsId;
      if (syncKey) {
        document.querySelectorAll(`[data-cms-sync="${syncKey}"]`).forEach((mirror) => {
          if (mirror.tagName === "IMG" && nextSrc && mirror.getAttribute("src") !== nextSrc) {
            mirror.setAttribute("src", nextSrc);
          }
        });
      }
    } else if (st.text !== undefined && st.text !== null) {
      setMultilineText(el, st.text);
    } else if (def && def.html !== null) {
      el.innerHTML = def.html;
    }

    if (el.tagName === "A") {
      if (st.href) el.setAttribute("href", st.href);
      else if (def && def.href !== null) el.setAttribute("href", def.href);
    }

    el.setAttribute("style", (def && def.inlineStyle) || "");
    if (st.font) el.style.fontFamily = st.font;
    if (st.color) el.style.color = st.color;
    if (st.bgColor && st.bgColor !== "transparent") el.style.backgroundColor = st.bgColor;
    if (st.fontSize) el.style.fontSize = `${st.fontSize}px`;
    if (st.bold) el.style.fontWeight = "800";
    if (st.italic) el.style.fontStyle = "italic";
    if (st.align) el.style.textAlign = st.align;
    if (typeof st.letterSpacing === "number") el.style.letterSpacing = `${st.letterSpacing}px`;
    if (st.offsetX || st.offsetY) {
      el.style.transform = `translate3d(${st.offsetX || 0}px, ${st.offsetY || 0}px, 0)`;
    }

    if (st.hidden) {
      el.dataset.cmsHidden = "true";
      if (!isEditModeActive) el.style.display = "none";
      else el.style.opacity = "0.35";
    } else {
      delete el.dataset.cmsHidden;
    }
  }

  function applyGalleryOverrides(galleryList) {
    if (!Array.isArray(galleryList) || galleryList.length === 0) return;
    const stage = document.getElementById("carousel-stage");
    if (!stage) return;

    const isBodas = site === "bodas";
    stage.innerHTML = "";
    galleryList.forEach((item, idx) => {
      const btn = document.createElement("button");
      btn.className = "carousel-slide" + (!item.src ? " text-only-slide" : "");
      btn.type = "button";
      btn.setAttribute("data-gallery-slide", String(idx));
      btn.setAttribute("aria-roledescription", "diapositiva");
      btn.setAttribute("aria-label", item.caption || `Foto ${idx + 1} de ${galleryList.length}`);

      if (isBodas) {
        if (item.src) {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = item.caption || item.alt || `Foto ${idx + 1}`;
          img.decoding = "async";
          img.loading = idx === 0 ? "eager" : "lazy";
          btn.appendChild(img);
        }
      } else {
        const paper = document.createElement("span");
        paper.className = "carousel-paper";
        if (item.src) {
          const img = document.createElement("img");
          img.src = item.src;
          img.alt = item.caption || item.alt || `Fotografía ${idx + 1}`;
          img.decoding = "async";
          const cap = document.createElement("span");
          cap.className = "carousel-caption";
          cap.textContent = item.caption || "";
          paper.appendChild(img);
          paper.appendChild(cap);
        } else {
          const emptyImg = document.createElement("span");
          emptyImg.className = "carousel-empty-image";
          emptyImg.setAttribute("aria-hidden", "true");
          const emptyCap = document.createElement("span");
          emptyCap.className = "carousel-empty-caption";
          emptyCap.setAttribute("aria-hidden", "true");
          paper.appendChild(emptyImg);
          paper.appendChild(emptyCap);
        }
        btn.appendChild(paper);
      }
      stage.appendChild(btn);
    });

    if (typeof global.__cmsRefreshGallery === "function") {
      global.__cmsRefreshGallery();
    }
  }

  function buildDynamicSectionEl(sec, theme) {
    const accent = (theme && theme.accentColor) || "#a58a5d";
    const wrapper = document.createElement("section");
    wrapper.className = "cms-dyn-section";
    wrapper.dataset.cmsDynamicSection = sec.id;
    const id = escapeHtml(sec.id);

    if (sec.type === "divider") {
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-divider" style="background:linear-gradient(90deg,transparent,${escapeHtml(sec.accentColor || accent)},transparent)"></div>
        </div>`;
    } else if (sec.type === "dresscode") {
      const swatches = Array.isArray(sec.colors) ? sec.colors : ["#1c1a18", "#a58a5d", "#d9d2c7", "#5c6b5e"];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap cms-dyn-center">
          <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Vestimenta">${escapeHtml(sec.eyebrow || "Sugerencia de atuendo")}</div>
          <h2 data-cms-id="${id}_title" data-cms-label="Título Vestimenta">${escapeHtml(sec.title || "Código de vestimenta")}</h2>
          <div class="cms-dyn-badge" style="border-color:${escapeHtml(accent)};color:${escapeHtml(accent)}" data-cms-id="${id}_badge" data-cms-label="Etiqueta Dress Code">${escapeHtml(sec.badge || "Etiqueta Formal")}</div>
          <p class="cms-dyn-body" data-cms-id="${id}_content" data-cms-label="Nota Vestimenta">${escapeHtml(sec.content || "Te sugerimos colores elegantes y calzado cómodo para disfrutar la pista toda la noche.")}</p>
          <div class="cms-dyn-swatches" aria-label="Paleta sugerida">
            ${swatches.map((c) => `<span class="cms-dyn-dot" style="background:${escapeHtml(c)}"></span>`).join("")}
          </div>
          ${sec.note ? `<p class="cms-dyn-small" data-cms-id="${id}_note" data-cms-label="Nota Adicional">${escapeHtml(sec.note)}</p>` : ""}
        </div>`;
    } else if (sec.type === "gifts") {
      const items = Array.isArray(sec.items) ? sec.items : [];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-head">
            <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Regalos">${escapeHtml(sec.eyebrow || "Obsequios")}</div>
            <h2 data-cms-id="${id}_title" data-cms-label="Título Mesa de Regalos">${escapeHtml(sec.title || "Mesa de regalos")}</h2>
            ${sec.subtitle ? `<p data-cms-id="${id}_sub" data-cms-label="Subtítulo Regalos">${escapeHtml(sec.subtitle)}</p>` : ""}
          </div>
          <div class="cms-dyn-grid cms-dyn-grid-${Math.min(3, Math.max(1, items.length))}">
            ${items
              .map(
                (it, idx) => `
              <article class="cms-dyn-card">
                <div class="cms-dyn-card-kicker" data-cms-id="${id}_g_${idx}_k" data-cms-label="Opción ${idx + 1} · Tipo">${escapeHtml(it.kicker || "Opción")}</div>
                <h3 data-cms-id="${id}_g_${idx}_t" data-cms-label="Opción ${idx + 1} · Título">${escapeHtml(it.title)}</h3>
                <p data-cms-id="${id}_g_${idx}_d" data-cms-label="Opción ${idx + 1} · Detalle">${escapeHtml(it.description)}</p>
                ${it.linkText ? `<a class="cms-dyn-link" data-cms-id="${id}_g_${idx}_a" data-cms-label="Opción ${idx + 1} · Enlace" href="${escapeHtml(it.linkUrl || "#")}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.linkText)} ↗</a>` : ""}
              </article>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (sec.type === "countdown") {
      const targetIso = sec.targetIso || "2027-04-17T17:30:00-06:00";
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap cms-dyn-center">
          <div class="cms-dyn-countdown-box">
            <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Cuenta Regresiva">${escapeHtml(sec.eyebrow || "Cada vez falta menos")}</div>
            <h2 data-cms-id="${id}_title" data-cms-label="Título Cuenta Regresiva">${escapeHtml(sec.title || "Cuenta regresiva")}</h2>
            <div class="cms-dyn-cd-grid" data-cms-countdown="${escapeHtml(targetIso)}">
              <div class="cms-dyn-cd-unit"><strong data-cd="d">00</strong><span>Días</span></div>
              <div class="cms-dyn-cd-unit"><strong data-cd="h">00</strong><span>Horas</span></div>
              <div class="cms-dyn-cd-unit"><strong data-cd="m">00</strong><span>Min</span></div>
              <div class="cms-dyn-cd-unit"><strong data-cd="s">00</strong><span>Seg</span></div>
            </div>
          </div>
        </div>`;
    } else if (sec.type === "itinerary") {
      const items = Array.isArray(sec.items) ? sec.items : [];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-head">
            <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Itinerario">${escapeHtml(sec.eyebrow || "Momentos especiales")}</div>
            <h2 data-cms-id="${id}_title" data-cms-label="Título Itinerario">${escapeHtml(sec.title || "Itinerario")}</h2>
          </div>
          <div class="cms-dyn-itin">
            ${items
              .map(
                (it, idx) => `
              <div class="cms-dyn-itin-row">
                <div class="cms-dyn-itin-time" style="color:${escapeHtml(accent)}" data-cms-id="${id}_it_${idx}_time" data-cms-label="Itinerario ${idx + 1} · Hora">${escapeHtml(it.time || "7:00 p. m.")}</div>
                <div class="cms-dyn-itin-body">
                  <h3 data-cms-id="${id}_it_${idx}_t" data-cms-label="Itinerario ${idx + 1} · Título">${escapeHtml(it.title)}</h3>
                  <p data-cms-id="${id}_it_${idx}_d" data-cms-label="Itinerario ${idx + 1} · Detalle">${escapeHtml(it.description)}</p>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (sec.type === "music") {
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap cms-dyn-center">
          <div class="cms-dyn-music">
            <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Música">${escapeHtml(sec.eyebrow || "Nuestra música")}</div>
            <h2 data-cms-id="${id}_title" data-cms-label="Título Playlist">${escapeHtml(sec.title || "Playlist de la celebración")}</h2>
            <p class="cms-dyn-body" data-cms-id="${id}_content" data-cms-label="Descripción Música">${escapeHtml(sec.content || "Escucha las canciones elegidas para este gran día y sugiere tus favoritas.")}</p>
            <a class="cms-dyn-cta" style="background:${escapeHtml(sec.accentColor || accent)}" data-cms-id="${id}_btn" data-cms-label="Enlace Playlist" href="${escapeHtml(sec.buttonLink || "https://open.spotify.com")}" target="_blank" rel="noopener noreferrer">${escapeHtml(sec.buttonText || "Abrir playlist ♫")}</a>
          </div>
        </div>`;
    } else if (sec.type === "lodging") {
      const items = Array.isArray(sec.items) ? sec.items : [];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-head">
            <div class="cms-dyn-eyebrow" data-cms-id="${id}_eyebrow" data-cms-label="Etiqueta Hospedaje">${escapeHtml(sec.eyebrow || "Para invitados foráneos")}</div>
            <h2 data-cms-id="${id}_title" data-cms-label="Título Hospedaje">${escapeHtml(sec.title || "Hospedaje recomendado")}</h2>
          </div>
          <div class="cms-dyn-grid cms-dyn-grid-${Math.min(3, Math.max(1, items.length))}">
            ${items
              .map(
                (it, idx) => `
              <article class="cms-dyn-card">
                <div class="cms-dyn-card-kicker" data-cms-id="${id}_h_${idx}_k" data-cms-label="Hotel ${idx + 1} · Zona">${escapeHtml(it.kicker || "Hotel cercano")}</div>
                <h3 data-cms-id="${id}_h_${idx}_t" data-cms-label="Hotel ${idx + 1} · Nombre">${escapeHtml(it.title)}</h3>
                <p data-cms-id="${id}_h_${idx}_d" data-cms-label="Hotel ${idx + 1} · Dirección">${escapeHtml(it.description)}</p>
                <a class="cms-dyn-link" data-cms-id="${id}_h_${idx}_a" data-cms-label="Hotel ${idx + 1} · Mapa" href="${escapeHtml(it.linkUrl || "https://maps.google.com")}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.linkText || "Ver ubicación")} ↗</a>
              </article>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (sec.type === "banner") {
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-banner" style="background:${escapeHtml(sec.bgColor || "#1c1a18")};color:${escapeHtml(sec.textColor || "#fffefa")}">
            <h3 data-cms-id="${id}_title" data-cms-label="Título del Banner">${escapeHtml(sec.title || "Anuncio Especial")}</h3>
            ${sec.subtitle ? `<p data-cms-id="${id}_subtitle" data-cms-label="Subtítulo del Banner">${escapeHtml(sec.subtitle)}</p>` : ""}
            ${sec.buttonText ? `<a class="cms-dyn-btn" data-cms-id="${id}_btn" data-cms-label="Botón del Banner" href="${escapeHtml(sec.buttonLink || "#")}">${escapeHtml(sec.buttonText)}</a>` : ""}
          </div>
        </div>`;
    } else if (sec.type === "features") {
      const items = Array.isArray(sec.items) ? sec.items : [];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-head">
            <h2 data-cms-id="${id}_title" data-cms-label="Título de Tarjetas">${escapeHtml(sec.title || "Detalles Especiales")}</h2>
            ${sec.subtitle ? `<p data-cms-id="${id}_sub" data-cms-label="Subtítulo">${escapeHtml(sec.subtitle)}</p>` : ""}
          </div>
          <div class="cms-dyn-grid">
            ${items
              .map(
                (it, idx) => `
              <article class="cms-dyn-card">
                <h3 data-cms-id="${id}_item_${idx}_t" data-cms-label="Tarjeta ${idx + 1} · Título">${escapeHtml(it.title)}</h3>
                <p data-cms-id="${id}_item_${idx}_d" data-cms-label="Tarjeta ${idx + 1} · Descripción">${escapeHtml(it.description)}</p>
              </article>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (sec.type === "gallery") {
      const imgs = Array.isArray(sec.images) ? sec.images : [];
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap">
          <div class="cms-dyn-head">
            <h2 data-cms-id="${id}_title" data-cms-label="Título de Galería">${escapeHtml(sec.title || "Galería")}</h2>
          </div>
          <div class="cms-dyn-gallery">
            ${imgs
              .map(
                (imgUrl, idx) => `
              <figure class="cms-dyn-photo">
                <img data-cms-id="${id}_img_${idx}" data-cms-kind="image" data-cms-label="Imagen ${idx + 1}" src="${escapeHtml(imgUrl)}" alt="Imagen ${idx + 1}" loading="lazy" decoding="async">
              </figure>`
              )
              .join("")}
          </div>
        </div>`;
    } else if (sec.type === "button") {
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap cms-dyn-center">
          <h3 data-cms-id="${id}_title" data-cms-label="Texto CTA">${escapeHtml(sec.title || "¿Tienes dudas?")}</h3>
          <a class="cms-dyn-cta" style="background:${escapeHtml(sec.accentColor || accent)}" data-cms-id="${id}_cta" data-cms-label="Botón CTA" href="${escapeHtml(sec.buttonLink || "#")}">${escapeHtml(sec.buttonText || "Contactar ahora")}</a>
        </div>`;
    } else {
      wrapper.innerHTML = `
        <div class="cms-dyn-wrap cms-dyn-center">
          <h2 data-cms-id="${id}_title" data-cms-label="Título de Sección">${escapeHtml(sec.title || "Nueva Sección")}</h2>
          ${sec.content ? `<p class="cms-dyn-body" data-cms-id="${id}_content" data-cms-label="Párrafo">${escapeHtml(sec.content)}</p>` : ""}
        </div>`;
    }
    return wrapper;
  }

  function tickDynamicCountdowns() {
    document.querySelectorAll("[data-cms-countdown]").forEach((grid) => {
      const ts = new Date(grid.dataset.cmsCountdown).getTime();
      if (Number.isNaN(ts)) return;
      const rem = Math.max(0, ts - Date.now());
      const secs = Math.floor(rem / 1000);
      const d = grid.querySelector('[data-cd="d"]');
      const h = grid.querySelector('[data-cd="h"]');
      const m = grid.querySelector('[data-cd="m"]');
      const s = grid.querySelector('[data-cd="s"]');
      if (d) d.textContent = String(Math.floor(secs / 86400)).padStart(2, "0");
      if (h) h.textContent = String(Math.floor((secs % 86400) / 3600)).padStart(2, "0");
      if (m) m.textContent = String(Math.floor((secs % 3600) / 60)).padStart(2, "0");
      if (s) s.textContent = String(secs % 60).padStart(2, "0");
    });
  }

  function applyLayoutAndSections(cfg) {
    const main = document.querySelector("main");
    if (!main) return;
    main.style.display = "flex";
    main.style.flexDirection = "column";

    const layout = cfg.layout || {};
    const hiddenSet = new Set(Array.isArray(layout.hiddenSections) ? layout.hiddenSections : []);
    const customSections = Array.isArray(cfg.sections) ? cfg.sections : [];

    // 1. Limpiar secciones dinámicas anteriores directamente dentro de <main>
    main.querySelectorAll("[data-cms-dynamic-section]").forEach((el) => el.remove());
    const legacyContainer = document.getElementById("cms-dynamic-sections");
    if (legacyContainer) {
      legacyContainer.innerHTML = "";
      legacyContainer.style.display = "none";
    }

    // 2. Renderizar cada sección dinámica como hijo directo de <main> para reordenar junto con nativas
    const dynNodes = new Map();
    for (const sec of customSections) {
      const node = buildDynamicSectionEl(sec, cfg.theme);
      main.appendChild(node);
      dynNodes.set(sec.id, node);

      // Aplicar overrides a elementos dentro de la sección dinámica
      node.querySelectorAll("[data-cms-id]").forEach((el) => {
        const id = el.dataset.cmsId;
        const def = {
          kind: el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text"),
          html: el.tagName === "IMG" ? null : el.innerHTML,
          text: el.tagName === "IMG" ? null : el.innerText,
          src: el.tagName === "IMG" ? el.getAttribute("src") : null,
          href: el.tagName === "A" ? el.getAttribute("href") : null,
          inlineStyle: el.getAttribute("style") || "",
        };
        if (cfg.elements && cfg.elements[id]) {
          applyElementOverride(el, cfg.elements[id], def);
        }
      });
    }

    // 3. Construir orden unificado (nativas + dinámicas)
    const builtins = BUILTIN_SECTIONS_DEF[site] || [];
    const defaultOrder = [...builtins.map((b) => b.id), ...customSections.map((s) => s.id)];
    const savedOrder = Array.isArray(layout.sectionOrder) ? layout.sectionOrder : [];
    const unifiedOrder = [];
    savedOrder.forEach((id) => {
      if (defaultOrder.includes(id) && !unifiedOrder.includes(id)) unifiedOrder.push(id);
    });
    defaultOrder.forEach((id) => {
      if (!unifiedOrder.includes(id)) unifiedOrder.push(id);
    });

    // Asegurar que hero siempre esté primero (order: 0)
    const orderIdxMap = new Map();
    unifiedOrder.forEach((id, i) => orderIdxMap.set(id, id === "hero" ? 0 : i + 1));

    // 4. Aplicar visibilidad y orden a secciones nativas
    builtins.forEach((b) => {
      const el = document.querySelector(b.selector);
      if (!el) return;
      el.style.order = String(orderIdxMap.get(b.id) ?? 10);
      const isHidden = !b.locked && hiddenSet.has(b.id);
      el.style.display = isHidden ? "none" : "";
    });

    // 5. Aplicar orden y visibilidad a secciones dinámicas
    customSections.forEach((s) => {
      const node = dynNodes.get(s.id);
      if (!node) return;
      node.style.order = String(orderIdxMap.get(s.id) ?? 50);
      node.style.display = hiddenSet.has(s.id) ? "none" : "";
    });

    // 6. Sub-toggles de plantilla (nav, countdown, timeline, places, footer credits)
    const navEl = document.querySelector(".hero-nav");
    if (navEl) navEl.style.display = layout.hideNav ? "none" : "";

    const cdEl = document.getElementById("countdown");
    if (cdEl) cdEl.style.display = layout.hideCountdown ? "none" : "";

    const tlEl = document.querySelector(".timeline, .schedule");
    if (tlEl) tlEl.style.display = layout.hideTimeline ? "none" : "";

    const placesEl = document.querySelector(".places");
    const placesHead = document.querySelector(".places-heading");
    if (placesEl) placesEl.style.display = layout.hidePlaces ? "none" : "";
    if (placesHead) placesHead.style.display = layout.hidePlaces ? "none" : "";

    const creditsEl = document.querySelector(".footer-credits");
    if (creditsEl) creditsEl.style.display = layout.hideCredits ? "none" : "";

    // Iniciar ticker de cuentas regresivas dinámicas si hay alguna
    window.clearInterval(dynamicCountdownTimer);
    if (document.querySelector("[data-cms-countdown]")) {
      tickDynamicCountdowns();
      dynamicCountdownTimer = window.setInterval(tickDynamicCountdowns, 1000);
    }
  }

  // ---- RSVP EN TIEMPO REAL CON LÍMITES CONFIGURABLES ----
  function getEffectiveMaxGuests() {
    const rsvp = currentConfig.rsvp || {};
    const cfgMax = Math.min(50, Math.max(1, parseInt(rsvp.maxGuestsPerRsvp || 10, 10) || 10));
    let maxG = invitedPassLimit > 0 ? invitedPassLimit : cfgMax;
    if (liveRsvpStatus && liveRsvpStatus.spotsLeft !== null && liveRsvpStatus.spotsLeft > 0) {
      maxG = Math.min(maxG, liveRsvpStatus.spotsLeft);
    }
    return Math.max(1, maxG);
  }

  function applyRsvpSettingsToDom() {
    const rsvp = currentConfig.rsvp || {};
    const maxG = getEffectiveMaxGuests();
    const isBodas = site === "bodas";
    const formContainer = isBodas ? document.querySelector(".rsvp-form") : document.getElementById("rsvp-form");
    if (!formContainer) return;

    // 1. Banner personalizado por enlace VIP (?invitado=...&pases=N) o límite de cupo
    let badgeEl = document.getElementById("cms-rsvp-limit-banner");
    if (!badgeEl) {
      badgeEl = document.createElement("div");
      badgeEl.id = "cms-rsvp-limit-banner";
      badgeEl.className = "cms-rsvp-banner";
      formContainer.insertBefore(badgeEl, formContainer.firstChild);
    }

    const totalCap = Math.max(0, parseInt(rsvp.totalGuestCap || 0, 10) || 0);
    const isClosed = rsvp.enabled === false;
    const isFull =
      !isClosed && totalCap > 0 && liveRsvpStatus && liveRsvpStatus.spotsLeft !== null && liveRsvpStatus.spotsLeft <= 0;

    if (isClosed) {
      badgeEl.style.display = "block";
      badgeEl.textContent = rsvp.closedMessage || "Las confirmaciones de asistencia están cerradas.";
      badgeEl.dataset.state = "closed";
    } else if (isFull) {
      badgeEl.style.display = "block";
      badgeEl.textContent = rsvp.fullMessage || "El cupo total del evento ya está completo.";
      badgeEl.dataset.state = "closed";
    } else if (invitedGuestName || invitedPassLimit > 0) {
      badgeEl.style.display = "block";
      badgeEl.dataset.state = "vip";
      const who = invitedGuestName ? `Invitación para ${invitedGuestName}` : "Invitación personalizada";
      badgeEl.textContent =
        invitedPassLimit > 0
          ? `${who} · ${invitedPassLimit} ${invitedPassLimit === 1 ? "pase asignado" : "pases asignados"}`
          : who;
    } else if (rsvp.maxGuestsPerRsvp || totalCap > 0) {
      badgeEl.style.display = "block";
      badgeEl.dataset.state = "info";
      const parts = [`Cupo por confirmación: máx. ${maxG} ${maxG === 1 ? "persona" : "personas"}`];
      if (totalCap > 0 && liveRsvpStatus && liveRsvpStatus.spotsLeft !== null) {
        parts.push(`${liveRsvpStatus.spotsLeft} lugares disponibles`);
      }
      badgeEl.textContent = parts.join(" · ");
    } else {
      badgeEl.style.display = "none";
    }

    // 2. Campo de nota/mensaje opcional
    const noteWrap = document.getElementById("cms-rsvp-note-wrap");
    if (noteWrap) {
      const showNote = rsvp.showNote !== false;
      noteWrap.style.display = showNote ? "block" : "none";
      const noteInput = document.getElementById("cms-rsvp-note");
      if (noteInput && rsvp.notePlaceholder) {
        noteInput.placeholder = rsvp.notePlaceholder;
      }
    }

    // 3. Ajustar stepper al límite máximo configurado
    rsvpCountState = Math.min(maxG, Math.max(1, rsvpCountState));
    const countOut = document.getElementById(isBodas ? "rsvp-guest-count" : "guest-count");
    if (countOut) {
      countOut.value = String(rsvpCountState);
      countOut.textContent = String(rsvpCountState);
    }
    const unitOut = document.getElementById("rsvp-guest-unit");
    if (unitOut) unitOut.textContent = rsvpCountState === 1 ? "persona" : "personas";

    // Habilitar / deshabilitar controles si está cerrado o lleno
    const submitBtn = isBodas ? document.getElementById("rsvp-submit") : formContainer.querySelector(".rsvp-submit");
    if (submitBtn) {
      submitBtn.disabled = Boolean(isClosed || isFull);
      submitBtn.style.opacity = isClosed || isFull ? "0.45" : "";
    }

    if (typeof global.__cmsSyncRsvpStepper === "function") {
      global.__cmsSyncRsvpStepper();
    }
  }

  function wireLiveRsvp() {
    const isBodas = site === "bodas";
    const formEl = isBodas ? document.querySelector(".rsvp-form") : document.getElementById("rsvp-form");
    if (!formEl) return;

    const noteFieldHtml = `
      <div id="cms-rsvp-note-wrap" style="margin-top:16px;">
        <label for="cms-rsvp-note" style="display:block;margin-bottom:7px;color:rgba(255,255,255,.83);font-size:10px;letter-spacing:.12em;text-transform:uppercase;">Mensaje o nota (opcional)</label>
        <input id="cms-rsvp-note" type="text" maxlength="250" placeholder="Alergias, mensaje o canción favorita..." style="width:100%;min-height:42px;padding:8px 13px;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.06);color:#fffefa;font:13px/1.4 var(--sans);outline:none;">
      </div>
    `;

    const nameFieldHtml = `
      <div style="margin-bottom:16px;">
        <label for="cms-rsvp-name" style="display:block;margin-bottom:7px;color:rgba(255,255,255,.83);font-size:10px;letter-spacing:.12em;text-transform:uppercase;">Tu nombre o familia</label>
        <input id="cms-rsvp-name" type="text" maxlength="100" value="${escapeHtml(invitedGuestName)}" placeholder="Ej. Familia García" style="width:100%;min-height:42px;padding:8px 13px;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.06);color:#fffefa;font:13px/1.4 var(--sans);outline:none;">
      </div>
    `;

    if (!isBodas) {
      const noteP = formEl.querySelector(".rsvp-note");
      const submitBtn = formEl.querySelector(".rsvp-submit");
      if (noteP) noteP.textContent = "Tu confirmación se guarda en tiempo real.";
      if (submitBtn && submitBtn.textContent.toLowerCase().includes("muestra")) {
        submitBtn.textContent = "Confirmar asistencia";
      }

      if (!document.getElementById("cms-rsvp-name")) {
        formEl.insertAdjacentHTML("afterbegin", nameFieldHtml);
      }
      if (!document.getElementById("cms-rsvp-note-wrap") && submitBtn) {
        submitBtn.insertAdjacentHTML("beforebegin", noteFieldHtml);
      }

      const clone = formEl.cloneNode(true);
      formEl.parentNode.replaceChild(clone, formEl);

      const status = document.getElementById("rsvp-status");
      const countOut = document.getElementById("guest-count");
      const minus = document.getElementById("guest-minus");
      const plus = document.getElementById("guest-plus");
      const radios = Array.from(clone.querySelectorAll('input[name="attendance"]'));

      const syncStepper = () => {
        const maxG = getEffectiveMaxGuests();
        rsvpCountState = Math.min(maxG, Math.max(1, rsvpCountState));
        countOut.value = String(rsvpCountState);
        countOut.textContent = String(rsvpCountState);
        const declined = radios.some((r) => r.checked && r.value === "no");
        minus.disabled = declined || rsvpCountState <= 1;
        plus.disabled = declined || rsvpCountState >= maxG;
      };
      global.__cmsSyncRsvpStepper = syncStepper;

      radios.forEach((r) => r.addEventListener("change", syncStepper));
      minus.addEventListener("click", () => {
        rsvpCountState = Math.max(1, rsvpCountState - 1);
        syncStepper();
      });
      plus.addEventListener("click", () => {
        rsvpCountState = Math.min(getEffectiveMaxGuests(), rsvpCountState + 1);
        syncStepper();
      });
      syncStepper();

      clone.addEventListener("submit", async (e) => {
        e.preventDefault();
        const selected = clone.querySelector('input[name="attendance"]:checked');
        if (!selected) {
          status.textContent = "Selecciona si podrás asistir.";
          return;
        }
        const guestName = (document.getElementById("cms-rsvp-name")?.value || "").trim() || "Invitado";
        const note = (document.getElementById("cms-rsvp-note")?.value || "").trim();
        await submitRsvpPayload({ guestName, attendance: selected.value, guests: selected.value === "yes" ? rsvpCountState : 0, note, statusEl: status });
      });
    } else {
      const submitBtn = document.getElementById("rsvp-submit");
      const status = document.getElementById("rsvp-status");
      if (!submitBtn || !status) return;

      if (!document.getElementById("cms-rsvp-name")) {
        formEl.insertAdjacentHTML("afterbegin", nameFieldHtml);
      }
      if (!document.getElementById("cms-rsvp-note-wrap")) {
        const controls = formEl.querySelector(".rsvp-reply-controls");
        if (controls) controls.insertAdjacentHTML("beforebegin", noteFieldHtml);
      }

      // Clonar botones para tener control limpio del máximo de invitados
      const freshForm = formEl.cloneNode(true);
      formEl.parentNode.replaceChild(freshForm, formEl);

      const freshStatus = document.getElementById("rsvp-status");
      const freshBtn = document.getElementById("rsvp-submit");
      const countOut = document.getElementById("rsvp-guest-count");
      const unitOut = document.getElementById("rsvp-guest-unit");
      const radios = Array.from(freshForm.querySelectorAll('input[name="rsvp-attendance"]'));
      const minus = freshForm.querySelector('[data-rsvp-step="-1"]');
      const plus = freshForm.querySelector('[data-rsvp-step="1"]');

      const syncStepper = () => {
        const maxG = getEffectiveMaxGuests();
        rsvpCountState = Math.min(maxG, Math.max(1, rsvpCountState));
        countOut.textContent = String(rsvpCountState);
        if (unitOut) unitOut.textContent = rsvpCountState === 1 ? "persona" : "personas";
        const canAttend = radios.some((c) => c.checked && c.value === "yes");
        if (minus) minus.disabled = !canAttend || rsvpCountState <= 1;
        if (plus) plus.disabled = !canAttend || rsvpCountState >= maxG;
      };
      global.__cmsSyncRsvpStepper = syncStepper;

      radios.forEach((c) => c.addEventListener("change", syncStepper));
      if (minus) {
        minus.addEventListener("click", () => {
          rsvpCountState = Math.max(1, rsvpCountState - 1);
          syncStepper();
        });
      }
      if (plus) {
        plus.addEventListener("click", () => {
          rsvpCountState = Math.min(getEffectiveMaxGuests(), rsvpCountState + 1);
          syncStepper();
        });
      }
      syncStepper();

      freshBtn.addEventListener("click", async () => {
        const selected = radios.find((c) => c.checked);
        if (!selected) {
          freshStatus.textContent = "Selecciona una respuesta antes de confirmar.";
          return;
        }
        const guestName = (document.getElementById("cms-rsvp-name")?.value || "").trim() || "Invitado";
        const note = (document.getElementById("cms-rsvp-note")?.value || "").trim();
        await submitRsvpPayload({ guestName, attendance: selected.value, guests: selected.value === "yes" ? rsvpCountState : 0, note, statusEl: freshStatus });
      });
    }
  }

  async function submitRsvpPayload({ guestName, attendance, guests, note, statusEl }) {
    statusEl.textContent = "Guardando confirmación...";
    try {
      const r = await fetch(`${API_BASE}/api/rsvp/${site}/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName,
          attendance,
          guests,
          note,
          passLimit: invitedPassLimit || undefined,
        }),
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res.ok) {
        const msg =
          attendance === "yes"
            ? `¡Gracias, ${guestName}! Confirmamos ${res.guests} ${res.guests === 1 ? "lugar" : "lugares"}.`
            : `Gracias por avisarnos, ${guestName}. Te tendremos muy presente.`;
        statusEl.innerHTML = escapeHtml(msg);

        // Botón opcional de WhatsApp si el anfitrión configuró número
        const wa = ((currentConfig.rsvp && currentConfig.rsvp.whatsappNumber) || "").replace(/\D/g, "");
        if (wa.length >= 10) {
          const waTxt = encodeURIComponent(
            attendance === "yes"
              ? `¡Hola! Soy ${guestName} y confirmo mi asistencia (${res.guests} ${res.guests === 1 ? "persona" : "personas"}).${note ? ` Nota: ${note}` : ""}`
              : `Hola, soy ${guestName}. Lamentablemente no podré asistir, les deseo lo mejor.`
          );
          statusEl.innerHTML += ` <a href="https://wa.me/${wa}?text=${waTxt}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-left:8px;text-decoration:underline;color:#d0bea0;">Avisar por WhatsApp ↗</a>`;
        }
        fetchRsvpStatus();
      } else {
        statusEl.textContent = res.error || "No se pudo guardar en este momento. Intenta de nuevo.";
      }
    } catch (_) {
      statusEl.textContent = "Sin conexión. Intenta nuevamente.";
    }
  }

  async function fetchRsvpStatus() {
    try {
      const r = await fetch(`${API_BASE}/api/rsvp-status/${site}/${slug}`);
      if (!r.ok) return;
      const d = await r.json();
      if (d && d.ok) {
        liveRsvpStatus = d;
        applyRsvpSettingsToDom();
      }
    } catch (_) {}
  }

  function applyConfig(cfg) {
    currentConfig = {
      theme: (cfg && cfg.theme) || {},
      elements: (cfg && cfg.elements) || {},
      sections: Array.isArray(cfg && cfg.sections) ? cfg.sections : [],
      gallery: Array.isArray(cfg && cfg.gallery) ? cfg.gallery : null,
      meta: (cfg && cfg.meta) || {},
      rsvp: (cfg && cfg.rsvp) || {},
      layout: (cfg && cfg.layout) || {},
    };

    if (needsGoogleFonts(currentConfig)) {
      ensureGoogleFontsLoaded();
    }

    applyTheme(currentConfig.theme);
    applyLayoutAndSections(currentConfig);

    document.querySelectorAll("[data-cms-id]").forEach((el) => {
      const id = el.dataset.cmsId;
      const def = defaultsMap.get(id);
      if (def) {
        applyElementOverride(el, currentConfig.elements[id], def);
      }
    });

    if (currentConfig.gallery && currentConfig.gallery.length > 0) {
      applyGalleryOverrides(currentConfig.gallery);
    }

    if (currentConfig.meta && currentConfig.meta.countdownIso && typeof global.__cmsSetCountdown === "function") {
      global.__cmsSetCountdown(currentConfig.meta.countdownIso);
    }

    applyRsvpSettingsToDom();

    const heroTitle = currentConfig.elements["hero-title"];
    if (heroTitle && heroTitle.text) {
      const cleanTitle = String(heroTitle.text).replace(/\s+/g, " ").trim();
      if (cleanTitle) document.title = cleanTitle;
    }

    document.dispatchEvent(new CustomEvent("cms:config-applied", { detail: { config: currentConfig } }));
  }

  async function fetchRemoteConfig(fresh) {
    try {
      const qs = fresh ? `?fresh=${Date.now()}` : "";
      const resp = await fetch(`${API_BASE}/api/config/${site}/${slug}${qs}`, {
        cache: fresh ? "no-store" : "default",
      });
      if (!resp.ok) return null;
      const data = await resp.json();
      if (data && data.ok && data.exists && data.config) {
        currentVersion = Number(data.version || 0);
        try {
          localStorage.setItem(
            cacheStorageKey,
            JSON.stringify({ version: currentVersion, config: data.config, updatedAt: data.updatedAt })
          );
        } catch (_) {}
        applyConfig(data.config);
        return data;
      }
      return data;
    } catch (_) {
      return null;
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
      document.head.appendChild(s);
    });
  }

  function loadStylesheet(href) {
    return new Promise((resolve) => {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = href;
      l.onload = resolve;
      l.onerror = resolve;
      document.head.appendChild(l);
    });
  }

  async function openVisualEditor() {
    if (editorLoadingPromise) return editorLoadingPromise;
    if (!editorAssetsLoaded) {
      editorLoadingPromise = (async () => {
        ensureGoogleFontsLoaded();
        await Promise.all([
          loadStylesheet("cms/cms-editor.css?v=2"),
          loadScript("cms/cms-quantizer.js?v=2"),
        ]);
        await loadScript("cms/cms-editor.js?v=2");
        editorAssetsLoaded = true;
        editorLoadingPromise = null;
        if (global.CMSVisualEditor) global.CMSVisualEditor.launch();
      })();
      return editorLoadingPromise;
    }
    if (global.CMSVisualEditor) global.CMSVisualEditor.launch();
  }

  function wireHiddenEditorTrigger() {
    const trigger = document.querySelector('[data-cms-trigger="editor"]') || document.querySelector(".hero-header .brand");
    if (!trigger) return;

    const REQUIRED_TAPS = 5;
    const TAP_WINDOW_MS = 2800;
    let tapCount = 0;
    let tapTimer = 0;

    trigger.addEventListener("click", (e) => {
      if (isEditModeActive) return;
      tapCount += 1;
      window.clearTimeout(tapTimer);
      tapTimer = window.setTimeout(() => {
        tapCount = 0;
      }, TAP_WINDOW_MS);

      if (tapCount >= 2) e.preventDefault();
      if (tapCount >= REQUIRED_TAPS) {
        e.preventDefault();
        tapCount = 0;
        window.clearTimeout(tapTimer);
        openVisualEditor();
      }
    });
  }

  function injectDynamicSectionStyles() {
    if (document.getElementById("cms-dyn-styles")) return;
    const style = document.createElement("style");
    style.id = "cms-dyn-styles";
    style.textContent = `
      .cms-dyn-section { padding: 64px 0; background: var(--paper, #fbf9f5); border-top: 1px solid var(--line, #d9d2c7); }
      .cms-dyn-wrap { width: min(var(--content, 1120px), calc(100% - 48px)); margin: 0 auto; }
      .cms-dyn-divider { height: 1px; width: 100%; opacity: .55; }
      .cms-dyn-center { text-align: center; max-width: 720px; }
      .cms-dyn-head { text-align: center; margin-bottom: 28px; }
      .cms-dyn-eyebrow { color: var(--muted, #69645d); font-size: 9px; font-weight: 650; letter-spacing: .2em; text-transform: uppercase; margin-bottom: 10px; }
      .cms-dyn-head h2, .cms-dyn-center h2 { margin: 0 0 12px; font: 400 clamp(30px, 4.4vw, 48px)/1.08 var(--serif); letter-spacing: -.035em; }
      .cms-dyn-head p, .cms-dyn-body { margin: 0 auto; max-width: 580px; color: var(--muted, #69645d); font-size: 15px; line-height: 1.65; }
      .cms-dyn-small { margin: 14px auto 0; max-width: 500px; color: var(--muted, #69645d); font-size: 12px; }
      .cms-dyn-badge { display: inline-block; margin: 4px 0 16px; padding: 7px 18px; border: 1px solid; font-size: 10px; font-weight: 650; letter-spacing: .16em; text-transform: uppercase; }
      .cms-dyn-swatches { display: flex; justify-content: center; gap: 10px; margin-top: 20px; }
      .cms-dyn-dot { width: 28px; height: 28px; border-radius: 50%; border: 1px solid rgba(0,0,0,.14); box-shadow: 0 4px 12px rgba(0,0,0,.08); }
      .cms-dyn-banner { padding: clamp(28px, 5vw, 54px); border: 1px solid var(--line, #d9d2c7); text-align: center; }
      .cms-dyn-banner h3 { margin: 0 0 10px; font: 400 clamp(26px, 4vw, 40px)/1.12 var(--serif); }
      .cms-dyn-banner p { margin: 0 auto 20px; max-width: 560px; opacity: .86; font-size: 14px; }
      .cms-dyn-btn, .cms-dyn-cta { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 24px; text-decoration: none; font: 650 10px/1 var(--sans); letter-spacing: .15em; text-transform: uppercase; transition: opacity .2s ease; }
      .cms-dyn-btn { background: #fffefa; color: #1c1a18; }
      .cms-dyn-cta { color: #fffefa; margin-top: 18px; }
      .cms-dyn-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
      .cms-dyn-grid-1 { grid-template-columns: minmax(0, 480px); justify-content: center; }
      .cms-dyn-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); max-width: 860px; margin-inline: auto; }
      .cms-dyn-card { padding: 26px; background: var(--ivory, var(--cream, #f5f1e9)); border: 1px solid var(--line, #d9d2c7); }
      .cms-dyn-card-kicker { color: var(--bronze, #a58a5d); font-size: 9px; font-weight: 650; letter-spacing: .16em; text-transform: uppercase; margin-bottom: 6px; }
      .cms-dyn-card h3 { margin: 0 0 8px; font: 400 23px/1.2 var(--serif); }
      .cms-dyn-card p { margin: 0; color: var(--muted, #69645d); font-size: 13px; line-height: 1.55; }
      .cms-dyn-link { display: inline-flex; align-items: center; gap: 6px; margin-top: 14px; color: var(--ink, #1c1a18); font-size: 10px; font-weight: 650; letter-spacing: .14em; text-decoration: none; text-transform: uppercase; }
      .cms-dyn-link:hover { text-decoration: underline; text-underline-offset: 4px; }
      .cms-dyn-gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
      .cms-dyn-photo { margin: 0; border: 1px solid var(--line, #d9d2c7); background: var(--paper, #fbf9f5); overflow: hidden; }
      .cms-dyn-photo img { width: 100%; height: 280px; object-fit: cover; display: block; }
      .cms-dyn-countdown-box { padding: 36px 24px; border: 1px solid var(--line, #d9d2c7); background: var(--ivory, var(--cream, #f5f1e9)); }
      .cms-dyn-cd-grid { display: grid; grid-template-columns: repeat(4, minmax(56px, 92px)); justify-content: center; gap: 14px; margin-top: 22px; }
      .cms-dyn-cd-unit { padding-top: 10px; border-top: 1px solid var(--line, #d9d2c7); }
      .cms-dyn-cd-unit strong { display: block; font: 400 clamp(28px, 4.5vw, 42px)/1.1 var(--serif); font-variant-numeric: tabular-nums; }
      .cms-dyn-cd-unit span { display: block; margin-top: 4px; color: var(--muted, #69645d); font-size: 9px; letter-spacing: .14em; text-transform: uppercase; }
      .cms-dyn-itin { max-width: 720px; margin: 0 auto; border-top: 1px solid var(--line, #d9d2c7); }
      .cms-dyn-itin-row { display: grid; grid-template-columns: 120px 1fr; gap: 18px; padding: 20px 0; border-bottom: 1px solid var(--line, #d9d2c7); align-items: baseline; }
      .cms-dyn-itin-time { font-size: 11px; font-weight: 650; letter-spacing: .12em; text-transform: uppercase; }
      .cms-dyn-itin-body h3 { margin: 0 0 4px; font: 400 22px/1.2 var(--serif); }
      .cms-dyn-itin-body p { margin: 0; color: var(--muted, #69645d); font-size: 13px; }
      .cms-dyn-music { padding: 36px 28px; border: 1px solid var(--line, #d9d2c7); background: var(--ivory, var(--cream, #f5f1e9)); }
      .cms-rsvp-banner { display: none; margin-bottom: 16px; padding: 10px 13px; font-size: 11px; letter-spacing: .04em; border: 1px solid rgba(255,255,255,.22); background: rgba(255,255,255,.07); color: #f5e6cc; }
      .cms-rsvp-banner[data-state="closed"] { border-color: rgba(248,113,113,.45); background: rgba(239,68,68,.14); color: #fecaca; }
      @media (max-width: 760px) {
        .cms-dyn-grid, .cms-dyn-grid-2, .cms-dyn-gallery { grid-template-columns: 1fr; }
        .cms-dyn-itin-row { grid-template-columns: 1fr; gap: 6px; }
      }
    `;
    document.head.appendChild(style);
  }

  global.CMSRuntime = {
    API_BASE,
    GOOGLE_FONTS_LINK,
    site,
    slug,
    getBuiltinSections: () => BUILTIN_SECTIONS_DEF[site] || [],
    getConfig: () => currentConfig,
    getVersion: () => currentVersion,
    getDefaults: () => defaultsMap,
    getDefaultGallery: () => defaultsMap.get("__gallery__") || [],
    setEditModeActive: (active) => {
      isEditModeActive = Boolean(active);
      applyConfig(currentConfig);
    },
    applyConfig,
    fetchRemoteConfig,
    fetchRsvpStatus,
    ensureGoogleFontsLoaded,
    openVisualEditor,
    saveLocalCache: (cfg, version) => {
      currentVersion = version || currentVersion;
      try {
        localStorage.setItem(
          cacheStorageKey,
          JSON.stringify({ version: currentVersion, config: cfg, updatedAt: new Date().toISOString() })
        );
      } catch (_) {}
    },
    clearLocalCache: () => {
      try {
        localStorage.removeItem(cacheStorageKey);
      } catch (_) {}
    },
  };

  function boot() {
    injectDynamicSectionStyles();
    captureDefaults();
    wireHiddenEditorTrigger();
    wireLiveRsvp();

    try {
      const cachedRaw = localStorage.getItem(cacheStorageKey);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw);
        if (parsed && parsed.config) {
          currentVersion = Number(parsed.version || 0);
          applyConfig(parsed.config);
        }
      }
    } catch (_) {}

    fetchRemoteConfig(false);
    fetchRsvpStatus();

    if (params.get("editor") === "1") {
      openVisualEditor();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
