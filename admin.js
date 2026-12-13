(() => {
  const CMS_KEY = "abdo_cms_data_v1";
  const GH_CFG_KEY = "abdo_gh_publish_cfg";
  const clone = (obj) => JSON.parse(JSON.stringify(obj));

  let cmsData = (() => {
    try {
      const saved = localStorage.getItem(CMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.profile && parsed.i18n) return parsed;
      }
    } catch (_) {}
    return clone(window.PORTFOLIO_DATA);
  })();

  if (!cmsData.design) cmsData.design = clone(window.PORTFOLIO_DATA.design);

  const adminState = {
    lang: "ar",
    tab: "hero",
    uploadCallback: null
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const UI_I18N = {
    ar: {
      brandTitle: "لوحة إدارة الموقع",
      tabHero: "الهيرو والبيانات الأساسية",
      tabDesign: "الخطوط والألوان والمظهر",
      tabAbout: "النبذة والمهارات والأدوات",
      tabBranding: "الهويات والشعارات",
      tabCampaigns: "الحملات والبوسترات",
      tabMedia: "التصوير والفيديو والتدريب",
      tabAnalytics: "الإحصائيات والشركاء",
      tabPublish: "النشر لـ GitHub والنسخ",
      openSite: "معاينة الموقع الحي ↗",
      statusSaved: "التعديلات تُحفظ للمعاينة الفورية — صدّر data.js عند الرفع على GitHub",
      btnSaveLive: "حفظ للمعاينة",
      btnExportJs: "تصدير data.js لـ GitHub ⬇",
      savedMsg: "تم الحفظ للمعاينة الفورية! افتح أو حدّث الموقع لرؤية النتيجة.",
      exportedMsg: "تم تحميل data.js المحدّث — ارفعه إلى مستودع GitHub.",
      uploadDone: "تم رفع الصورة وضغطها بنجاح!",
      confirmDelete: "هل أنت متأكد من حذف هذا العنصر؟",
      confirmReset: "سيتم استعادة جميع بيانات الموقع الأصلية وحذف تعديلات المتصفح الحالية. متابعة؟"
    },
    en: {
      brandTitle: "Portfolio Admin CMS",
      tabHero: "Hero & Profile Info",
      tabDesign: "Fonts, Colors & Theme",
      tabAbout: "About, Tools & Skills",
      tabBranding: "Brands & Logos",
      tabCampaigns: "Campaigns & Posters",
      tabMedia: "Photos, Video & Training",
      tabAnalytics: "Analytics & Partners",
      tabPublish: "GitHub Publish & Backup",
      openSite: "Preview Live Site ↗",
      statusSaved: "Changes save instantly for local preview — Export data.js for GitHub",
      btnSaveLive: "Save Preview",
      btnExportJs: "Export data.js for GitHub ⬇",
      savedMsg: "Saved for live preview! Refresh or open the site tab.",
      exportedMsg: "Downloaded updated data.js — commit it to your GitHub repo.",
      uploadDone: "Image uploaded and optimized!",
      confirmDelete: "Delete this item?",
      confirmReset: "Restore original factory portfolio data and clear browser edits?"
    }
  };

  function L(ar, en) {
    return adminState.lang === "ar" ? ar : en;
  }

  function showToast(msg) {
    const el = $("#adminToast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function saveToLocal(silent = false) {
    try {
      localStorage.setItem(CMS_KEY, JSON.stringify(cmsData));
      if (!silent) showToast(UI_I18N[adminState.lang].savedMsg);
    } catch (err) {
      showToast("Storage limit reached — please export data.js!");
    }
  }

  function generateDataJsString() {
    return `window.PORTFOLIO_DATA = ${JSON.stringify(cmsData, null, 2)};\n`;
  }

  function downloadFile(filename, content, mime = "application/javascript;charset=utf-8") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // Image optimizer for instant device uploads -> Data URL
  function handleImageUpload(file, isLogo = false, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = isLogo ? 600 : 1280;
        let w = img.width;
        let h = img.height;
        if (w > maxW) {
          h = Math.round((h * maxW) / w);
          w = maxW;
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        const isPng = isLogo && file.type === "image/png";
        const out = isPng ? canvas.toDataURL("image/png") : canvas.toDataURL("image/jpeg", 0.85);
        cb(out);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function triggerUpload(isLogo, cb) {
    const input = $("#hiddenUploadInput");
    adminState.uploadCallback = (file) => {
      handleImageUpload(file, isLogo, (dataUrl) => {
        cb(dataUrl);
        saveToLocal(true);
        showToast(UI_I18N[adminState.lang].uploadDone);
        renderTab();
      });
    };
    input.value = "";
    input.click();
  }

  function applyAdminLang() {
    const isAr = adminState.lang === "ar";
    document.documentElement.lang = isAr ? "ar" : "en";
    document.documentElement.dir = isAr ? "rtl" : "ltr";
    const dict = UI_I18N[adminState.lang];
    $$("[data-admin-i18n]").forEach((el) => {
      const k = el.dataset.adminI18n;
      if (dict[k]) el.textContent = dict[k];
    });
    const activeTabBtn = $(`.side-tab[data-tab="${adminState.tab}"] em`);
    if (activeTabBtn) $("#topbarTitle").textContent = activeTabBtn.textContent;
    renderTab();
  }

  // Renderers per Tab
  function renderTab() {
    const root = $("#adminContent");
    const t = adminState.tab;
    if (t === "hero") root.innerHTML = renderHeroTab();
    else if (t === "design") root.innerHTML = renderDesignTab();
    else if (t === "about") root.innerHTML = renderAboutTab();
    else if (t === "branding") root.innerHTML = renderBrandingTab();
    else if (t === "campaigns") root.innerHTML = renderCampaignsTab();
    else if (t === "media") root.innerHTML = renderMediaTab();
    else if (t === "analytics") root.innerHTML = renderAnalyticsTab();
    else if (t === "publish") root.innerHTML = renderPublishTab();

    bindTabInputs();
  }

  // TAB 1: HERO & PROFILE
  function renderHeroTab() {
    const p = cmsData.profile;
    const ar = cmsData.i18n.ar;
    const en = cmsData.i18n.en;
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("البيانات الشخصية والتواصل", "Identity & Contact Details")}</h2>
            <p>${L("أي تعديل هنا ينعكس فوراً في الهيدر، الهيرو، والتواصل السريع.", "Updates header, hero chips, contact card, and WhatsApp links.")}</p>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field"><label>${L("الاسم بالعربية", "Arabic Name")}</label><input class="input" data-path="i18n.ar['nav.brand']" value="${esc(ar['nav.brand'])}" /></div>
          <div class="field"><label>${L("الاسم بالإنجليزية", "English Name")}</label><input class="input" data-path="i18n.en['nav.brand']" value="${esc(en['nav.brand'])}" /></div>
          <div class="field"><label>${L("المُعرّف (@Handle)", "@Handle")}</label><input class="input" dir="ltr" data-path="profile.handle" value="${esc(p.handle)}" /></div>
          <div class="field"><label>${L("البريد الإلكتروني", "Email")}</label><input class="input" dir="ltr" data-path="profile.email" value="${esc(p.email)}" /></div>
          <div class="field"><label>${L("رقم الهاتف للعرض", "Display Phone")}</label><input class="input" dir="ltr" data-path="profile.phone" value="${esc(p.phone)}" /></div>
          <div class="field"><label>${L("رقم واتساب (أرقام فقط مع الرمز)", "WhatsApp Digits Only")}</label><input class="input" dir="ltr" data-path="profile.whatsappNumber" value="${esc(p.whatsappNumber)}" /></div>
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("نصوص الواجهة الرئيسية (Hero)", "Hero Section Headlines")}</h2>
            <p>${L("تحكم في العناوين الرئيسية والنبذة والنص المتحرك باللغتين.", "Edit main headings, rotating specialties, and subtitles in Arabic & English.")}</p>
          </div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label>${L("شارة التوفر (عربي)", "Availability (AR)")}</label><input class="input" data-path="i18n.ar['hero.availability']" value="${esc(ar['hero.availability'])}" /></div>
          <div class="field"><label>${L("شارة التوفر (إنجليزي)", "Availability (EN)")}</label><input class="input" dir="ltr" data-path="i18n.en['hero.availability']" value="${esc(en['hero.availability'])}" /></div>
          <div class="field"><label>${L("السطر الترحيبي (عربي)", "Hero Kicker (AR)")}</label><input class="input" data-path="i18n.ar['hero.kicker']" value="${esc(ar['hero.kicker'])}" /></div>
          <div class="field"><label>${L("السطر الترحيبي (إنجليزي)", "Hero Kicker (EN)")}</label><input class="input" dir="ltr" data-path="i18n.en['hero.kicker']" value="${esc(en['hero.kicker'])}" /></div>
          <div class="field"><label>${L("العنوان الأول الرئيسي (عربي)", "Main Title (AR)")}</label><input class="input" data-path="i18n.ar['hero.titleMain']" value="${esc(ar['hero.titleMain'])}" /></div>
          <div class="field"><label>${L("العنوان الأول الرئيسي (إنجليزي)", "Main Title (EN)")}</label><input class="input" dir="ltr" data-path="i18n.en['hero.titleMain']" value="${esc(en['hero.titleMain'])}" /></div>
          <div class="field"><label>${L("الأدوار المتحركة عربي (سطر لكل دور)", "Rotating Roles AR (1 per line)")}</label><textarea class="textarea" rows="4" data-lines="profile.roles.ar">${esc(p.roles.ar.join('\n'))}</textarea></div>
          <div class="field"><label>${L("الأدوار المتحركة إنجليزي (سطر لكل دور)", "Rotating Roles EN (1 per line)")}</label><textarea class="textarea" dir="ltr" rows="4" data-lines="profile.roles.en">${esc(p.roles.en.join('\n'))}</textarea></div>
          <div class="field"><label>${L("النص التمهيدي (عربي)", "Subtitle (AR)")}</label><textarea class="textarea" rows="3" data-path="i18n.ar['hero.subtitle']">${esc(ar['hero.subtitle'])}</textarea></div>
          <div class="field"><label>${L("النص التمهيدي (إنجليزي)", "Subtitle (EN)")}</label><textarea class="textarea" dir="ltr" rows="3" data-path="i18n.en['hero.subtitle']">${esc(en['hero.subtitle'])}</textarea></div>
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("الصور الشخصية", "Studio Portraits")}</h2>
            <p>${L("ارفع صورة جديدة من جهازك أو عدّل المسار.", "Upload a new photo from your device or edit path.")}</p>
          </div>
        </div>
        <div class="item-grid">
          <div class="media-item-card">
            <strong>${L("الصورة الرئيسية (Hero)", "Hero Portrait")}</strong>
            <div class="media-thumb-box"><img src="${esc(p.heroPortrait)}" alt="Hero" /></div>
            <div class="upload-row">
              <input class="input" dir="ltr" data-path="profile.heroPortrait" value="${esc(p.heroPortrait)}" />
              <button type="button" class="btn btn-primary btn-xs" data-upload-target="profile.heroPortrait">${L("رفع صورة", "Upload")}</button>
            </div>
          </div>
          <div class="media-item-card">
            <strong>${L("الصورة الختامية (تواصل معي)", "Closing Portrait")}</strong>
            <div class="media-thumb-box"><img src="${esc(p.closingPortrait)}" alt="Closing" /></div>
            <div class="upload-row">
              <input class="input" dir="ltr" data-path="profile.closingPortrait" value="${esc(p.closingPortrait)}" />
              <button type="button" class="btn btn-primary btn-xs" data-upload-target="profile.closingPortrait">${L("رفع صورة", "Upload")}</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // TAB 2: DESIGN, FONTS & COLORS
  function renderDesignTab() {
    const d = cmsData.design;
    const arFonts = ["Cairo", "Tajawal", "IBM Plex Sans Arabic", "Almarai"];
    const enDisplayFonts = ["Montserrat", "Plus Jakarta Sans", "Outfit", "Space Grotesk", "Sora"];
    const enBodyFonts = ["Plus Jakarta Sans", "Inter", "Outfit"];

    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("إعدادات الخطوط الاحترافية", "Typography Studio")}</h2>
            <p>${L("اختر الخطوط العربية والإنجليزية وشاهد المعاينة مباشرة قبل الحفظ.", "Pick Arabic & English fonts with instant live typography preview.")}</p>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label>${L("الخط العربي الرئيسي", "Arabic Font")}</label>
            <select class="select" data-path="design.arFont">
              ${arFonts.map((f) => `<option value="${f}" ${d.arFont === f ? "selected" : ""}>${f}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>${L("خط العناوين الإنجليزية (Hero / Sections)", "English Display Heading Font")}</label>
            <select class="select" data-path="design.enDisplayFont">
              ${enDisplayFonts.map((f) => `<option value="${f}" ${d.enDisplayFont === f ? "selected" : ""}>${f}</option>`).join("")}
            </select>
          </div>
          <div class="field">
            <label>${L("خط النصوص الإنجليزية", "English Body Font")}</label>
            <select class="select" data-path="design.enBodyFont">
              ${enBodyFonts.map((f) => `<option value="${f}" ${d.enBodyFont === f ? "selected" : ""}>${f}</option>`).join("")}
            </select>
          </div>
        </div>

        <div class="form-grid-3" style="margin-top:1rem">
          <div class="field">
            <label>${L("المسافة أسفل العنوان الرئيسي", "Gap Below Main Title")}: <strong dir="ltr">${d.heroGapRem}rem</strong></label>
            <input type="range" min="0.5" max="2.4" step="0.05" data-number-path="design.heroGapRem" value="${d.heroGapRem}" />
          </div>
          <div class="field">
            <label>${L("اللون الأساسي (الوضع الليلي)", "Accent Color (Dark Mode)")}</label>
            <div class="color-row">
              <input type="color" class="color-input" data-path="design.accentDark" value="${esc(d.accentDark)}" />
              <input class="input" dir="ltr" data-path="design.accentDark" value="${esc(d.accentDark)}" />
            </div>
          </div>
          <div class="field">
            <label>${L("اللون الأساسي (الوضع النهاري)", "Accent Color (Light Mode)")}</label>
            <div class="color-row">
              <input type="color" class="color-input" data-path="design.accentLight" value="${esc(d.accentLight)}" />
              <input class="input" dir="ltr" data-path="design.accentLight" value="${esc(d.accentLight)}" />
            </div>
          </div>
        </div>

        <div class="field" style="margin-top:1rem;max-width:300px">
          <label>${L("المظهر الافتراضي عند فتح الموقع", "Default Theme Mode")}</label>
          <select class="select" data-path="design.defaultTheme">
            <option value="dark" ${d.defaultTheme === "dark" ? "selected" : ""}>${L("الوضع الليلي (Dark)", "Night / Dark Mode")}</option>
            <option value="light" ${d.defaultTheme === "light" ? "selected" : ""}>${L("الوضع النهاري (Light)", "Day / Light Mode")}</option>
          </select>
        </div>

        <div class="font-preview-stage ${d.defaultTheme === "light" ? "light" : ""}" id="liveFontPreview">
          <div style="font-family:'${esc(d.arFont)}',sans-serif;direction:rtl;margin-bottom:1.25rem">
            <div style="font-size:1.95rem;font-weight:900;line-height:1.25">${esc(cmsData.i18n.ar['hero.titleMain'])}</div>
            <div style="height:${d.heroGapRem}rem"></div>
            <div style="font-size:1.25rem;font-weight:700;color:${esc(d.defaultTheme === "light" ? d.accentLight : d.accentDark)}">${esc(cmsData.profile.roles.ar[0] || "")}</div>
          </div>
          <div style="border-top:1px solid rgba(128,128,128,0.22);padding-top:1rem;direction:ltr">
            <div style="font-family:'${esc(d.enDisplayFont)}',sans-serif;font-size:1.95rem;font-weight:800;letter-spacing:-0.025em;line-height:1.2">${esc(cmsData.i18n.en['hero.titleMain'])}</div>
            <div style="height:${d.heroGapRem}rem"></div>
            <div style="font-family:'${esc(d.enBodyFont)}',sans-serif;font-size:1.22rem;font-weight:700;color:${esc(d.defaultTheme === "light" ? d.accentLight : d.accentDark)}">${esc(cmsData.profile.roles.en[0] || "")}</div>
          </div>
        </div>
      </section>
    `;
  }

  // TAB 3: ABOUT, PROGRAMS, AI & SKILLS
  function renderAboutTab() {
    const ar = cmsData.i18n.ar;
    const en = cmsData.i18n.en;
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L("النبذة التعريفية والخبرة", "About & Career Bio")}</h2></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label>${L("العنوان الرئيسي للنبذة (عربي)", "About Title (AR)")}</label><input class="input" data-path="i18n.ar['about.title']" value="${esc(ar['about.title'])}" /></div>
          <div class="field"><label>${L("العنوان الرئيسي للنبذة (إنجليزي)", "About Title (EN)")}</label><input class="input" dir="ltr" data-path="i18n.en['about.title']" value="${esc(en['about.title'])}" /></div>
          <div class="field"><label>${L("المقدمة (عربي)", "Lead Text (AR)")}</label><textarea class="textarea" rows="3" data-path="i18n.ar['about.lead']">${esc(ar['about.lead'])}</textarea></div>
          <div class="field"><label>${L("المقدمة (إنجليزي)", "Lead Text (EN)")}</label><textarea class="textarea" dir="ltr" rows="3" data-path="i18n.en['about.lead']">${esc(en['about.lead'])}</textarea></div>
          <div class="field"><label>${L("السيرة التفصيلية (عربي)", "Full Story (AR)")}</label><textarea class="textarea" rows="4" data-path="i18n.ar['about.story']">${esc(ar['about.story'])}</textarea></div>
          <div class="field"><label>${L("السيرة التفصيلية (إنجليزي)", "Full Story (EN)")}</label><textarea class="textarea" dir="ltr" rows="4" data-path="i18n.en['about.story']">${esc(en['about.story'])}</textarea></div>
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L("البرامج الاحترافية وأدوات الذكاء الاصطناعي", "Software & AI Tools")}</h2></div>
        </div>
        <div class="item-grid">
          ${[...cmsData.programs.map((x, i) => ({ x, arr: "programs", i })), ...cmsData.aiTools.map((x, i) => ({ x, arr: "aiTools", i }))]
            .map(({ x, arr, i }) => `
              <div class="media-item-card">
                <div class="field"><label>${L("الاسم", "Tool Name")}</label><input class="input" dir="ltr" data-path="${arr}[${i}].name" value="${esc(x.name)}" /></div>
                <div class="form-grid-2">
                  <div class="field"><label>${L("النسبة %", "Level %")}</label><input type="number" min="1" max="100" class="input" data-number-path="${arr}[${i}].level" value="${x.level}" /></div>
                  <div class="field"><label>${L("اللون", "Color")}</label><input type="color" class="color-input" data-path="${arr}[${i}].color" value="${esc(x.color)}" /></div>
                </div>
                <div class="field"><label>${L("الوصف عربي", "Note AR")}</label><input class="input" data-path="${arr}[${i}].note.ar" value="${esc(x.note.ar)}" /></div>
                <div class="field"><label>${L("الوصف إنجليزي", "Note EN")}</label><input class="input" dir="ltr" data-path="${arr}[${i}].note.en" value="${esc(x.note.en)}" /></div>
              </div>
            `).join("")}
        </div>
      </section>
    `;
  }

  // TAB 4: BRANDING & LOGOS
  function renderBrandingTab() {
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("دراسات الهوية البصرية", "Brand Identity Case Studies")}</h2>
            <p>${L("عدّل الأسماء، الألوان الدقيقة، النصوص، وارفع شعارات أو تطبيقات جديدة.", "Edit case study specs, HEX/RGB/CMYK codes, and upload mockups.")}</p>
          </div>
        </div>
        ${cmsData.brands.map((b, bi) => `
          <div class="media-item-card" style="margin-bottom:1rem">
            <div class="form-grid-3">
              <div class="field"><label>${L("اسم العلامة (عربي)", "Name (AR)")}</label><input class="input" data-path="brands[${bi}].name.ar" value="${esc(b.name.ar)}" /></div>
              <div class="field"><label>${L("اسم العلامة (إنجليزي)", "Name (EN)")}</label><input class="input" dir="ltr" data-path="brands[${bi}].name.en" value="${esc(b.name.en)}" /></div>
              <div class="field"><label>${L("كود HEX الرئيسي", "Primary HEX")}</label><div class="color-row"><input type="color" class="color-input" data-path="brands[${bi}].palette.hex" value="${esc(b.palette.hex)}" /><input class="input" dir="ltr" data-path="brands[${bi}].palette.hex" value="${esc(b.palette.hex)}" /></div></div>
              <div class="field"><label>${L("الشعار اللفظي (عربي)", "Slogan (AR)")}</label><input class="input" data-path="brands[${bi}].slogan.ar" value="${esc(b.slogan.ar)}" /></div>
              <div class="field"><label>${L("الشعار اللفظي (إنجليزي)", "Slogan (EN)")}</label><input class="input" dir="ltr" data-path="brands[${bi}].slogan.en" value="${esc(b.slogan.en)}" /></div>
              <div class="field"><label>${L("شعار العلامة", "Brand Logo")}</label><div class="upload-row"><input class="input" dir="ltr" data-path="brands[${bi}].logo" value="${esc(b.logo)}" /><button type="button" class="btn btn-primary btn-xs" data-upload-logo="true" data-upload-target="brands[${bi}].logo">${L("رفع", "Upload")}</button></div></div>
            </div>
            <div class="form-grid-2" style="margin-top:0.5rem">
              <div class="field"><label>${L("الوصف (عربي)", "Desc (AR)")}</label><textarea class="textarea" rows="2" data-path="brands[${bi}].desc.ar">${esc(b.desc.ar)}</textarea></div>
              <div class="field"><label>${L("الوصف (إنجليزي)", "Desc (EN)")}</label><textarea class="textarea" dir="ltr" rows="2" data-path="brands[${bi}].desc.en">${esc(b.desc.en)}</textarea></div>
            </div>
            <div class="form-grid-3" style="margin-top:0.65rem">
              ${b.mockups.map((m, mi) => `
                <div class="media-item-card" style="background:var(--bg)">
                  <div class="media-thumb-box"><img src="${esc(m.src)}" alt="" /></div>
                  <input class="input" placeholder="Caption AR" data-path="brands[${bi}].mockups[${mi}].label.ar" value="${esc(m.label.ar)}" />
                  <input class="input" dir="ltr" placeholder="Caption EN" data-path="brands[${bi}].mockups[${mi}].label.en" value="${esc(m.label.en)}" />
                  <div class="upload-row">
                    <input class="input" dir="ltr" data-path="brands[${bi}].mockups[${mi}].src" value="${esc(m.src)}" />
                    <button type="button" class="btn btn-primary btn-xs" data-upload-target="brands[${bi}].mockups[${mi}].src">${L("تغيير الصورة", "Upload")}</button>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        `).join("")}
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L(`مكتبة الشعارات (${cmsData.logos.length})`, `Logo Gallery (${cmsData.logos.length})`)}</h2></div>
          <button type="button" class="btn btn-primary btn-sm" id="addLogoBtn">+ ${L("إضافة شعار جديد", "Add Logo")}</button>
        </div>
        <div class="item-grid">
          ${cmsData.logos.map((l, i) => `
            <div class="media-item-card">
              <div class="media-thumb-box"><img src="${esc(l.src)}" alt="" /></div>
              <div class="field"><label>${L("الاسم (عربي)", "Name AR")}</label><input class="input" data-path="logos[${i}].name.ar" value="${esc(l.name.ar)}" /></div>
              <div class="field"><label>${L("الاسم (إنجليزي)", "Name EN")}</label><input class="input" dir="ltr" data-path="logos[${i}].name.en" value="${esc(l.name.en)}" /></div>
              <div class="field">
                <label>${L("التصنيف", "Category")}</label>
                <select class="select" data-path="logos[${i}].cat">
                  <option value="commercial" ${l.cat === "commercial" ? "selected" : ""}>Commercial</option>
                  <option value="ngo" ${l.cat === "ngo" ? "selected" : ""}>NGO / Aid</option>
                  <option value="tech" ${l.cat === "tech" ? "selected" : ""}>Media & Tech</option>
                </select>
              </div>
              <div class="upload-row">
                <input class="input" dir="ltr" data-path="logos[${i}].src" value="${esc(l.src)}" />
                <button type="button" class="btn btn-primary btn-xs" data-upload-logo="true" data-upload-target="logos[${i}].src">${L("رفع", "Upload")}</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-arr="logos" data-delete-idx="${i}">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // TAB 5: CAMPAIGNS & POSTERS
  function renderCampaignsTab() {
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L(`إدارة الحملات والبوسترات (${cmsData.campaigns.length})`, `Campaigns & Posters (${cmsData.campaigns.length})`)}</h2>
            <p>${L("أضف بوسترات جديدة من جهازك أو عدّل العناوين والأوصاف.", "Add new campaign posters from your device or update descriptions.")}</p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="addCampaignBtn">+ ${L("إضافة بوستر جديد", "Add Poster")}</button>
        </div>
        <div class="item-grid">
          ${cmsData.campaigns.map((c, i) => `
            <div class="media-item-card">
              <div class="media-thumb-box"><img src="${esc(c.src)}" alt="" /></div>
              <div class="field"><label>${L("العنوان (عربي)", "Title AR")}</label><input class="input" data-path="campaigns[${i}].title.ar" value="${esc(c.title.ar)}" /></div>
              <div class="field"><label>${L("العنوان (إنجليزي)", "Title EN")}</label><input class="input" dir="ltr" data-path="campaigns[${i}].title.en" value="${esc(c.title.en)}" /></div>
              <div class="field">
                <label>${L("العميل / التبويب", "Client Filter")}</label>
                <select class="select" data-path="campaigns[${i}].client">
                  <option value="blanco" ${c.client === "blanco" ? "selected" : ""}>Blanco</option>
                  <option value="fonduer" ${c.client === "fonduer" ? "selected" : ""}>Fonduer</option>
                  <option value="humanappeal" ${c.client === "humanappeal" ? "selected" : ""}>Human Appeal</option>
                  <option value="sfpa" ${c.client === "sfpa" ? "selected" : ""}>SFPA & IPPF</option>
                </select>
              </div>
              <div class="upload-row">
                <input class="input" dir="ltr" data-path="campaigns[${i}].src" value="${esc(c.src)}" />
                <button type="button" class="btn btn-primary btn-xs" data-upload-target="campaigns[${i}].src">${L("رفع", "Upload")}</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-arr="campaigns" data-delete-idx="${i}">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // TAB 6: PHOTOS, VIDEOS & TRAINING
  function renderMediaTab() {
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L(`أفلام الفيديو والموشن (${cmsData.videos.length})`, `Video Productions (${cmsData.videos.length})`)}</h2></div>
          <button type="button" class="btn btn-primary btn-sm" id="addVideoBtn">+ ${L("إضافة فيديو", "Add Video")}</button>
        </div>
        <div class="item-grid">
          ${cmsData.videos.map((v, i) => `
            <div class="media-item-card">
              <div class="media-thumb-box"><img src="${esc(v.src)}" alt="" /></div>
              <div class="field"><label>${L("العنوان عربي", "Title AR")}</label><input class="input" data-path="videos[${i}].title.ar" value="${esc(v.title.ar)}" /></div>
              <div class="field"><label>${L("العنوان إنجليزي", "Title EN")}</label><input class="input" dir="ltr" data-path="videos[${i}].title.en" value="${esc(v.title.en)}" /></div>
              <div class="upload-row">
                <input class="input" dir="ltr" data-path="videos[${i}].src" value="${esc(v.src)}" />
                <button type="button" class="btn btn-primary btn-xs" data-upload-target="videos[${i}].src">${L("رفع", "Upload")}</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-arr="videos" data-delete-idx="${i}">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L(`التصوير والتوثيق الميداني (${cmsData.photos.length})`, `Photography Gallery (${cmsData.photos.length})`)}</h2></div>
          <button type="button" class="btn btn-primary btn-sm" id="addPhotoBtn">+ ${L("إضافة صورة ميدانية", "Add Photo")}</button>
        </div>
        <div class="item-grid">
          ${cmsData.photos.map((p, i) => `
            <div class="media-item-card">
              <div class="media-thumb-box"><img src="${esc(p.src)}" alt="" /></div>
              <div class="field"><label>${L("العنوان عربي", "Title AR")}</label><input class="input" data-path="photos[${i}].title.ar" value="${esc(p.title.ar)}" /></div>
              <div class="field"><label>${L("العنوان إنجليزي", "Title EN")}</label><input class="input" dir="ltr" data-path="photos[${i}].title.en" value="${esc(p.title.en)}" /></div>
              <div class="field">
                <label>${L("التبويب", "Category")}</label>
                <select class="select" data-path="photos[${i}].cat">
                  <option value="aid" ${p.cat === "aid" ? "selected" : ""}>Aid Distribution</option>
                  <option value="vocational" ${p.cat === "vocational" ? "selected" : ""}>Vocational</option>
                  <option value="events" ${p.cat === "events" ? "selected" : ""}>Events</option>
                  <option value="supply" ${p.cat === "supply" ? "selected" : ""}>UNICEF Supply</option>
                </select>
              </div>
              <div class="upload-row">
                <input class="input" dir="ltr" data-path="photos[${i}].src" value="${esc(p.src)}" />
                <button type="button" class="btn btn-primary btn-xs" data-upload-target="photos[${i}].src">${L("رفع", "Upload")}</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-arr="photos" data-delete-idx="${i}">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // TAB 7: ANALYTICS & PARTNERS
  function renderAnalyticsTab() {
    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L("إحصائيات النمو العضوي (بعد الاستلام)", "Organic Growth KPIs (After Takeover)")}</h2></div>
        </div>
        <div class="item-grid">
          ${cmsData.analytics.after.metrics.map((m, i) => `
            <div class="media-item-card">
              <div class="field"><label>${L("المؤشر عربي", "Label AR")}</label><input class="input" data-path="analytics.after.metrics[${i}].label.ar" value="${esc(m.label.ar)}" /></div>
              <div class="field"><label>${L("المؤشر إنجليزي", "Label EN")}</label><input class="input" dir="ltr" data-path="analytics.after.metrics[${i}].label.en" value="${esc(m.label.en)}" /></div>
              <div class="form-grid-2">
                <div class="field"><label>${L("القيمة", "Value")}</label><input class="input" dir="ltr" data-path="analytics.after.metrics[${i}].val" value="${esc(m.val)}" /></div>
                <div class="field"><label>${L("نسبة النمو", "Delta")}</label><input class="input" dir="ltr" data-path="analytics.after.metrics[${i}].delta" value="${esc(m.delta)}" /></div>
              </div>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div><h2>${L(`شركاء النجاح (${cmsData.partners.length})`, `Collaborative Partners (${cmsData.partners.length})`)}</h2></div>
          <button type="button" class="btn btn-primary btn-sm" id="addPartnerBtn">+ ${L("إضافة شريك", "Add Partner")}</button>
        </div>
        <div class="item-grid">
          ${cmsData.partners.map((pt, i) => `
            <div class="media-item-card">
              <div class="media-thumb-box"><img src="${esc(pt.src)}" alt="" /></div>
              <div class="field"><label>${L("الاسم عربي", "Name AR")}</label><input class="input" data-path="partners[${i}].name.ar" value="${esc(pt.name.ar)}" /></div>
              <div class="field"><label>${L("الاسم إنجليزي", "Name EN")}</label><input class="input" dir="ltr" data-path="partners[${i}].name.en" value="${esc(pt.name.en)}" /></div>
              <div class="upload-row">
                <input class="input" dir="ltr" data-path="partners[${i}].src" value="${esc(pt.src)}" />
                <button type="button" class="btn btn-primary btn-xs" data-upload-logo="true" data-upload-target="partners[${i}].src">${L("رفع", "Upload")}</button>
                <button type="button" class="btn btn-danger btn-xs" data-delete-arr="partners" data-delete-idx="${i}">✕</button>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `;
  }

  // TAB 8: GITHUB PUBLISH & BACKUP
  function renderPublishTab() {
    let gh = { repo: "", branch: "main", token: "" };
    try {
      const saved = localStorage.getItem(GH_CFG_KEY);
      if (saved) gh = JSON.parse(saved);
    } catch (_) {}

    return `
      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("الطريقة الأسهل للنشر على GitHub Pages", "Easy GitHub Pages Publishing")}</h2>
            <p>${L("الموقع مبني بدون تعقيد (HTML + CSS + JS + Assets) — يعمل فوراً على GitHub Pages مجاناً.", "Pure static architecture — works immediately on GitHub Pages for free.")}</p>
          </div>
        </div>
        <div class="code-box">
          1. ${L("اضغط على زر", "Click")} <code>${L("تصدير data.js لـ GitHub ⬇", "Export data.js for GitHub ⬇")}</code> ${L("بالأعلى لحفظ كل تعديلاتك وصورك وخطوطك في ملف واحد.", "to download your updated data.js file.")}<br/>
          2. ${L("ارفع مجلد المشروع كاملاً (بما فيه ملف data.js المحدّث ومجلد assets و .nojekyll) إلى مستودع GitHub.", "Push or upload the entire folder (including updated data.js, assets/, and .nojekyll) to your GitHub repo.")}<br/>
          3. ${L("من إعدادات المستودع على GitHub افتح Settings ← Pages واختر فرع main ليصبح موقعك متاحاً للجميع على الإنترنت!", "In GitHub Repo Settings → Pages, select branch main — your live bilingual portfolio is online!")}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:0.7rem;margin-top:1rem">
          <button type="button" class="btn btn-primary btn-sm" id="exportDataJsTabBtn">${L("تحميل ملف data.js المحدّث ⬇", "Download Updated data.js ⬇")}</button>
          <button type="button" class="btn btn-outline btn-sm" id="exportJsonBtn">${L("تحميل نسخة احتياطية JSON", "Download JSON Backup")}</button>
          <button type="button" class="btn btn-outline btn-sm" id="importJsonBtn">${L("استيراد نسخة JSON", "Import JSON Backup")}</button>
          <button type="button" class="btn btn-danger btn-sm" id="resetFactoryBtn">${L("استعادة البيانات الأصلية", "Reset Factory Data")}</button>
          <input type="file" id="importJsonInput" accept="application/json,.json" hidden />
        </div>
      </section>

      <section class="cms-card">
        <div class="cms-card-head">
          <div>
            <h2>${L("نشر مباشر إلى GitHub عبر API (اختياري)", "Direct GitHub API Publish (Optional)")}</h2>
            <p>${L("حدّث ملف data.js مباشرة داخل مستودعك على GitHub من داخل المتصفح بنقرة واحدة.", "Commit updated data.js straight to your GitHub repo from the browser.")}</p>
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field"><label>${L("اسم المستودع (username/repo)", "Repository (username/repo)")}</label><input class="input" dir="ltr" id="ghRepoInput" placeholder="abdorhmnhamid/portfolio" value="${esc(gh.repo)}" /></div>
          <div class="field"><label>${L("الفرع (Branch)", "Branch")}</label><input class="input" dir="ltr" id="ghBranchInput" value="${esc(gh.branch || "main")}" /></div>
          <div class="field"><label>${L("توكن GitHub (Personal Access Token)", "GitHub Token (repo scope)")}</label><input type="password" class="input" dir="ltr" id="ghTokenInput" placeholder="ghp_..." value="${esc(gh.token)}" /></div>
        </div>
        <div style="margin-top:1rem;display:flex;gap:0.7rem;align-items:center">
          <button type="button" class="btn btn-primary btn-sm" id="pushGithubBtn">${L("نشر data.js على GitHub الآن ↥", "Push data.js to GitHub Now ↥")}</button>
          <span id="ghPushStatus" style="font-size:0.82rem;color:var(--muted)"></span>
        </div>
      </section>
    `;
  }

  // Deep path setter utility (supports array brackets like brands[0].name.ar and ['key'])
  function setByPath(obj, pathStr, value) {
    const tokens = [];
    const re = /\[['"]([^'"]+)['"]\]|\[(\d+)\]|([^.\[\]]+)/g;
    let m;
    while ((m = re.exec(pathStr)) !== null) {
      tokens.push(m[1] !== undefined ? m[1] : m[2] !== undefined ? Number(m[2]) : m[3]);
    }
    let cur = obj;
    for (let i = 0; i < tokens.length - 1; i++) {
      if (cur[tokens[i]] == null) return;
      cur = cur[tokens[i]];
    }
    cur[tokens[tokens.length - 1]] = value;
  }

  function bindTabInputs() {
    $$("[data-path]").forEach((el) => {
      const evt = el.tagName === "SELECT" || el.type === "color" ? "change" : "input";
      el.addEventListener(evt, () => {
        setByPath(cmsData, el.dataset.path, el.value);
        saveToLocal(true);
        if (adminState.tab === "design") renderTab();
      });
    });

    $$("[data-number-path]").forEach((el) => {
      el.addEventListener("input", () => {
        const val = Number(el.value);
        if (!Number.isNaN(val)) {
          setByPath(cmsData, el.dataset.numberPath, val);
          saveToLocal(true);
          if (adminState.tab === "design") renderTab();
        }
      });
    });

    $$("[data-lines]").forEach((el) => {
      el.addEventListener("input", () => {
        const lines = el.value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        setByPath(cmsData, el.dataset.lines, lines);
        saveToLocal(true);
      });
    });

    $$("[data-upload-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.uploadTarget;
        const isLogo = btn.dataset.uploadLogo === "true";
        triggerUpload(isLogo, (dataUrl) => setByPath(cmsData, target, dataUrl));
      });
    });

    $$("[data-delete-arr]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!confirm(UI_I18N[adminState.lang].confirmDelete)) return;
        const arrName = btn.dataset.deleteArr;
        const idx = Number(btn.dataset.deleteIdx);
        cmsData[arrName].splice(idx, 1);
        saveToLocal(true);
        renderTab();
      });
    });

    // Add buttons
    if ($("#addLogoBtn")) {
      $("#addLogoBtn").addEventListener("click", () => {
        cmsData.logos.unshift({
          id: `logo-${Date.now()}`,
          name: { ar: "شعار جديد", en: "New Brand Logo" },
          cat: "commercial",
          src: "assets/logo-bibliocafe.png",
          brief: { ar: "وصف التصميم الجديد.", en: "New logo concept brief." }
        });
        saveToLocal(true);
        renderTab();
      });
    }

    if ($("#addCampaignBtn")) {
      $("#addCampaignBtn").addEventListener("click", () => {
        cmsData.campaigns.unshift({
          id: `camp-${Date.now()}`,
          client: "blanco",
          clientLabel: { ar: "عميل جديد", en: "New Client" },
          title: { ar: "تصميم حملة جديدة", en: "New Campaign Visual" },
          src: "assets/poster-blanco-1.jpg",
          desc: { ar: "وصف الحملة الترويجية.", en: "Campaign creative summary." }
        });
        saveToLocal(true);
        renderTab();
      });
    }

    if ($("#addPhotoBtn")) {
      $("#addPhotoBtn").addEventListener("click", () => {
        cmsData.photos.unshift({
          id: `photo-${Date.now()}`,
          cat: "aid",
          title: { ar: "توثيق ميداني جديد", en: "New Field Frame" },
          src: "assets/photo-aid-1.jpg",
          caption: { ar: "وصف اللقطة الميدانية.", en: "Field photography caption." }
        });
        saveToLocal(true);
        renderTab();
      });
    }

    if ($("#addVideoBtn")) {
      $("#addVideoBtn").addEventListener("click", () => {
        cmsData.videos.unshift({
          id: `vid-${Date.now()}`,
          client: { ar: "عميل جديد", en: "New Production" },
          title: { ar: "عنوان الفيديو الجديد", en: "New Documentary Video" },
          src: "assets/video-ha-giving.jpg",
          role: { ar: "تصوير وإخراج ومونتاج", en: "Filming, Directing & Editing" },
          desc: { ar: "نبذة عن العمل المرئي.", en: "Short video production overview." }
        });
        saveToLocal(true);
        renderTab();
      });
    }

    if ($("#addPartnerBtn")) {
      $("#addPartnerBtn").addEventListener("click", () => {
        cmsData.partners.unshift({
          name: { ar: "شريك جديد", en: "New Partner" },
          src: "assets/partner-unicef.png",
          cat: { ar: "شراكة", en: "Partner" }
        });
        saveToLocal(true);
        renderTab();
      });
    }

    // Publish Tab Actions
    if ($("#exportDataJsTabBtn")) {
      $("#exportDataJsTabBtn").addEventListener("click", () => {
        downloadFile("data.js", generateDataJsString());
        showToast(UI_I18N[adminState.lang].exportedMsg);
      });
    }
    if ($("#exportJsonBtn")) {
      $("#exportJsonBtn").addEventListener("click", () => {
        downloadFile("portfolio-backup.json", JSON.stringify(cmsData, null, 2), "application/json;charset=utf-8");
      });
    }
    if ($("#importJsonBtn")) {
      $("#importJsonBtn").addEventListener("click", () => $("#importJsonInput").click());
      $("#importJsonInput").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const r = new FileReader();
        r.onload = () => {
          try {
            const parsed = JSON.parse(r.result);
            if (parsed && parsed.profile && parsed.i18n) {
              cmsData = parsed;
              saveToLocal();
              renderTab();
            }
          } catch (_) {
            showToast("Invalid JSON file");
          }
        };
        r.readAsText(file);
      });
    }
    if ($("#resetFactoryBtn")) {
      $("#resetFactoryBtn").addEventListener("click", () => {
        if (!confirm(UI_I18N[adminState.lang].confirmReset)) return;
        localStorage.removeItem(CMS_KEY);
        cmsData = clone(window.PORTFOLIO_DATA);
        renderTab();
        showToast(L("تمت استعادة البيانات الأصلية", "Factory data restored"));
      });
    }
    if ($("#pushGithubBtn")) {
      $("#pushGithubBtn").addEventListener("click", publishToGitHub);
    }
  }

  async function publishToGitHub() {
    const repo = ($("#ghRepoInput").value || "").trim();
    const branch = ($("#ghBranchInput").value || "main").trim();
    const token = ($("#ghTokenInput").value || "").trim();
    const status = $("#ghPushStatus");

    try { localStorage.setItem(GH_CFG_KEY, JSON.stringify({ repo, branch, token })); } catch (_) {}

    if (!repo.includes("/") || !token) {
      status.textContent = L("أدخل username/repo والتوكن أولاً.", "Enter username/repo and GitHub token first.");
      return;
    }

    status.textContent = L("جارٍ النشر إلى GitHub...", "Pushing data.js to GitHub...");
    const apiUrl = `https://api.github.com/repos/${repo}/contents/data.js`;
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json"
    };

    try {
      let sha = undefined;
      const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
      if (getRes.ok) {
        const info = await getRes.json();
        sha = info.sha;
      }

      const contentBytes = new TextEncoder().encode(generateDataJsString());
      let bin = "";
      contentBytes.forEach((b) => { bin += String.fromCharCode(b); });
      const b64 = btoa(bin);

      const putRes = await fetch(apiUrl, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: "Update portfolio content via Admin CMS",
          content: b64,
          branch,
          ...(sha ? { sha } : {})
        })
      });

      if (!putRes.ok) {
        const err = await putRes.json();
        throw new Error(err.message || putRes.statusText);
      }
      status.textContent = L("✓ تم نشر التعديلات على GitHub بنجاح!", "✓ Published data.js to GitHub!");
      showToast(L("تم النشر على GitHub!", "Published to GitHub!"));
    } catch (err) {
      status.textContent = `Error: ${err.message}`;
    }
  }

  // Global Panel Events
  $("#sidebarNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".side-tab");
    if (!btn) return;
    $$(".side-tab").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    adminState.tab = btn.dataset.tab;
    $("#topbarTitle").textContent = btn.querySelector("em").textContent;
    $("#adminSidebar").classList.remove("open");
    renderTab();
  });

  $("#mobileSideBtn").addEventListener("click", () => {
    $("#adminSidebar").classList.toggle("open");
  });

  $("#adminLangBtn").addEventListener("click", () => {
    adminState.lang = adminState.lang === "ar" ? "en" : "ar";
    applyAdminLang();
  });

  $("#saveLiveBtn").addEventListener("click", () => saveToLocal(false));

  $("#exportDataJsBtn").addEventListener("click", () => {
    saveToLocal(true);
    downloadFile("data.js", generateDataJsString());
    showToast(UI_I18N[adminState.lang].exportedMsg);
  });

  $("#hiddenUploadInput").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file && adminState.uploadCallback) adminState.uploadCallback(file);
  });

  applyAdminLang();
})();
