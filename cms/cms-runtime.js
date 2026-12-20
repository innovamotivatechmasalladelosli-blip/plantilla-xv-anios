// ============================================================================
// CMS-RUNTIME.JS — CARGADOR EN TIEMPO REAL DESDE CLOUDFLARE + TRIGGER OCULTO
// - Aplica en vivo textos, fuentes, colores, imágenes, posiciones X/Y, tema,
//   galería 3D, cuenta regresiva y secciones dinámicas desde Cloudflare D1.
// - Conecta el formulario RSVP real a Cloudflare D1.
// - Trigger oculto: 5 toques en el nombre de la página sobre la imagen
//   superior (.brand) cargan bajo demanda el Editor Visual completo.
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

  const cacheStorageKey = `inv_cms_cache_v1:${site}:${slug}`;
  const defaultsMap = new Map();
  let currentConfig = { theme: {}, elements: {}, sections: [], gallery: null, meta: {} };
  let currentVersion = 0;
  let editorAssetsLoaded = false;
  let editorLoadingPromise = null;
  let isEditModeActive = false;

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

    // Capturar galería inicial por defecto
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
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setMultilineText(el, text) {
    const raw = String(text);
    // Preserve stacked hero <h1><span>...</span></h1> layout cleanly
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

    if (t.paperBgColor) {
      root.style.setProperty("--paper", t.paperBgColor);
    } else {
      root.style.removeProperty("--paper");
    }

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
      // Sincronizar imágenes espejo (ej. hero backdrop blur y preview cover)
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

    // Restaurar estilos inline base antes de aplicar overrides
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
      if (!isEditModeActive) {
        el.style.display = "none";
      } else {
        el.style.opacity = "0.35";
      }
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

  function renderDynamicSections(sections, theme, elements) {
    const container = document.getElementById("cms-dynamic-sections");
    if (!container) return;
    if (!Array.isArray(sections) || sections.length === 0) {
      container.innerHTML = "";
      container.style.display = "none";
      return;
    }

    container.style.display = "block";
    const accent = (theme && theme.accentColor) || "#a58a5d";
    const htmlParts = [];

    for (const sec of sections) {
      if (sec.type === "divider") {
        htmlParts.push(`
          <div class="cms-dyn-wrap" data-cms-section-id="${escapeHtml(sec.id)}">
            <div class="cms-dyn-divider" style="background:linear-gradient(90deg,transparent,${escapeHtml(sec.accentColor || accent)},transparent)"></div>
          </div>
        `);
      } else if (sec.type === "banner") {
        htmlParts.push(`
          <section class="cms-dyn-wrap" data-cms-section-id="${escapeHtml(sec.id)}">
            <div class="cms-dyn-banner" style="background:${escapeHtml(sec.bgColor || "#1c1a18")};color:${escapeHtml(sec.textColor || "#fffefa")}">
              <h3 data-cms-id="${escapeHtml(sec.id)}_title" data-cms-label="Título del Banner">${escapeHtml(sec.title || "Anuncio Especial")}</h3>
              ${sec.subtitle ? `<p data-cms-id="${escapeHtml(sec.id)}_subtitle" data-cms-label="Subtítulo del Banner">${escapeHtml(sec.subtitle)}</p>` : ""}
              ${sec.buttonText ? `<a class="cms-dyn-btn" data-cms-id="${escapeHtml(sec.id)}_btn" data-cms-label="Botón del Banner" href="${escapeHtml(sec.buttonLink || "#")}">${escapeHtml(sec.buttonText)}</a>` : ""}
            </div>
          </section>
        `);
      } else if (sec.type === "features") {
        const items = Array.isArray(sec.items) ? sec.items : [];
        htmlParts.push(`
          <section class="cms-dyn-wrap" data-cms-section-id="${escapeHtml(sec.id)}">
            <div class="cms-dyn-head">
              <h2 data-cms-id="${escapeHtml(sec.id)}_title" data-cms-label="Título de Tarjetas">${escapeHtml(sec.title || "Detalles Especiales")}</h2>
              ${sec.subtitle ? `<p data-cms-id="${escapeHtml(sec.id)}_sub" data-cms-label="Subtítulo">${escapeHtml(sec.subtitle)}</p>` : ""}
            </div>
            <div class="cms-dyn-grid">
              ${items
                .map(
                  (it, idx) => `
                <article class="cms-dyn-card">
                  <h3 data-cms-id="${escapeHtml(sec.id)}_item_${idx}_t" data-cms-label="Tarjeta ${idx + 1} · Título">${escapeHtml(it.title)}</h3>
                  <p data-cms-id="${escapeHtml(sec.id)}_item_${idx}_d" data-cms-label="Tarjeta ${idx + 1} · Descripción">${escapeHtml(it.description)}</p>
                </article>`
                )
                .join("")}
            </div>
          </section>
        `);
      } else if (sec.type === "gallery") {
        const imgs = Array.isArray(sec.images) ? sec.images : [];
        htmlParts.push(`
          <section class="cms-dyn-wrap" data-cms-section-id="${escapeHtml(sec.id)}">
            <div class="cms-dyn-head">
              <h2 data-cms-id="${escapeHtml(sec.id)}_title" data-cms-label="Título de Galería">${escapeHtml(sec.title || "Galería")}</h2>
            </div>
            <div class="cms-dyn-gallery">
              ${imgs
                .map(
                  (imgUrl, idx) => `
                <figure class="cms-dyn-photo">
                  <img data-cms-id="${escapeHtml(sec.id)}_img_${idx}" data-cms-kind="image" data-cms-label="Imagen ${idx + 1}" src="${escapeHtml(imgUrl)}" alt="Imagen ${idx + 1}" loading="lazy" decoding="async">
                </figure>`
                )
                .join("")}
            </div>
          </section>
        `);
      } else if (sec.type === "button") {
        htmlParts.push(`
          <section class="cms-dyn-wrap cms-dyn-center" data-cms-section-id="${escapeHtml(sec.id)}">
            <h3 data-cms-id="${escapeHtml(sec.id)}_title" data-cms-label="Texto CTA">${escapeHtml(sec.title || "¿Tienes dudas?")}</h3>
            <a class="cms-dyn-cta" style="background:${escapeHtml(sec.accentColor || accent)}" data-cms-id="${escapeHtml(sec.id)}_cta" data-cms-label="Botón CTA" href="${escapeHtml(sec.buttonLink || "#")}">${escapeHtml(sec.buttonText || "Ver más")}</a>
          </section>
        `);
      } else {
        // text section
        htmlParts.push(`
          <section class="cms-dyn-wrap cms-dyn-center" data-cms-section-id="${escapeHtml(sec.id)}">
            <h2 data-cms-id="${escapeHtml(sec.id)}_title" data-cms-label="Título de Sección">${escapeHtml(sec.title || "Nueva Sección")}</h2>
            ${sec.content ? `<p class="cms-dyn-body" data-cms-id="${escapeHtml(sec.id)}_content" data-cms-label="Párrafo">${escapeHtml(sec.content)}</p>` : ""}
          </section>
        `);
      }
    }

    container.innerHTML = htmlParts.join("");

    // Capturar defaults recién renderizados y aplicar sus overrides de elementos
    container.querySelectorAll("[data-cms-id]").forEach((el) => {
      const id = el.dataset.cmsId;
      const def = {
        kind: el.dataset.cmsKind || (el.tagName === "IMG" ? "image" : "text"),
        html: el.tagName === "IMG" ? null : el.innerHTML,
        text: el.tagName === "IMG" ? null : el.innerText,
        src: el.tagName === "IMG" ? el.getAttribute("src") : null,
        href: el.tagName === "A" ? el.getAttribute("href") : null,
        inlineStyle: el.getAttribute("style") || "",
      };
      if (elements && elements[id]) {
        applyElementOverride(el, elements[id], def);
      }
    });
  }

  function applyConfig(cfg) {
    currentConfig = {
      theme: (cfg && cfg.theme) || {},
      elements: (cfg && cfg.elements) || {},
      sections: Array.isArray(cfg && cfg.sections) ? cfg.sections : [],
      gallery: Array.isArray(cfg && cfg.gallery) ? cfg.gallery : null,
      meta: (cfg && cfg.meta) || {},
    };

    if (needsGoogleFonts(currentConfig)) {
      ensureGoogleFontsLoaded();
    }

    applyTheme(currentConfig.theme);
    renderDynamicSections(currentConfig.sections, currentConfig.theme, currentConfig.elements);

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

    // Actualizar fecha de cuenta regresiva (si existe en la página)
    if (currentConfig.meta && currentConfig.meta.countdownIso && typeof global.__cmsSetCountdown === "function") {
      global.__cmsSetCountdown(currentConfig.meta.countdownIso);
    }

    // Actualizar <title> de la pestaña si se cambió el título del hero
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

  // Conectar formulario RSVP real con Cloudflare D1
  function wireLiveRsvp() {
    const isBodas = site === "bodas";
    if (!isBodas) {
      const form = document.getElementById("rsvp-form");
      const status = document.getElementById("rsvp-status");
      const note = form && form.querySelector(".rsvp-note");
      const submitBtn = form && form.querySelector(".rsvp-submit");
      if (!form || !status) return;

      if (note) note.textContent = "Tu confirmación se guarda en tiempo real.";
      if (submitBtn && submitBtn.textContent.toLowerCase().includes("muestra")) {
        submitBtn.textContent = "Confirmar asistencia";
      }

      // Agregar campo opcional de nombre del invitado con el mismo estilo editorial
      if (!document.getElementById("cms-rsvp-name")) {
        const nameWrap = document.createElement("div");
        nameWrap.style.cssText = "margin-bottom:18px;";
        nameWrap.innerHTML = `
          <label for="cms-rsvp-name" style="display:block;margin-bottom:8px;color:rgba(255,255,255,.83);font-size:10px;letter-spacing:.13em;text-transform:uppercase;">Tu nombre o familia</label>
          <input id="cms-rsvp-name" type="text" maxlength="100" placeholder="Ej. Familia García" style="width:100%;min-height:42px;padding:8px 13px;border:1px solid rgba(255,255,255,.26);background:rgba(255,255,255,.06);color:#fffefa;font:13px/1.4 var(--sans);outline:none;">
        `;
        form.insertBefore(nameWrap, form.firstChild);
      }

      // Reemplazar listener demo con envío real a Cloudflare D1
      const clone = form.cloneNode(true);
      form.parentNode.replaceChild(clone, form);

      const newStatus = document.getElementById("rsvp-status");
      const countOut = document.getElementById("guest-count");
      const minus = document.getElementById("guest-minus");
      const plus = document.getElementById("guest-plus");
      let count = Number(countOut.textContent) || 1;
      const syncCount = () => {
        countOut.value = String(count);
        countOut.textContent = String(count);
        minus.disabled = count <= 1;
      };
      minus.addEventListener("click", () => {
        count = Math.max(1, count - 1);
        syncCount();
      });
      plus.addEventListener("click", () => {
        count = Math.min(20, count + 1);
        syncCount();
      });
      syncCount();

      clone.addEventListener("submit", async (e) => {
        e.preventDefault();
        const selected = clone.querySelector('input[name="attendance"]:checked');
        if (!selected) {
          newStatus.textContent = "Selecciona si podrás asistir.";
          return;
        }
        const nameInput = document.getElementById("cms-rsvp-name");
        const guestName = (nameInput && nameInput.value.trim()) || "Invitado";
        newStatus.textContent = "Enviando confirmación...";
        try {
          const r = await fetch(`${API_BASE}/api/rsvp/${site}/${slug}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              guestName,
              attendance: selected.value,
              guests: selected.value === "yes" ? count : 0,
            }),
          });
          const res = await r.json();
          if (r.ok && res.ok) {
            newStatus.textContent =
              selected.value === "yes"
                ? `¡Gracias, ${guestName}! Confirmamos ${count} ${count === 1 ? "lugar" : "lugares"}.`
                : `Gracias por avisarnos, ${guestName}. Te tendremos muy presente.`;
          } else {
            newStatus.textContent = "No se pudo guardar en este momento. Intenta de nuevo.";
          }
        } catch (_) {
          newStatus.textContent = "Sin conexión. Intenta nuevamente.";
        }
      });
    } else {
      const formWrap = document.querySelector(".rsvp-form");
      const submitBtn = document.getElementById("rsvp-submit");
      const status = document.getElementById("rsvp-status");
      if (!formWrap || !submitBtn || !status) return;

      if (!document.getElementById("cms-rsvp-name")) {
        const nameWrap = document.createElement("div");
        nameWrap.style.cssText = "margin-bottom:18px;";
        nameWrap.innerHTML = `
          <label for="cms-rsvp-name" style="display:block;margin-bottom:8px;color:rgba(255,255,255,.9);font-size:11px;font-weight:600;">Tu nombre o familia</label>
          <input id="cms-rsvp-name" type="text" maxlength="100" placeholder="Ej. Familia López" style="width:100%;min-height:44px;padding:10px 13px;border:1px solid rgba(255,255,255,.32);background:rgba(255,255,255,.06);color:#fffefa;font:13px/1.4 var(--sans);outline:none;">
        `;
        formWrap.insertBefore(nameWrap, formWrap.firstChild);
      }

      const freshBtn = submitBtn.cloneNode(true);
      submitBtn.parentNode.replaceChild(freshBtn, submitBtn);
      freshBtn.addEventListener("click", async () => {
        const selected = document.querySelector('input[name="rsvp-attendance"]:checked');
        if (!selected) {
          status.textContent = "Selecciona una respuesta antes de confirmar.";
          return;
        }
        const nameInput = document.getElementById("cms-rsvp-name");
        const guestName = (nameInput && nameInput.value.trim()) || "Invitado";
        const countEl = document.getElementById("rsvp-guest-count");
        const guests = selected.value === "yes" ? Number(countEl && countEl.textContent) || 1 : 0;
        status.textContent = "Guardando confirmación...";
        try {
          const r = await fetch(`${API_BASE}/api/rsvp/${site}/${slug}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ guestName, attendance: selected.value, guests }),
          });
          const res = await r.json();
          if (r.ok && res.ok) {
            status.textContent =
              selected.value === "yes"
                ? `¡Gracias, ${guestName}! Confirmamos ${guests} ${guests === 1 ? "lugar" : "lugares"}.`
                : `Gracias por avisarnos, ${guestName}. Te llevaremos en el corazón.`;
          } else {
            status.textContent = "No se pudo guardar la respuesta. Intenta de nuevo.";
          }
        } catch (_) {
          status.textContent = "Error de conexión. Intenta nuevamente.";
        }
      });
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
          loadStylesheet("cms/cms-editor.css"),
          loadScript("cms/cms-quantizer.js"),
        ]);
        await loadScript("cms/cms-editor.js");
        editorAssetsLoaded = true;
        editorLoadingPromise = null;
        if (global.CMSVisualEditor) {
          global.CMSVisualEditor.launch();
        }
      })();
      return editorLoadingPromise;
    }
    if (global.CMSVisualEditor) {
      global.CMSVisualEditor.launch();
    }
  }

  // Trigger oculto: 5 toques rápidos en el nombre de la página sobre la imagen superior (.brand)
  function wireHiddenEditorTrigger() {
    const trigger = document.querySelector('[data-cms-trigger="editor"]') || document.querySelector(".hero-header .brand");
    if (!trigger) return;

    const REQUIRED_TAPS = 5;
    const TAP_WINDOW_MS = 2800;
    let tapCount = 0;
    let tapTimer = 0;

    trigger.addEventListener("click", (e) => {
      // Si el modo editor ya está abierto, dejar que el editor maneje la selección del elemento
      if (isEditModeActive) return;

      tapCount += 1;
      window.clearTimeout(tapTimer);
      tapTimer = window.setTimeout(() => {
        tapCount = 0;
      }, TAP_WINDOW_MS);

      if (tapCount >= 2) {
        e.preventDefault();
      }

      if (tapCount >= REQUIRED_TAPS) {
        e.preventDefault();
        tapCount = 0;
        window.clearTimeout(tapTimer);
        openVisualEditor();
      }
    });
  }

  // Inyectar estilos mínimos para las secciones dinámicas en vista pública
  function injectDynamicSectionStyles() {
    if (document.getElementById("cms-dyn-styles")) return;
    const style = document.createElement("style");
    style.id = "cms-dyn-styles";
    style.textContent = `
      #cms-dynamic-sections { display: none; padding: 56px 0; }
      .cms-dyn-wrap { width: min(var(--content, 1120px), calc(100% - 48px)); margin: 0 auto 44px; }
      .cms-dyn-wrap:last-child { margin-bottom: 0; }
      .cms-dyn-divider { height: 1px; width: 100%; opacity: .55; }
      .cms-dyn-center { text-align: center; max-width: 720px; }
      .cms-dyn-head { text-align: center; margin-bottom: 24px; }
      .cms-dyn-head h2, .cms-dyn-center h2 { margin: 0 0 10px; font: 400 clamp(30px, 4.4vw, 46px)/1.1 var(--serif); letter-spacing: -.03em; }
      .cms-dyn-head p, .cms-dyn-body { margin: 0 auto; max-width: 600px; color: var(--muted, #69645d); font-size: 15px; }
      .cms-dyn-banner { padding: clamp(28px, 5vw, 52px); border: 1px solid var(--line, #d9d2c7); text-align: center; }
      .cms-dyn-banner h3 { margin: 0 0 10px; font: 400 clamp(26px, 4vw, 40px)/1.12 var(--serif); }
      .cms-dyn-banner p { margin: 0 auto 20px; max-width: 560px; opacity: .86; font-size: 14px; }
      .cms-dyn-btn, .cms-dyn-cta { display: inline-flex; align-items: center; justify-content: center; min-height: 46px; padding: 0 24px; text-decoration: none; font: 650 10px/1 var(--sans); letter-spacing: .15em; text-transform: uppercase; transition: opacity .2s ease; }
      .cms-dyn-btn { background: #fffefa; color: #1c1a18; }
      .cms-dyn-cta { color: #fffefa; margin-top: 14px; }
      .cms-dyn-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
      .cms-dyn-card { padding: 24px; background: var(--paper, #fbf9f5); border: 1px solid var(--line, #d9d2c7); }
      .cms-dyn-card h3 { margin: 0 0 8px; font: 400 22px/1.2 var(--serif); }
      .cms-dyn-card p { margin: 0; color: var(--muted, #69645d); font-size: 13px; }
      .cms-dyn-gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
      .cms-dyn-photo { margin: 0; border: 1px solid var(--line, #d9d2c7); background: var(--paper, #fbf9f5); overflow: hidden; }
      .cms-dyn-photo img { width: 100%; height: 280px; object-fit: cover; display: block; }
      @media (max-width: 760px) {
        .cms-dyn-grid, .cms-dyn-gallery { grid-template-columns: 1fr; }
      }
    `;
    document.head.appendChild(style);
  }

  // API interna compartida entre runtime y editor visual
  global.CMSRuntime = {
    API_BASE,
    GOOGLE_FONTS_LINK,
    site,
    slug,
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
    ensureGoogleFontsLoaded,
    openVisualEditor,
    saveLocalCache: (cfg, version) => {
      currentVersion = version || currentVersion;
      try {
        localStorage.setItem(cacheStorageKey, JSON.stringify({ version: currentVersion, config: cfg, updatedAt: new Date().toISOString() }));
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

    // 1. Pintado instantáneo desde caché local SWR (si existe) para 0 parpadeo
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

    // 2. Sincronización en tiempo real desde Cloudflare Edge / D1
    fetchRemoteConfig(false);

    // 3. Acceso directo opcional por URL (?editor=1)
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
