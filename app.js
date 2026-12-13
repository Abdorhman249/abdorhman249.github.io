(() => {
  const CMS_KEY = "abdo_cms_data_v1";
  let DATA = window.PORTFOLIO_DATA;
  try {
    // المسودة من لوحة التحكم تظهر فقط في وضع المعاينة: index.html?preview=1
    const rawCms = /[?&]preview=1/.test(location.search) ? localStorage.getItem(CMS_KEY) : null;
    if (rawCms) {
      const parsed = JSON.parse(rawCms);
      if (parsed && parsed.profile && parsed.i18n) {
        DATA = parsed;
      }
    }
  } catch (_) {}

  const state = {
    lang: "ar",
    theme: (DATA.design && DATA.design.defaultTheme) || "dark",
    brandIndex: 0,
    logoFilter: "all",
    campaignFilter: "all",
    photoFilter: "all",
    analyticsMode: "compare",
    showRawProof: false,
    selectedServices: new Set(["brand", "social"]),
    lightboxItems: [],
    lightboxIndex: 0,
    roleIndex: 0
  };

  try {
    const saved = localStorage.getItem("abdo_portfolio_lang");
    if (saved === "ar" || saved === "en") state.lang = saved;
    const savedTheme = localStorage.getItem("abdo_portfolio_theme");
    if (savedTheme === "dark" || savedTheme === "light") state.theme = savedTheme;
  } catch (_) {}

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function t(key) {
    return (DATA.i18n[state.lang] && DATA.i18n[state.lang][key]) || key;
  }

  function showToast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(`${t("common.copied")} (${text})`),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(`${t("common.copied")} (${text})`);
    } catch (_) {}
    document.body.removeChild(ta);
  }

  function applyDesignSettings() {
    const d = DATA.design || {};
    const root = document.documentElement;
    if (d.arFont) root.style.setProperty("--font-ar", `"${d.arFont}", "IBM Plex Sans Arabic", system-ui, sans-serif`);
    if (d.enDisplayFont) root.style.setProperty("--font-display-en", `"${d.enDisplayFont}", "Plus Jakarta Sans", sans-serif`);
    if (d.enBodyFont) root.style.setProperty("--font-en", `"${d.enBodyFont}", system-ui, sans-serif`);
    if (typeof d.heroGapRem === "number") root.style.setProperty("--hero-title-gap", `${d.heroGapRem}rem`);
    [d.arFont, d.enDisplayFont, d.enBodyFont].filter(Boolean).forEach(loadFont);
    if (d.bgDark || d.bgLight) {
      const bg = state.theme === "light" ? d.bgLight : d.bgDark;
      if (bg) { root.style.setProperty("--bg", bg); document.body.style.backgroundColor = bg; }
    }

    const isLight = state.theme === "light";
    if (!isLight && d.accentDark) root.style.setProperty("--accent", d.accentDark);
    else if (isLight && d.accentLight) root.style.setProperty("--accent", d.accentLight);
    root.style.setProperty("--custom-gold", getComputedStyle(root).getPropertyValue("--accent").trim() || "#e6b84c");
  }

  function loadFont(name) {
    const id = "gf-" + name.replace(/\s+/g, "-");
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=" + encodeURIComponent(name).replace(/%20/g, "+") + ":wght@400;500;600;700;800;900&display=swap";
    document.head.appendChild(link);
  }

  function applySocial() {
    const map = Object.assign({}, DATA.social || {});
    if (!map.whatsapp && DATA.profile && DATA.profile.whatsappNumber) map.whatsapp = "https://wa.me/" + DATA.profile.whatsappNumber;
    const keyOf = (el) => {
      const t = ((el.getAttribute("title") || "") + " " + (el.getAttribute("aria-label") || "") + " " + (el.textContent || "")).toLowerCase();
      return ["behance", "linkedin", "facebook", "tiktok", "whatsapp"].find((k) => t.includes(k)) || (t.includes("واتساب") ? "whatsapp" : null);
    };
    document.querySelectorAll(".social-bar a, .contact-social-pills a, .footer-social a, .wa-float-btn").forEach((el) => {
      const k = keyOf(el);
      if (!k || !(k in map)) return;
      if (!map[k]) { el.style.display = "none"; return; }
      el.style.display = "";
      el.href = map[k];
    });
  }

  function applyProfileBindings() {
    const p = DATA.profile || {};
    applySocial();
    if ($("#heroPortraitImg") && p.heroPortrait) $("#heroPortraitImg").src = p.heroPortrait;
    if ($("#closingPortraitImg") && p.closingPortrait) $("#closingPortraitImg").src = p.closingPortrait;

    if ($(".brand-handle") && p.handle) $(".brand-handle").textContent = p.handle;

    if ($("#heroEmailChip") && p.email) {
      $("#heroEmailChip").dataset.copy = p.email;
      $("#heroEmailChip .chip-value").textContent = p.email;
    }
    if ($("#heroPhoneChip") && p.phone) {
      $("#heroPhoneChip").dataset.copy = p.phone;
      $("#heroPhoneChip .chip-value").textContent = p.phone;
    }
    if ($("#contactEmailRow") && p.email) {
      $("#contactEmailRow").href = `mailto:${p.email}`;
      $("#contactEmailRow .contact-row-val").textContent = `✉ ${p.email}`;
    }
    if ($("#contactPhoneRow") && p.phone) {
      $("#contactPhoneRow").href = `tel:${p.phone.replace(/\s+/g, "")}`;
      $("#contactPhoneRow .contact-row-val").textContent = `☏ ${p.phone}`;
    }
  }

  function applyTheme() {
    const isLight = state.theme === "light";
    document.body.classList.toggle("theme-light", isLight);
    document.body.classList.toggle("theme-dark", !isLight);
    try { localStorage.setItem("abdo_portfolio_theme", state.theme); } catch (_) {}

    applyDesignSettings();

    const icon = $("#themeIcon");
    const label = $("#themeLabel");
    if (icon) icon.textContent = isLight ? "☾" : "☀";
    if (label) label.textContent = isLight ? t("nav.toDark") : t("nav.toLight");

    if ($("#chartContainer")) renderAnalyticsSvg();
  }

  // Language Engine
  function applyLanguage() {
    const isAr = state.lang === "ar";
    document.documentElement.lang = isAr ? "ar" : "en";
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    document.title = t("meta.title");

    try { localStorage.setItem("abdo_portfolio_lang", state.lang); } catch (_) {}

    $$("[data-lang-option]").forEach((el) => {
      el.classList.toggle("active", el.dataset.langOption === state.lang);
    });

    $$("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });

    const nameInput = $("#clientNameInput");
    const notesInput = $("#projectNotesInput");
    if (nameInput) nameInput.placeholder = t("inquiry.namePlaceholder");
    if (notesInput) notesInput.placeholder = t("inquiry.notesPlaceholder");

    const toggleBtn = $("#toggleRawProofBtn span");
    if (toggleBtn) {
      toggleBtn.textContent = state.showRawProof ? t("analytics.hideProof") : t("analytics.showProof");
    }

    const themeLabel = $("#themeLabel");
    if (themeLabel) {
      themeLabel.textContent = state.theme === "light" ? t("nav.toDark") : t("nav.toLight");
    }

    renderRoleText();
    applyDesignSettings();
    applyProfileBindings();
    renderJourney();
    renderToolkit();
    renderBrandStudio();
    renderLogoFilters();
    renderLogos();
    renderCampaignFilters();
    renderCampaigns();
    renderPhotoFilters();
    renderPhotos();
    renderVideos();
    renderAnalytics();
    renderTraining();
    renderPartners();
    renderInquiryForm();
  }

  function renderRoleText() {
    const roles = DATA.profile.roles[state.lang];
    const rotator = $("#roleRotator");
    if (rotator) rotator.textContent = roles[state.roleIndex % roles.length];
  }

  function startRoleRotator() {
    setInterval(() => {
      const rotator = $("#roleRotator");
      if (!rotator) return;
      rotator.style.opacity = "0";
      rotator.style.transform = "translateY(6px)";
      setTimeout(() => {
        state.roleIndex = (state.roleIndex + 1) % DATA.profile.roles[state.lang].length;
        renderRoleText();
        rotator.style.opacity = "1";
        rotator.style.transform = "translateY(0)";
      }, 240);
    }, 2800);
  }

  // 1. Journey & Toolkit
  function renderJourney() {
    const container = $("#journeySteps");
    if (!container) return;
    container.innerHTML = DATA.journey
      .map((item) => {
        const info = item[state.lang];
        return `
          <div class="journey-item">
            <span class="step-num">${esc(item.step)}</span>
            <h4>${esc(info.title)}</h4>
            <p>${esc(info.desc)}</p>
          </div>
        `;
      })
      .join("");
  }

  function renderMeterGroup(items) {
    return items
      .map(
        (item) => `
        <div class="skill-meter-item">
          <div class="skill-meter-head">
            <div class="tool-badge-wrap">
              <span class="tool-badge" style="background:${esc(item.color)}">${esc(item.short)}</span>
              <strong>${esc(item.name)}</strong>
            </div>
            <span class="tool-pct">${item.level}%</span>
          </div>
          <div class="meter-track">
            <div class="meter-fill" style="width:${item.level}%;background:${esc(item.color)}"></div>
          </div>
          <p class="tool-note">${esc(item.note[state.lang])}</p>
        </div>
      `
      )
      .join("");
  }

  function renderToolkit() {
    $("#panel-programs").innerHTML = renderMeterGroup(DATA.programs);
    $("#panel-ai").innerHTML = renderMeterGroup(DATA.aiTools);
    $("#panel-skills").innerHTML = `
      <div class="skills-pill-grid">
        ${DATA.skills
          .map(
            (s) =>
              `<a href="${esc(s.target)}" class="skill-pill">${esc(s[state.lang])}</a>`
          )
          .join("")}
      </div>
    `;
  }

  // 2. Interactive Brand Identity Studio
  function renderBrandStudio() {
    const brand = DATA.brands[state.brandIndex];
    document.documentElement.style.setProperty("--brand-dynamic", brand.palette.hex);

    const bar = $("#brandSelectorBar");
    bar.innerHTML = DATA.brands
      .map(
        (b, i) => `
        <button type="button" class="brand-select-btn ${i === state.brandIndex ? "active" : ""}" data-brand-idx="${i}">
          <span class="brand-color-dot" style="background:${esc(b.palette.hex)}"></span>
          <span>${esc(b.name[state.lang])}</span>
        </button>
      `
      )
      .join("");

    const shadesHtml = brand.palette.shades
      .map(
        (hex) =>
          `<button type="button" class="shade-swatch" style="background:${esc(hex)}" title="Copy ${esc(hex)}" data-copy="${esc(hex)}"></button>`
      )
      .join("");

    const stage = $("#brandStage");
    stage.innerHTML = `
      <div class="brand-info-col">
        <div class="brand-meta-head">
          <img src="${esc(brand.logo)}" alt="${esc(brand.name[state.lang])}" class="brand-logo-thumb" />
          <div>
            <div class="brand-sector">${esc(brand.sector[state.lang])}</div>
            <h3 class="brand-name">${esc(brand.name[state.lang])}</h3>
            <small style="color:var(--text-soft)">${esc(brand.location)}</small>
          </div>
        </div>
        <span class="brand-slogan">${esc(brand.slogan[state.lang])}</span>
        <p class="brand-desc">${esc(brand.desc[state.lang])}</p>

        <div class="palette-box">
          <div class="palette-box-head">
            <strong>${state.lang === "ar" ? "نظام الألوان التفاعلي (اضغط للنسخ)" : "Interactive Color System (Click to Copy)"}</strong>
            <span style="font-family:var(--font-mono)">${esc(brand.palette.hex)} → ${esc(brand.palette.gradientEnd)}</span>
          </div>
          <div class="shades-strip">${shadesHtml}</div>
          <div class="color-specs-row">
            <button type="button" class="spec-copy-btn" data-copy="${esc(brand.palette.hex)}"><span>HEX</span><strong>${esc(brand.palette.hex)}</strong></button>
            <button type="button" class="spec-copy-btn" data-copy="rgb(${esc(brand.palette.rgb)})"><span>RGB</span><strong>${esc(brand.palette.rgb)}</strong></button>
            <button type="button" class="spec-copy-btn" data-copy="cmyk(${esc(brand.palette.cmyk)})"><span>CMYK</span><strong>${esc(brand.palette.cmyk)}</strong></button>
            <button type="button" class="spec-copy-btn" data-copy="hsb(${esc(brand.palette.hsb)})"><span>HSB</span><strong>${esc(brand.palette.hsb)}</strong></button>
          </div>
        </div>
      </div>

      <div class="brand-mockups-grid">
        ${brand.mockups
          .map(
            (m, idx) => `
            <div class="mockup-tile" data-open-brand-mockup="${idx}">
              <img src="${esc(m.src)}" alt="${esc(m.label[state.lang])}" loading="lazy" />
              <div class="mockup-caption">${esc(m.label[state.lang])}</div>
            </div>
          `
          )
          .join("")}
      </div>
    `;
  }

  // 3. Logos Showcase
  function renderLogoFilters() {
    const cats = [
      { id: "all", ar: "الكل (8)", en: "All (8)" },
      { id: "commercial", ar: "تجاري وضيافة", en: "Commercial & Energy" },
      { id: "ngo", ar: "منظمات تنموية", en: "NGOs & Aid" },
      { id: "tech", ar: "إعلام وتقنية", en: "Media & Tech" }
    ];
    $("#logoFilters").innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="filter-btn ${state.logoFilter === c.id ? "active" : ""}" data-logo-filter="${c.id}">${esc(c[state.lang])}</button>`
      )
      .join("");
  }

  function renderLogos() {
    const filtered = state.logoFilter === "all" ? DATA.logos : DATA.logos.filter((l) => l.cat === state.logoFilter);
    $("#logosGrid").innerHTML = filtered
      .map(
        (l) => `
        <article class="logo-card" data-open-logo="${esc(l.id)}">
          <img src="${esc(l.src)}" alt="${esc(l.name[state.lang])}" loading="lazy" />
          <h4>${esc(l.name[state.lang])}</h4>
          <p>${esc(l.brief[state.lang])}</p>
        </article>
      `
      )
      .join("");
  }

  // 4. Social Media Posters
  function renderCampaignFilters() {
    const cats = [
      { id: "all", ar: "كافة الحملات (12)", en: "All Campaigns (12)" },
      { id: "blanco", ar: "بلانكو عطبرة (3)", en: "Blanco Fashion (3)" },
      { id: "fonduer", ar: "مطعم فونديور (3)", en: "Fonduer Restaurant (3)" },
      { id: "humanappeal", ar: "هيومن أبيل (3)", en: "Human Appeal (3)" },
      { id: "sfpa", ar: "تنظيم الأسرة SFPA (3)", en: "SFPA & IPPF (3)" }
    ];
    $("#campaignFilters").innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="filter-btn ${state.campaignFilter === c.id ? "active" : ""}" data-campaign-filter="${c.id}">${esc(c[state.lang])}</button>`
      )
      .join("");
  }

  function renderCampaigns() {
    const filtered = state.campaignFilter === "all" ? DATA.campaigns : DATA.campaigns.filter((c) => c.client === state.campaignFilter);
    $("#campaignsGrid").innerHTML = filtered
      .map(
        (c) => `
        <article class="poster-card" data-open-campaign="${esc(c.id)}">
          <div class="poster-img-wrap">
            <img src="${esc(c.src)}" alt="${esc(c.title[state.lang])}" loading="lazy" />
          </div>
          <div class="poster-meta">
            <span class="poster-client">${esc(c.clientLabel[state.lang])}</span>
            <h4 class="poster-title">${esc(c.title[state.lang])}</h4>
          </div>
        </article>
      `
      )
      .join("");
  }

  // 5. Photography & Videos
  function renderPhotoFilters() {
    const cats = [
      { id: "all", ar: "كافة التغطيات (24)", en: "All Documentation (24)" },
      { id: "aid", ar: "توزيع المساعدات (6)", en: "Aid Distribution (6)" },
      { id: "vocational", ar: "التدريب المهني (6)", en: "Vocational Training (6)" },
      { id: "events", ar: "تغطية الفعاليات (6)", en: "Events Coverage (6)" },
      { id: "supply", ar: "إمدادات اليونيسف (6)", en: "UNICEF Supply (6)" }
    ];
    $("#photoFilters").innerHTML = cats
      .map(
        (c) =>
          `<button type="button" class="filter-btn ${state.photoFilter === c.id ? "active" : ""}" data-photo-filter="${c.id}">${esc(c[state.lang])}</button>`
      )
      .join("");
  }

  function renderPhotos() {
    const filtered = state.photoFilter === "all" ? DATA.photos : DATA.photos.filter((p) => p.cat === state.photoFilter);
    $("#photoGrid").innerHTML = filtered
      .map(
        (p) => `
        <figure class="photo-tile" style="margin:0" data-open-photo="${esc(p.id)}">
          <img src="${esc(p.src)}" alt="${esc(p.title[state.lang])}" loading="lazy" />
          <figcaption class="photo-overlay">
            <strong>${esc(p.title[state.lang])}</strong>
            <span>${esc(p.caption[state.lang])}</span>
          </figcaption>
        </figure>
      `
      )
      .join("");
  }

  function renderVideos() {
    const grid = $("#customVideoGrid");
    if (!grid) return;
    const L = state.lang;
    const pick = (o) => (o && typeof o === "object" ? o[L] || o.ar || "" : o || "");
    const seen = new Set();
    const list = (DATA.videos || []).filter((v) => {
      const id = String(v.youtubeId || "").trim();
      if (!/^[\w-]{11}$/.test(id) || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    grid.innerHTML = list
      .map((v) => {
        const id = esc(String(v.youtubeId).trim());
        const title = pick(v.title);
        const short = pick(v.title).split(" — ")[0];
        return `
        <article class="vid-card" tabindex="0" role="button"
          data-youtube-id="${id}" data-title="${esc(title)}" data-category="${esc(pick(v.category))}"
          data-client="${esc(pick(v.client))}" data-role="${esc(pick(v.role))}">
          <div class="vid-thumb-wrap">
            <img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="${esc(title)}" loading="lazy" />
            <span class="vid-badge">${esc(pick(v.category))}</span>
            <button class="vid-play-btn" type="button" tabindex="-1" aria-label="${esc(title)}">
              <svg viewBox="0 0 24 24" fill="currentColor" width="26" height="26"><path d="M8 5v14l11-7z"/></svg>
            </button>
          </div>
          <div class="vid-card-body">
            <h4>${esc(short)}</h4>
            <p>${esc(pick(v.subtitle))}</p>
          </div>
        </article>`;
      })
      .join("");
    const counter = $("#videoCounter");
    if (counter) counter.textContent = `1 / ${list.length}`;
  }

  // 6. Interactive Social Media Analytics Lab & SVG Chart
  function renderAnalytics() {
    const mode = state.analyticsMode;
    let cards = [];
    if (mode === "before") {
      cards = DATA.analytics.before.metrics;
    } else if (mode === "after") {
      cards = DATA.analytics.after.metrics;
    } else {
      // Side-by-side comparison cards
      cards = [
        {
          label: { ar: "المشاهدات (قبل ← بعد)", en: "Views (Before → After)" },
          val: "1.4M → 14.6M",
          exact: "1,421,109 → 14,567,872",
          delta: "+323.0% / 10x",
          status: "up"
        },
        {
          label: { ar: "مشاهدات 3 ثوانٍ", en: "3-Second Views" },
          val: "0 → 4.70M",
          exact: "4,704,987 organic",
          delta: "+976.5%",
          status: "up"
        },
        {
          label: { ar: "التفاعلات مع المحتوى", en: "Interactions" },
          val: "359K → 361K+",
          exact: "-93.6% drop → +740% surge",
          delta: "+740%",
          status: "up"
        },
        {
          label: { ar: "وقت المشاهدة", en: "Watch Time" },
          val: "0s → 1,714d",
          exact: "1,714 days 21 hours",
          delta: "+342%",
          status: "up"
        },
        {
          label: { ar: "الإنفاق الإعلاني", en: "Paid Ad Spend" },
          val: "0% Paid",
          exact: "100% Organic Reach",
          delta: "Pure Strategy",
          status: "neutral"
        }
      ];
    }

    $("#analyticsKpis").innerHTML = cards
      .map(
        (m) => `
        <div class="kpi-card">
          <span class="kpi-label">${esc(m.label[state.lang])}</span>
          <strong class="kpi-val" dir="ltr">${esc(m.val)}</strong>
          <span class="kpi-sub" dir="ltr">${esc(m.exact)}</span>
          <span class="kpi-delta ${esc(m.status)}" dir="ltr">${esc(m.delta)}</span>
        </div>
      `
      )
      .join("");

    renderAnalyticsSvg();
  }

  function renderAnalyticsSvg() {
    const wrap = $("#chartContainer");
    const width = 920;
    const height = 280;
    const padL = 52;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxY = 800;

    const after = DATA.analytics.after.series;
    const before = DATA.analytics.before.series;
    const labels = DATA.analytics.axisDates[state.lang];
    const n = after.length;

    const ptX = (i) => padL + (i / (n - 1)) * plotW;
    const ptY = (val) => padT + plotH - (val / maxY) * plotH;

    const toPath = (arr) =>
      arr.map((v, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(v).toFixed(1)}`).join(" ");

    const areaAfter = `${toPath(after)} L ${ptX(n - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${ptX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    const afterColor = state.theme === "light" ? "#0891b2" : "#22d3ee";
    const gridStroke = state.theme === "light" ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.08)";
    const dotStroke = state.theme === "light" ? "#ffffff" : "#07080b";

    const gridLines = [0, 200, 400, 600, 800]
      .map((val) => {
        const y = ptY(val).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="${gridStroke}" stroke-dasharray="4 4" />
          <text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="#6f7687" font-size="11" font-family="JetBrains Mono">${val}K</text>
        `;
      })
      .join("");

    const xTicks = labels
      .map((lbl, i) => {
        if (i % 3 !== 0 && i !== n - 1) return "";
        return `<text x="${ptX(i).toFixed(1)}" y="${height - 10}" text-anchor="middle" fill="#6f7687" font-size="11">${esc(lbl)}</text>`;
      })
      .join("");

    const showBefore = state.analyticsMode === "compare" || state.analyticsMode === "before";
    const showAfter = state.analyticsMode === "compare" || state.analyticsMode === "after";

    const interactiveDots = after
      .map((v, i) => {
        const bx = ptX(i).toFixed(1);
        const ay = ptY(v).toFixed(1);
        const by = ptY(before[i]).toFixed(1);
        return `
          <g class="chart-hover-col" data-pt-idx="${i}" style="cursor:pointer">
            <rect x="${Number(bx) - 18}" y="${padT}" width="36" height="${plotH}" fill="transparent" />
            ${showAfter ? `<circle cx="${bx}" cy="${ay}" r="4.5" fill="${afterColor}" stroke="${dotStroke}" stroke-width="2" />` : ""}
            ${showBefore ? `<circle cx="${bx}" cy="${by}" r="3.5" fill="#64748b" stroke="${dotStroke}" stroke-width="1.5" />` : ""}
          </g>
        `;
      })
      .join("");

    wrap.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Meta Organic Growth Comparison">
        <defs>
          <linearGradient id="afterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${afterColor}" stop-opacity="0.32" />
            <stop offset="100%" stop-color="${afterColor}" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridLines}
        ${xTicks}
        ${showAfter ? `<path d="${areaAfter}" fill="url(#afterGrad)" />` : ""}
        ${showBefore ? `<path d="${toPath(before)}" fill="none" stroke="#64748b" stroke-width="2.2" stroke-dasharray="5 4" />` : ""}
        ${showAfter ? `<path d="${toPath(after)}" fill="none" stroke="${afterColor}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />` : ""}
        ${interactiveDots}
      </svg>
    `;
  }

  // 7. Training & Partners
  function renderTraining() {
    $("#trainingGrid").innerHTML = DATA.training
      .map(
        (tItem) => `
        <figure class="training-card" style="margin:0" data-open-training="${esc(tItem.id)}">
          <img src="${esc(tItem.src)}" alt="${esc(tItem.title[state.lang])}" loading="lazy" />
          <figcaption class="training-caption">${esc(tItem.title[state.lang])}</figcaption>
        </figure>
      `
      )
      .join("");
  }

  function renderPartners() {
    $("#partnersGrid").innerHTML = DATA.partners
      .map(
        (p) => `
        <div class="partner-card">
          <img src="${esc(p.src)}" alt="${esc(p.name[state.lang])}" loading="lazy" />
          <div>
            <div class="partner-name">${esc(p.name[state.lang])}</div>
            <div class="partner-cat">${esc(p.cat[state.lang])}</div>
          </div>
        </div>
      `
      )
      .join("");
  }

  // 8. Interactive Project Brief Builder
  function renderInquiryForm() {
    $("#serviceChips").innerHTML = DATA.inquiryServices
      .map(
        (s) => `
        <button type="button" class="service-chip ${state.selectedServices.has(s.id) ? "selected" : ""}" data-service-id="${esc(s.id)}">
          ${esc(s[state.lang])}
        </button>
      `
      )
      .join("");

    const select = $("#timelineSelect");
    const prevVal = select.value;
    select.innerHTML = DATA.timelines
      .map((tl) => `<option value="${esc(tl.id)}">${esc(tl[state.lang])}</option>`)
      .join("");
    if (prevVal) select.value = prevVal;

    updateBriefPreview();
  }

  function updateBriefPreview() {
    const clientName = ($("#clientNameInput").value || "").trim();
    const notes = ($("#projectNotesInput").value || "").trim();
    const tlId = $("#timelineSelect").value || DATA.timelines[0].id;
    const tlObj = DATA.timelines.find((x) => x.id === tlId) || DATA.timelines[0];
    const selectedLabels = DATA.inquiryServices
      .filter((s) => state.selectedServices.has(s.id))
      .map((s) => s[state.lang]);

    const servicesText =
      selectedLabels.length > 0
        ? selectedLabels.join(" + ")
        : state.lang === "ar"
        ? "استشارة إبداعية عامة"
        : "General Creative Consultation";

    const msg =
      state.lang === "ar"
        ? `مرحباً عبد الرحمن حامد،\nأتواصل معك${clientName ? ` باسم (${clientName})` : ""} لطلب خدمة:\n• الخدمات: ${servicesText}\n• الإطار الزمني: ${tlObj.ar}${notes ? `\n• التفاصيل: ${notes}` : ""}`
        : `Hello Abdulrahman Hamid,\nI am reaching out${clientName ? ` from (${clientName})` : ""} regarding:\n• Services: ${servicesText}\n• Timeline: ${tlObj.en}${notes ? `\n• Notes: ${notes}` : ""}`;

    $("#briefPreviewText").textContent = msg;

    const encoded = encodeURIComponent(msg);
    $("#whatsappSendBtn").href = `https://wa.me/${DATA.profile.whatsappNumber}?text=${encoded}`;
    const subject = encodeURIComponent(state.lang === "ar" ? "طلب مشروع إبداعي جديد" : "New Creative Project Inquiry");
    $("#emailSendBtn").href = `mailto:${DATA.profile.email}?subject=${subject}&body=${encoded}`;
  }

  // Lightbox Modal Engine
  function openLightbox(items, startIndex = 0) {
    state.lightboxItems = items;
    state.lightboxIndex = startIndex;
    renderLightboxSlide();
    const modal = $("#lightboxModal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    const modal = $("#lightboxModal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function renderLightboxSlide() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item) return;
    $("#modalBadge").textContent = item.badge || "";
    $("#modalTitle").textContent = item.title || "";
    $("#modalImage").src = item.src;
    $("#modalImage").alt = item.title || "";

    const mediaWrap = $("#modalMediaWrap");
    mediaWrap.classList.remove("light-canvas");

    const infoPane = $("#modalInfoPane");
    infoPane.innerHTML = `
      <p>${esc(item.desc || "")}</p>
      ${
        item.isLogo
          ? `<button type="button" class="btn btn-outline btn-sm" id="toggleLogoBgBtn">${
              state.lang === "ar" ? "تبديل خلفية المعاينة (داكن / فاتح)" : "Toggle Canvas (Dark / Light)"
            }</button>`
          : ""
      }
      <div style="margin-top:auto;padding-top:1rem;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;font-size:0.78rem;color:var(--text-soft)">
        <span>${state.lightboxIndex + 1} / ${state.lightboxItems.length}</span>
        <span>@abdorhmnhamid</span>
      </div>
    `;

    const multi = state.lightboxItems.length > 1;
    $("#modalPrevBtn").style.display = multi ? "grid" : "none";
    $("#modalNextBtn").style.display = multi ? "grid" : "none";
  }

  function stepLightbox(dir) {
    if (state.lightboxItems.length <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + dir + state.lightboxItems.length) % state.lightboxItems.length;
    renderLightboxSlide();
  }

  // Global Event Delegation
  function bindEvents() {
    // Scroll Progress & Header blur
    window.addEventListener("scroll", () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      $("#scrollProgress").style.width = `${pct.toFixed(1)}%`;
      $("#siteHeader").classList.toggle("scrolled", h.scrollTop > 30);
    }, { passive: true });

    // Subtle pointer glow tracking
    window.addEventListener("pointermove", (e) => {
      const glow = $("#ambientGlow");
      if (glow) {
        glow.style.left = `${e.clientX}px`;
        glow.style.top = `${e.clientY}px`;
      }
    }, { passive: true });

    // Theme Switcher (Day / Night)
    $("#themeToggle").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
    });

    // Language Switcher
    $("#langToggle").addEventListener("click", () => {
      state.lang = state.lang === "ar" ? "en" : "ar";
      applyLanguage();
    });

    // Mobile Menu
    const mobileBtn = $("#mobileMenuBtn");
    const mobileDrawer = $("#mobileDrawer");
    mobileBtn.addEventListener("click", () => {
      const open = !mobileDrawer.classList.contains("open");
      mobileDrawer.classList.toggle("open", open);
      mobileDrawer.setAttribute("aria-hidden", String(!open));
      mobileBtn.setAttribute("aria-expanded", String(open));
    });
    mobileDrawer.addEventListener("click", (e) => {
      if (e.target.matches(".mobile-nav-link") || e.target === mobileDrawer) {
        mobileDrawer.classList.remove("open");
        mobileDrawer.setAttribute("aria-hidden", "true");
        mobileBtn.setAttribute("aria-expanded", "false");
      }
    });

    // Smooth jump to inquiry builder
    ["#openInquiryHeader", "#openInquiryHero"].forEach((sel) => {
      const btn = $(sel);
      if (btn) {
        btn.addEventListener("click", () => {
          $("#contact").scrollIntoView({ behavior: "smooth" });
          setTimeout(() => $("#clientNameInput").focus(), 550);
        });
      }
    });

    // Toolkit tabs
    $$("[data-toolkit-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-toolkit-tab]").forEach((b) => b.classList.remove("active"));
        $$(".toolkit-panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        $(`#panel-${btn.dataset.toolkitTab}`).classList.add("active");
      });
    });

    // Analytics mode buttons
    $$("[data-analytics-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-analytics-mode]").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.analyticsMode = btn.dataset.analyticsMode;
        renderAnalytics();
      });
    });

    // Raw Meta screenshots toggle
    $("#toggleRawProofBtn").addEventListener("click", () => {
      state.showRawProof = !state.showRawProof;
      $("#rawProofPanel").hidden = !state.showRawProof;
      $("#toggleRawProofBtn span").textContent = state.showRawProof ? t("analytics.hideProof") : t("analytics.showProof");
    });

    // Chart Hover Tooltip
    $("#chartContainer").addEventListener("pointermove", (e) => {
      const col = e.target.closest(".chart-hover-col");
      const tooltip = $("#chartTooltip");
      if (!col) {
        tooltip.classList.remove("visible");
        return;
      }
      const i = Number(col.dataset.ptIdx);
      const afterVal = DATA.analytics.after.series[i];
      const beforeVal = DATA.analytics.before.series[i];
      const lbl = DATA.analytics.axisDates[state.lang][i];
      tooltip.innerHTML = `
        <strong>${esc(lbl)}</strong><br/>
        <span style="color:#22d3ee">${state.lang === "ar" ? "بعد الاستلام" : "After"}: ${afterVal}K</span><br/>
        <span style="color:#94a3b8">${state.lang === "ar" ? "قبل الاستلام" : "Before"}: ${beforeVal}K</span>
      `;
      const stageRect = $(".chart-stage").getBoundingClientRect();
      tooltip.style.left = `${Math.min(Math.max(e.clientX - stageRect.left + 12, 10), stageRect.width - 150)}px`;
      tooltip.style.top = `${Math.max(e.clientY - stageRect.top - 56, 8)}px`;
      tooltip.classList.add("visible");
    });
    $("#chartContainer").addEventListener("pointerleave", () => {
      $("#chartTooltip").classList.remove("visible");
    });

    // Form inputs live update
    ["#clientNameInput", "#projectNotesInput"].forEach((sel) => {
      $(sel).addEventListener("input", updateBriefPreview);
    });
    $("#timelineSelect").addEventListener("change", updateBriefPreview);
    $("#copyBriefBtn").addEventListener("click", () => copyText($("#briefPreviewText").textContent));

    // Unified Click Delegation
    document.addEventListener("click", (e) => {
      const copyTarget = e.target.closest("[data-copy]");
      if (copyTarget) {
        copyText(copyTarget.dataset.copy);
        return;
      }

      const brandBtn = e.target.closest("[data-brand-idx]");
      if (brandBtn) {
        state.brandIndex = Number(brandBtn.dataset.brandIdx);
        renderBrandStudio();
        return;
      }

      const mockupTile = e.target.closest("[data-open-brand-mockup]");
      if (mockupTile) {
        const brand = DATA.brands[state.brandIndex];
        const items = brand.mockups.map((m) => ({
          src: m.src,
          badge: brand.name[state.lang],
          title: m.label[state.lang],
          desc: brand.desc[state.lang]
        }));
        openLightbox(items, Number(mockupTile.dataset.openBrandMockup));
        return;
      }

      const logoFilterBtn = e.target.closest("[data-logo-filter]");
      if (logoFilterBtn) {
        state.logoFilter = logoFilterBtn.dataset.logoFilter;
        renderLogoFilters();
        renderLogos();
        return;
      }

      const logoCard = e.target.closest("[data-open-logo]");
      if (logoCard) {
        const list = state.logoFilter === "all" ? DATA.logos : DATA.logos.filter((l) => l.cat === state.logoFilter);
        const idx = list.findIndex((l) => l.id === logoCard.dataset.openLogo);
        openLightbox(
          list.map((l) => ({
            src: l.src,
            badge: state.lang === "ar" ? "تصميم شعار" : "Logo Craft",
            title: l.name[state.lang],
            desc: l.brief[state.lang],
            isLogo: true
          })),
          Math.max(idx, 0)
        );
        return;
      }

      const campFilterBtn = e.target.closest("[data-campaign-filter]");
      if (campFilterBtn) {
        state.campaignFilter = campFilterBtn.dataset.campaignFilter;
        renderCampaignFilters();
        renderCampaigns();
        return;
      }

      const campCard = e.target.closest("[data-open-campaign]");
      if (campCard) {
        const list = state.campaignFilter === "all" ? DATA.campaigns : DATA.campaigns.filter((c) => c.client === state.campaignFilter);
        const idx = list.findIndex((c) => c.id === campCard.dataset.openCampaign);
        openLightbox(
          list.map((c) => ({
            src: c.src,
            badge: c.clientLabel[state.lang],
            title: c.title[state.lang],
            desc: c.desc[state.lang]
          })),
          Math.max(idx, 0)
        );
        return;
      }

      const photoFilterBtn = e.target.closest("[data-photo-filter]");
      if (photoFilterBtn) {
        state.photoFilter = photoFilterBtn.dataset.photoFilter;
        renderPhotoFilters();
        renderPhotos();
        return;
      }

      const photoCard = e.target.closest("[data-open-photo]");
      if (photoCard) {
        const list = state.photoFilter === "all" ? DATA.photos : DATA.photos.filter((p) => p.cat === state.photoFilter);
        const idx = list.findIndex((p) => p.id === photoCard.dataset.openPhoto);
        openLightbox(
          list.map((p) => ({
            src: p.src,
            badge: state.lang === "ar" ? "توثيق ميداني" : "Documentation",
            title: p.title[state.lang],
            desc: p.caption[state.lang]
          })),
          Math.max(idx, 0)
        );
        return;
      }

      const videoCard = e.target.closest("[data-open-video]");
      if (videoCard) {
        const idx = DATA.videos.findIndex((v) => v.id === videoCard.dataset.openVideo);
        openLightbox(
          DATA.videos.map((v) => ({
            src: v.src,
            badge: v.client[state.lang],
            title: v.title[state.lang],
            desc: `${v.role[state.lang]} — ${v.desc[state.lang]}`
          })),
          Math.max(idx, 0)
        );
        return;
      }

      const trainCard = e.target.closest("[data-open-training]");
      if (trainCard) {
        const idx = DATA.training.findIndex((x) => x.id === trainCard.dataset.openTraining);
        openLightbox(
          DATA.training.map((x) => ({
            src: x.src,
            badge: state.lang === "ar" ? "التدريب والتيسير" : "Training & Workshops",
            title: x.title[state.lang],
            desc: t("training.desc")
          })),
          Math.max(idx, 0)
        );
        return;
      }

      const rawProof = e.target.closest("[data-lightbox-src]");
      if (rawProof) {
        openLightbox([
          { src: "assets/analytics-before.png", badge: "Meta Analytics", title: t("analytics.proofBefore"), desc: t("analytics.desc") },
          { src: "assets/analytics-after.png", badge: "Meta Analytics", title: t("analytics.proofAfter"), desc: t("analytics.desc") }
        ], rawProof.dataset.lightboxSrc.includes("after") ? 1 : 0);
        return;
      }

      const srvChip = e.target.closest("[data-service-id]");
      if (srvChip) {
        const id = srvChip.dataset.serviceId;
        if (state.selectedServices.has(id)) state.selectedServices.delete(id);
        else state.selectedServices.add(id);
        renderInquiryForm();
        return;
      }

      if (e.target.id === "toggleLogoBgBtn") {
        $("#modalMediaWrap").classList.toggle("light-canvas");
      }
    });

    // Modal controls
    $("#modalCloseBtn").addEventListener("click", closeLightbox);
    $("#modalPrevBtn").addEventListener("click", () => stepLightbox(-1));
    $("#modalNextBtn").addEventListener("click", () => stepLightbox(1));
    $("#lightboxModal").addEventListener("click", (e) => {
      if (e.target === $("#lightboxModal")) closeLightbox();
    });

    document.addEventListener("keydown", (e) => {
      if (!$("#lightboxModal").classList.contains("open")) return;
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepLightbox(state.lang === "ar" ? 1 : -1);
      else if (e.key === "ArrowRight") stepLightbox(state.lang === "ar" ? -1 : 1);
    });
    // Cross-tab live sync from Control Panel (admin.html)
    window.addEventListener("storage", (e) => {
      if (e.key === CMS_KEY) {
        try {
          if (e.newValue) {
            DATA = JSON.parse(e.newValue);
          } else {
            DATA = window.PORTFOLIO_DATA;
          }
          applyTheme();
          applyLanguage();
        } catch (_) {}
      }
    });
  }

  // Reveal Observer
  function initReveal() {
    const els = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
  }

  // Live data: يقرأ آخر نسخة منشورة من GitHub مباشرة بدون انتظار كاش GitHub Pages
  // اسم المستودع يُستنتج من رابط github.io، ومع دومين خاص يُكتب في:
  // <meta name="live-data-repo" content="username/repo">
  function liveRepo() {
    const meta = $('meta[name="live-data-repo"]');
    if (meta && meta.content.trim()) return meta.content.trim();
    const m = location.hostname.match(/^([\w-]+)\.github\.io$/i);
    if (!m) return null;
    const first = location.pathname.split("/")[1] || "";
    return `${m[1]}/${first && !first.includes(".") ? first : location.hostname}`;
  }

  function initLiveData() {
    const repo = liveRepo();
    if (!repo || /[?&]preview=1/.test(location.search)) return;

    // صورة رُفعت للتو ولم تصل إلى GitHub Pages بعد: اعرضها من المستودع مباشرة
    document.addEventListener("error", (e) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || img.dataset.rawTried) return;
      const src = img.getAttribute("src") || "";
      if (!src.startsWith("assets/uploads/")) return;
      img.dataset.rawTried = "1";
      img.src = `https://raw.githubusercontent.com/${repo}/HEAD/${src}`;
    }, true);

    let last = JSON.stringify(DATA);
    let lastCheck = 0;
    async function refresh() {
      if (document.hidden || Date.now() - lastCheck < 30000) return;
      lastCheck = Date.now();
      const previous = DATA;
      try {
        const res = await fetch(`https://api.github.com/repos/${repo}/contents/data.js?_=${Date.now()}`, {
          cache: "no-store",
          headers: { Accept: "application/vnd.github.raw+json" }
        });
        if (!res.ok) return; // تبقى نسخة data.js العادية ظاهرة
        const txt = await res.text();
        const next = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
        if (!next || !next.profile || !next.i18n) return;
        const json = JSON.stringify(next);
        if (json === last) return;
        DATA = next;
        if (state.brandIndex >= DATA.brands.length) state.brandIndex = 0;
        applyTheme();
        applyLanguage();
        last = json;
      } catch (_) {
        if (DATA !== previous) {
          DATA = previous;
          applyTheme();
          applyLanguage();
        }
      }
    }
    refresh();
    // GitHub يسمح بـ 60 طلباً في الساعة لكل زائر
    setInterval(refresh, 120000);
    document.addEventListener("visibilitychange", refresh);
  }

  // Init
  bindEvents();
  applyTheme();
  applyLanguage();
  startRoleRotator();
  initReveal();
  initLiveData();
})();
