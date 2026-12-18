/**
 * Kawonia — Interactive Site Scripts & Widgets
 */

const FORM_ENDPOINT = "";

const DEFAULT_PROMO = {
  enabled: true,
  id: "2026-10-jesien",
  eyebrow: "Sezon w Kawonii",
  title: "Jesienne bukiety i tarty dnia",
  text: "Kasztany, suszone kwiaty i ciepła kawa przy Mikołowskiej 5B.",
  image: "images/aktualnosci/kwiaty-kawa-zielone.jpg",
  imageAlt: "Bukiet kwiatów i filiżanka cappuccino w Kawonii",
  href: "aktualnosci/",
  cta: "Zobacz ofertę",
};

const DEFAULT_HOURS = [
  { day: 1, opens: "09:00", closes: "18:00" },
  { day: 2, opens: "09:00", closes: "18:00" },
  { day: 3, opens: "09:00", closes: "18:00" },
  { day: 4, opens: "09:00", closes: "18:00" },
  { day: 5, opens: "09:00", closes: "18:00" },
  { day: 6, opens: "10:00", closes: "16:00" },
  { day: 0, opens: null, closes: null },
];

function getBasePath() {
  const script = document.querySelector('script[src*="js/main.js"]');
  if (!script) return "";
  return script.getAttribute("src").replace(/js\/main\.js$/, "");
}

const BASE_PATH = getBasePath();

function resolveAsset(pathOrUrl) {
  if (!pathOrUrl) return "";
  if (/^(https?:)?\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("data:")) {
    return pathOrUrl;
  }
  return BASE_PATH + pathOrUrl.replace(/^\/+/, "");
}

/* ==========================================================================
   1. Scroll Progress & Header Elevation + Subtle GPU Background Parallax
   ========================================================================== */
(function initScrollChrome() {
  const root = document.documentElement;
  const header = document.querySelector(".site-header");
  const progressBar = document.querySelector(".scroll-progress");
  const bgImg = document.querySelector(".page-bg img");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(pointer: fine)");

  let ticking = false;
  let docHeight = Math.max(0, root.scrollHeight - window.innerHeight);
  let lastProgress = "";
  let lastScrolled = null;
  let lastBgShift = "";

  function measureDocHeight() {
    docHeight = Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function applyScrollFrame() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    const progressStr = progress.toFixed(4);

    if (progressBar && progressStr !== lastProgress) {
      progressBar.style.transform = "scaleX(" + progressStr + ")";
      lastProgress = progressStr;
    }

    if (header) {
      const scrolled = y > 24;
      if (scrolled !== lastScrolled) {
        header.classList.toggle("is-scrolled", scrolled);
        lastScrolled = scrolled;
      }
    }

    if (bgImg && !reduceMotionQuery.matches && finePointerQuery.matches) {
      const shiftStr = Math.min(34, y * 0.032).toFixed(1);
      if (shiftStr !== lastBgShift) {
        bgImg.style.transform = "translate3d(0, -" + shiftStr + "px, 0) scale(1.05)";
        lastBgShift = shiftStr;
      }
    }
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(applyScrollFrame);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    measureDocHeight();
    onScroll();
  }, { passive: true });
  window.addEventListener("load", function () {
    measureDocHeight();
    onScroll();
  }, { once: true });

  if ("ResizeObserver" in window && document.body) {
    const ro = new ResizeObserver(measureDocHeight);
    ro.observe(document.body);
  }

  measureDocHeight();
  applyScrollFrame();
})();

/* ==========================================================================
   2. Responsive Mobile Navigation Toggle
   ========================================================================== */
(function initMobileNav() {
  const toggle = document.querySelector("[data-nav-toggle]");
  const nav = document.querySelector(".site-nav");
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.textContent = open ? "Zamknij" : "Menu";
  }

  toggle.addEventListener("click", function () {
    const isOpen = nav.classList.contains("is-open");
    setOpen(!isOpen);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (!nav.classList.contains("is-open")) return;
    if (!nav.contains(e.target) && !toggle.contains(e.target)) {
      setOpen(false);
    }
  });
})();

/* ==========================================================================
   3. Live "Otwarte teraz" Status & Today's Hours Highlight
   ========================================================================== */
function getPolandTimeParts() {
  try {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const parts = fmt.formatToParts(new Date());
    const map = {};
    parts.forEach(function (p) {
      map[p.type] = p.value;
    });
    const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
      day: dayMap[map.weekday] !== undefined ? dayMap[map.weekday] : new Date().getDay(),
      minutes: Number(map.hour) * 60 + Number(map.minute),
    };
  } catch (err) {
    const now = new Date();
    return { day: now.getDay(), minutes: now.getHours() * 60 + now.getMinutes() };
  }
}

function parseMinutes(hhmm) {
  if (!hhmm || typeof hhmm !== "string") return null;
  const parts = hhmm.split(":");
  if (parts.length !== 2) return null;
  return Number(parts[0]) * 60 + Number(parts[1]);
}

function updateLiveStatus(hoursList) {
  const schedule = Array.isArray(hoursList) && hoursList.length ? hoursList : DEFAULT_HOURS;
  const now = getPolandTimeParts();
  const todayEntry = schedule.find(function (h) { return Number(h.day) === now.day; });

  let isOpen = false;
  let statusText = "Dziś zamknięte · zapraszamy w poniedziałek";

  if (todayEntry && todayEntry.opens && todayEntry.closes) {
    const openMin = parseMinutes(todayEntry.opens);
    const closeMin = parseMinutes(todayEntry.closes);
    if (now.minutes >= openMin && now.minutes < closeMin) {
      isOpen = true;
      statusText = "Otwarte teraz · do " + todayEntry.closes;
    } else if (now.minutes < openMin) {
      statusText = "Otwieramy dziś o " + todayEntry.opens;
    } else {
      const tomorrowDay = (now.day + 1) % 7;
      const tomorrow = schedule.find(function (h) { return Number(h.day) === tomorrowDay; });
      statusText = tomorrow && tomorrow.opens
        ? "Zamknięte · jutro od " + tomorrow.opens
        : "Zamknięte · otwieramy w poniedziałek";
    }
  } else {
    statusText = "Niedziela: zamknięte · jutro od 9:00";
  }

  document.querySelectorAll("[data-live-status]").forEach(function (pill) {
    pill.dataset.open = isOpen ? "true" : "false";
    const textEl = pill.querySelector("[data-live-status-text]");
    if (textEl) textEl.textContent = statusText;
  });

  document.querySelectorAll("[data-highlight-today]").forEach(function (list) {
    list.querySelectorAll("[data-day]").forEach(function (row) {
      row.classList.toggle("is-today", Number(row.dataset.day) === now.day);
    });
  });
}

updateLiveStatus(DEFAULT_HOURS);

/* ==========================================================================
   4. Interactive Loyalty Stamp Card (Karta Stałego Klienta)
   ========================================================================== */
(function initLoyaltyWidget() {
  const cards = document.querySelectorAll("[data-loyalty-widget]");
  if (!cards.length) return;

  const STORAGE_KEY = "kawonia-loyalty-stamps";

  function loadCount() {
    try {
      const val = Number(localStorage.getItem(STORAGE_KEY) || "3");
      return Number.isFinite(val) ? Math.min(10, Math.max(0, val)) : 3;
    } catch (err) {
      return 3;
    }
  }

  function saveCount(count) {
    try {
      localStorage.setItem(STORAGE_KEY, String(count));
    } catch (err) {
      /* ignore */
    }
  }

  let stampCount = loadCount();

  function renderAll() {
    cards.forEach(function (card) {
      const buttons = card.querySelectorAll(".stamp-btn");
      const counterEl = card.querySelector("[data-loyalty-count]");
      const msgEl = card.querySelector("[data-loyalty-msg]");

      buttons.forEach(function (btn, idx) {
        const num = idx + 1;
        const active = num <= stampCount;
        btn.classList.toggle("is-stamped", active);
        btn.setAttribute("aria-pressed", active ? "true" : "false");
      });

      if (counterEl) {
        counterEl.textContent = stampCount + " / 10";
      }

      if (msgEl) {
        if (stampCount >= 10) {
          msgEl.textContent = "Masz pełną kartę! 10. kawa jest Twoja gratis.";
        } else if (stampCount >= 5) {
          msgEl.textContent = "Nagroda −50% odblokowana! Do darmowej kawy brakuje " + (10 - stampCount) + ".";
        } else {
          msgEl.textContent = "Do zniżki −50% na 5. kawę brakuje " + (5 - stampCount) + " pieczątek.";
        }
      }
    });
  }

  cards.forEach(function (card) {
    card.querySelectorAll(".stamp-btn").forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        const num = idx + 1;
        stampCount = stampCount === num ? num - 1 : num;
        saveCount(stampCount);
        renderAll();
      });
    });

    const resetBtn = card.querySelector("[data-loyalty-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        stampCount = 0;
        saveCount(0);
        renderAll();
      });
    }
  });

  renderAll();
})();

/* ==========================================================================
   5. Menu Filter Tabs (Kawiarnia / Kwiaciarnia)
   ========================================================================== */
function initMenuFilters() {
  document.querySelectorAll("[data-menu-filter-bar]").forEach(function (bar) {
    const targetSelector = bar.dataset.menuFilterBar;
    const container = document.querySelector(targetSelector);
    if (!container) return;
    let chosen = "all";

    function applyMenuFilter() {
      container.querySelectorAll(".menu-category").forEach(function (cat) {
        const show = chosen === "all" || cat.dataset.category === chosen;
        cat.classList.toggle("is-hidden", !show);
      });
    }

    bar.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        chosen = btn.dataset.filter || "all";
        bar.querySelectorAll("[data-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        applyMenuFilter();
      });
    });

    window.addEventListener("kawonia:cms-updated", function (e) {
      if (e.detail && (e.detail.key === "kawiarnia" || e.detail.key === "kwiaciarnia")) {
        applyMenuFilter();
      }
    });
  });
}
initMenuFilters();

/* ==========================================================================
   6. Bouquet & Floral Order Configurator (Kwiaciarnia)
   ========================================================================== */
(function initBouquetConfigurator() {
  const widget = document.querySelector("[data-bouquet-configurator]");
  if (!widget) return;

  const state = {
    kind: { label: "Bukiet sezonowy", type: "bukiet", base: 80 },
    size: { label: "Średni", delta: 40 },
    palette: { label: "Zieleń i beż Kawonii" },
    occasion: { label: "Prezent / bez okazji" },
  };

  const priceEl = widget.querySelector("[data-config-price]");
  const detailsEl = widget.querySelector("[data-config-details]");
  const ctaLink = widget.querySelector("[data-config-cta]");

  function updateSummary() {
    const total = state.kind.base + state.size.delta;
    if (priceEl) {
      priceEl.textContent = "od " + total + " zł";
    }
    const summaryText =
      state.kind.label +
      " (" +
      state.size.label.toLowerCase() +
      "), paleta: " +
      state.palette.label +
      ", okazja: " +
      state.occasion.label;
    if (detailsEl) {
      detailsEl.textContent = summaryText + ".";
    }
    if (ctaLink) {
      const baseHref = ctaLink.dataset.baseHref || "../rezerwacja/";
      const params = new URLSearchParams({
        type: state.kind.type,
        note: "Konfigurator: " + summaryText + " (orientacyjnie od " + total + " zł)",
      });
      ctaLink.href = baseHref + "?" + params.toString();
    }
  }

  widget.querySelectorAll("[data-config-group]").forEach(function (group) {
    const groupName = group.dataset.configGroup;
    group.querySelectorAll(".choice-chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        group.querySelectorAll(".choice-chip").forEach(function (c) {
          c.classList.remove("is-selected");
          c.setAttribute("aria-pressed", "false");
        });
        chip.classList.add("is-selected");
        chip.setAttribute("aria-pressed", "true");

        if (groupName === "kind") {
          state.kind = {
            label: chip.dataset.label || chip.textContent.trim(),
            type: chip.dataset.type || "bukiet",
            base: Number(chip.dataset.price || 80),
          };
        } else if (groupName === "size") {
          state.size = {
            label: chip.dataset.label || chip.textContent.trim(),
            delta: Number(chip.dataset.delta || 0),
          };
        } else if (groupName === "palette") {
          state.palette = { label: chip.textContent.trim() };
        } else if (groupName === "occasion") {
          state.occasion = { label: chip.textContent.trim() };
        }

        updateSummary();
      });
    });
  });

  updateSummary();
})();

/* ==========================================================================
   7. Gallery Filter & Accessible Fullscreen Lightbox
   ========================================================================== */
(function initGalleryAndLightbox() {
  const filterBar = document.querySelector("[data-gallery-filter]");
  const grid = document.querySelector("[data-gallery-grid]");
  if (!grid) return;

  let activeFilter = "all";

  function applyFilter(chosen) {
    activeFilter = chosen;
    grid.querySelectorAll(".gallery-card").forEach(function (card) {
      const show = chosen === "all" || card.dataset.category === chosen;
      card.classList.toggle("is-hidden", !show);
    });
  }

  if (filterBar) {
    filterBar.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBar.querySelectorAll("[data-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });
        applyFilter(btn.dataset.filter || "all");
      });
    });
  }

  // Create Lightbox Dialog once
  const dialog = document.createElement("dialog");
  dialog.className = "lightbox-dialog";
  dialog.setAttribute("aria-label", "Podgląd zdjęcia");
  dialog.innerHTML =
    '<div class="lightbox-shell">' +
    '<button type="button" class="lightbox-btn lightbox-close" aria-label="Zamknij">&times;</button>' +
    '<div class="lightbox-media"><img alt=""></div>' +
    '<div class="lightbox-bar">' +
    '<div><strong class="lightbox-caption"></strong><div class="lightbox-counter" style="font-size:0.82rem;opacity:0.75"></div></div>' +
    '<div class="lightbox-nav">' +
    '<button type="button" class="lightbox-btn lightbox-prev" aria-label="Poprzednie">&larr;</button>' +
    '<button type="button" class="lightbox-btn lightbox-next" aria-label="Następne">&rarr;</button>' +
    "</div>" +
    "</div>" +
    "</div>";
  document.body.appendChild(dialog);

  const imgEl = dialog.querySelector("img");
  const capEl = dialog.querySelector(".lightbox-caption");
  const counterEl = dialog.querySelector(".lightbox-counter");
  let visibleCards = [];
  let currentIndex = 0;

  function showAt(idx) {
    if (!visibleCards.length) return;
    currentIndex = (idx + visibleCards.length) % visibleCards.length;
    const card = visibleCards[currentIndex];
    const cardImg = card.querySelector("img");
    const capText = card.querySelector("figcaption span");
    if (cardImg) {
      imgEl.src = cardImg.src;
      imgEl.alt = cardImg.alt || "";
    }
    capEl.textContent = capText ? capText.textContent : cardImg ? cardImg.alt : "";
    counterEl.textContent = (currentIndex + 1) + " / " + visibleCards.length;
  }

  function openLightbox(card) {
    visibleCards = Array.from(grid.querySelectorAll(".gallery-card:not(.is-hidden)"));
    currentIndex = Math.max(0, visibleCards.indexOf(card));
    showAt(currentIndex);
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    }
  }

  grid.addEventListener("click", function (e) {
    const card = e.target.closest(".gallery-card");
    if (card) openLightbox(card);
  });

  grid.addEventListener("keydown", function (e) {
    if (e.key === "Enter" || e.key === " ") {
      const card = e.target.closest(".gallery-card");
      if (card) {
        e.preventDefault();
        openLightbox(card);
      }
    }
  });

  dialog.querySelector(".lightbox-close").addEventListener("click", function () {
    dialog.close();
  });
  dialog.querySelector(".lightbox-prev").addEventListener("click", function () {
    showAt(currentIndex - 1);
  });
  dialog.querySelector(".lightbox-next").addEventListener("click", function () {
    showAt(currentIndex + 1);
  });
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") showAt(currentIndex - 1);
    if (e.key === "ArrowRight") showAt(currentIndex + 1);
  });

  window.addEventListener("kawonia:cms-updated", function (e) {
    if (e.detail && e.detail.key === "galeria") {
      applyFilter(activeFilter);
    }
  });
})();

/* ==========================================================================
   8. Copy-to-Clipboard Chips & Interactive Map Activation (Kontakt)
   ========================================================================== */
(function initContactHelpers() {
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", async function () {
      const val = btn.dataset.copy;
      if (!val) return;
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(val);
        btn.textContent = "Skopiowano";
      } catch (err) {
        btn.textContent = val;
      }
      window.setTimeout(function () {
        btn.textContent = orig;
      }, 1800);
    });
  });

  const map = document.querySelector("[data-map-embed]");
  if (!map) return;

  function activate() { map.classList.add("is-active"); }
  function deactivate() { map.classList.remove("is-active"); }

  map.addEventListener("click", activate);
  map.addEventListener("mouseleave", deactivate);
  map.addEventListener("blur", deactivate, true);
})();

/* ==========================================================================
   9. Reservation Form (URL Prefill + Firestore Submission + Graceful Fallback)
   ========================================================================== */
(function initReservationForm() {
  const form = document.getElementById("reservation-form");
  if (!form) return;

  const statusEl = document.getElementById("form-status");
  const typeSelect = form.querySelector('[name="type"]');
  const notesField = form.querySelector('[name="notes"]');
  const dateField = form.querySelector('[name="date"]');
  const typePills = document.querySelectorAll("[data-reservation-type-pill]");

  // Set default minimum date to today
  if (dateField) {
    const todayIso = new Date().toISOString().split("T")[0];
    dateField.min = todayIso;
    if (!dateField.value) dateField.value = todayIso;
  }

  function syncTypePills(val) {
    typePills.forEach(function (pill) {
      const active = pill.dataset.reservationTypePill === val;
      pill.classList.toggle("is-selected", active);
      pill.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  typePills.forEach(function (pill) {
    pill.addEventListener("click", function () {
      const val = pill.dataset.reservationTypePill;
      if (typeSelect) typeSelect.value = val;
      syncTypePills(val);
    });
  });

  if (typeSelect) {
    typeSelect.addEventListener("change", function () {
      syncTypePills(typeSelect.value);
    });
  }

  // Prefill from query string (?type=bukiet&note=...)
  const params = new URLSearchParams(window.location.search);
  const qType = params.get("type");
  const qNote = params.get("note");
  if (qType && typeSelect) {
    typeSelect.value = qType;
    syncTypePills(qType);
  }
  if (qNote && notesField && !notesField.value) {
    notesField.value = qNote;
  }

  function setStatus(message, state) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.dataset.state = state || "";
  }

  form.addEventListener("submit", async function (event) {
    event.preventDefault();

    const honeypot = form.querySelector('[name="website"]');
    if (honeypot && honeypot.value) {
      setStatus("Dziękujemy za zgłoszenie.", "success");
      form.reset();
      return;
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      setStatus("Sprawdź zaznaczone pola — niektóre wymagają uzupełnienia.", "error");
      return;
    }

    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    setStatus("Wysyłanie rezerwacji…", "");

    const data = new FormData(form);
    const payload = {
      type: data.get("type"),
      name: data.get("name"),
      phone: data.get("phone"),
      email: data.get("email"),
      date: data.get("date"),
      time: data.get("time"),
      guests: data.get("guests"),
      notes: data.get("notes"),
    };

    // Try Firestore first
    if (window.KawoniaCMS && typeof window.KawoniaCMS.submitReservation === "function") {
      const fsResult = await window.KawoniaCMS.submitReservation(payload);
      if (fsResult && fsResult.ok) {
        setStatus("Dziękujemy! Rezerwacja została zapisana — oddzwonimy, aby potwierdzić szczegóły.", "success");
        form.reset();
        syncTypePills("");
        if (submitBtn) submitBtn.disabled = false;
        return;
      }
    }

    // Fallback webhook if configured
    if (FORM_ENDPOINT) {
      try {
        data.delete("website");
        const response = await fetch(FORM_ENDPOINT, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error("Request failed");
        setStatus("Dziękujemy! Skontaktujemy się z Tobą, by potwierdzić rezerwację.", "success");
        form.reset();
        syncTypePills("");
      } catch (err) {
        setStatus("Nie udało się wysłać formularza. Zadzwoń do nas: 530 521 801.", "error");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
      return;
    }

    // Safe local test mode before Firestore DB is activated
    setStatus(
      "Rezerwacja przygotowana (baza Firestore czeka na aktywację w konsoli). W pilnej sprawie zadzwoń: 530 521 801.",
      "success"
    );
    if (submitBtn) submitBtn.disabled = false;
  });
})();

/* ==========================================================================
   10. Non-intrusive Seasonal Floating Promo Card
   ========================================================================== */
(function initSeasonalPromoToast() {
  const pageKey = document.body ? document.body.dataset.page : "";
  if (pageKey !== "home") return;

  let currentToast = null;

  function showPromo(promo) {
    if (!promo || !promo.enabled) {
      if (currentToast) {
        currentToast.remove();
        currentToast = null;
      }
      return;
    }

    const storageKey = "kawonia-promo-dismissed:" + promo.id;
    try {
      if (sessionStorage.getItem(storageKey) === "1") return;
    } catch (err) {
      /* ignore */
    }

    if (currentToast) currentToast.remove();

    const toast = document.createElement("aside");
    toast.className = "promo-toast";
    toast.setAttribute("aria-label", promo.eyebrow || "Aktualna oferta");

    const media = document.createElement("div");
    media.className = "promo-toast-media";
    const img = document.createElement("img");
    img.src = resolveAsset(promo.image);
    img.alt = promo.imageAlt || promo.title || "";
    media.appendChild(img);

    const body = document.createElement("div");
    body.className = "promo-toast-body";

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "promo-toast-close";
    closeBtn.setAttribute("aria-label", "Zamknij");
    closeBtn.innerHTML = "&times;";
    closeBtn.addEventListener("click", function () {
      try {
        sessionStorage.setItem(storageKey, "1");
      } catch (err) {
        /* ignore */
      }
      toast.remove();
      currentToast = null;
    });

    const eyebrow = document.createElement("p");
    eyebrow.className = "promo-toast-eyebrow";
    eyebrow.textContent = promo.eyebrow || "Aktualności";

    const title = document.createElement("h3");
    title.textContent = promo.title || "";

    const text = document.createElement("p");
    text.textContent = promo.text || "";

    const link = document.createElement("a");
    link.className = "btn btn-primary btn-sm";
    link.href = resolveAsset(promo.href || "aktualnosci/");
    link.textContent = promo.cta || "Zobacz";

    body.appendChild(closeBtn);
    body.appendChild(eyebrow);
    body.appendChild(title);
    body.appendChild(text);
    body.appendChild(link);

    toast.appendChild(media);
    toast.appendChild(body);
    document.body.appendChild(toast);
    currentToast = toast;
  }

  function tryShowPromo() {
    let hasConsent = false;
    try {
      hasConsent = Boolean(localStorage.getItem("kawonia-cookie-consent-v1"));
    } catch (err) {
      hasConsent = true;
    }
    if (!hasConsent) return;
    const livePromo = window.KawoniaCMS && window.KawoniaCMS.state && window.KawoniaCMS.state.global
      ? window.KawoniaCMS.state.global.promo
      : DEFAULT_PROMO;
    showPromo(livePromo || DEFAULT_PROMO);
  }

  window.setTimeout(tryShowPromo, 1100);
  window.addEventListener("kawonia:cookies-saved", function () {
    window.setTimeout(tryShowPromo, 700);
  });

  window.addEventListener("kawonia:cms-updated", function (e) {
    if (!e.detail || e.detail.key !== "global") return;
    const g = e.detail.data;
    if (g && Array.isArray(g.openingHours)) {
      updateLiveStatus(g.openingHours);
    }
    if (g && g.promo) {
      tryShowPromo();
    }
  });
})();

/* ==========================================================================
   11. Scroll Reveal Animations
   ========================================================================== */
(function initScrollReveals() {
  const targets = document.querySelectorAll(".reveal");
  if (!targets.length) return;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("is-visible"); });
    return;
  }

  const observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.02, rootMargin: "100px 0px 80px 0px" }
  );

  targets.forEach(function (el, idx) {
    el.style.setProperty("--reveal-delay", Math.min(idx * 0.04, 0.2) + "s");
    observer.observe(el);
  });
})();

/* ==========================================================================
   12. Opinie Page: Interactive Star Picker, Filters & Local Review Submission
   ========================================================================== */
(function initReviewsPage() {
  const feed = document.getElementById("reviews-feed");
  const form = document.getElementById("review-form");
  const filterBar = document.querySelector("[data-reviews-filter]");
  if (!feed && !form) return;

  const STORAGE_KEY = "kawonia-user-reviews-v1";
  const LABELS = {
    1: "1 / 5 — Wymaga poprawy",
    2: "2 / 5 — Przeciętnie",
    3: "3 / 5 — W porządku",
    4: "4 / 5 — Bardzo dobrze",
    5: "5 / 5 — Wyjątkowo!",
  };

  let activeFilter = "all";
  let pendingPhotoDataUrl = "";

  function initialsFrom(name) {
    const parts = String(name || "G").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "K";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function loadUserReviews() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function saveUserReviews(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch (err) {
      /* Ignore storage quota errors cleanly */
    }
  }

  function updateCounts(userCount) {
    document.querySelectorAll("[data-user-reviews-count]").forEach(function (el) {
      el.textContent = String(userCount);
    });
  }

  function buildReviewElement(entry) {
    const article = document.createElement("article");
    article.className = "review-card glass-panel is-user-review";
    article.dataset.reviewCat = "user";

    const head = document.createElement("div");
    head.className = "review-head";

    const authorWrap = document.createElement("div");
    authorWrap.className = "review-author-wrap";

    const avatar = document.createElement("span");
    avatar.className = "review-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.textContent = initialsFrom(entry.author);

    const metaWrap = document.createElement("div");
    const authorStrong = document.createElement("strong");
    authorStrong.className = "review-author";
    authorStrong.textContent = entry.author || "Gość Kawonii";

    const metaSpan = document.createElement("span");
    metaSpan.className = "review-meta";
    metaSpan.textContent = "Dodano na stronie · podgląd lokalny";

    metaWrap.appendChild(authorStrong);
    metaWrap.appendChild(metaSpan);
    authorWrap.appendChild(avatar);
    authorWrap.appendChild(metaWrap);

    const ratingCol = document.createElement("div");
    ratingCol.className = "review-rating-col";

    const starsVal = Math.min(5, Math.max(1, Number(entry.rating || 5)));
    const starsSpan = document.createElement("span");
    starsSpan.className = "review-stars";
    starsSpan.setAttribute("aria-label", "Ocena " + starsVal + " na 5");
    starsSpan.textContent = "★".repeat(starsVal) + "☆".repeat(5 - starsVal);

    const dateSpan = document.createElement("span");
    dateSpan.className = "review-date";
    dateSpan.textContent = entry.dateLabel || "Dzisiaj";

    ratingCol.appendChild(starsSpan);
    ratingCol.appendChild(dateSpan);

    head.appendChild(authorWrap);
    head.appendChild(ratingCol);
    article.appendChild(head);

    const textP = document.createElement("p");
    textP.className = "review-text";
    textP.textContent = entry.comment || "";
    article.appendChild(textP);

    const hasTags = Array.isArray(entry.tags) && entry.tags.length > 0;
    const hasPhoto = typeof entry.photo === "string" && entry.photo.startsWith("data:image/");
    if (hasTags || hasPhoto) {
      const bottom = document.createElement("div");
      bottom.className = "review-bottom-row";

      if (hasTags) {
        const sub = document.createElement("div");
        sub.className = "review-subratings";
        entry.tags.forEach(function (tag) {
          const span = document.createElement("span");
          span.textContent = String(tag);
          sub.appendChild(span);
        });
        bottom.appendChild(sub);
      }

      if (hasPhoto) {
        const photoWrap = document.createElement("div");
        photoWrap.className = "review-inline-photo";
        const img = document.createElement("img");
        img.src = entry.photo;
        img.alt = "Zdjęcie dodane do opinii";
        img.width = 120;
        img.height = 90;
        const cap = document.createElement("span");
        cap.textContent = "Załączone zdjęcie";
        photoWrap.appendChild(img);
        photoWrap.appendChild(cap);
        bottom.appendChild(photoWrap);
      }

      article.appendChild(bottom);
    }

    return article;
  }

  function applyFilter(filter) {
    activeFilter = filter || "all";
    if (!feed) return;
    feed.querySelectorAll(".review-card").forEach(function (card) {
      const cat = card.dataset.reviewCat || "kawa";
      const show = activeFilter === "all" || cat === activeFilter || (activeFilter === "user" && card.classList.contains("is-user-review"));
      card.classList.toggle("is-hidden", !show);
    });
  }

  // Hydrate previously added local reviews
  const existing = loadUserReviews();
  updateCounts(existing.length);
  if (feed && existing.length) {
    for (let i = existing.length - 1; i >= 0; i -= 1) {
      feed.prepend(buildReviewElement(existing[i]));
    }
  }

  if (filterBar) {
    filterBar.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBar.querySelectorAll("[data-filter]").forEach(function (b) {
          const isMatch = b === btn;
          b.classList.toggle("is-active", isMatch);
          b.setAttribute("aria-pressed", isMatch ? "true" : "false");
        });
        applyFilter(btn.dataset.filter || "all");
      });
    });
  }

  if (feed) {
    feed.addEventListener("click", function (e) {
      const photoBox = e.target.closest(".review-inline-photo");
      if (!photoBox) return;
      const img = photoBox.querySelector("img");
      const cap = photoBox.querySelector("span");
      const dialog = document.querySelector(".lightbox-dialog");
      if (!img || !dialog || typeof dialog.showModal !== "function") return;
      const dImg = dialog.querySelector("img");
      const dCap = dialog.querySelector(".lightbox-caption");
      const dCount = dialog.querySelector(".lightbox-counter");
      if (dImg) {
        dImg.src = img.src;
        dImg.alt = img.alt || "";
      }
      if (dCap) dCap.textContent = cap ? cap.textContent : img.alt || "";
      if (dCount) dCount.textContent = "Zdjęcie przy opinii";
      dialog.showModal();
    });
  }

  // Star picker + tags + compressed photo preview
  if (form) {
    const picker = form.querySelector("[data-star-picker]");
    const starBtns = picker ? Array.from(picker.querySelectorAll("[data-star-value]")) : [];
    const starLabel = form.querySelector("[data-star-label]");
    const ratingInput = form.querySelector('input[name="rating"]');
    const photoInput = form.querySelector('input[name="photo"]');
    const fileNameEl = form.querySelector("[data-review-file-name]");
    const previewWrap = form.querySelector("[data-review-photo-preview]");
    const previewImg = previewWrap ? previewWrap.querySelector("img") : null;
    const clearPhotoBtn = form.querySelector("[data-review-photo-clear]");
    const statusEl = document.getElementById("review-form-status");

    let selectedRating = 5;

    function paintStars(hoverVal) {
      const litUntil = hoverVal || selectedRating;
      starBtns.forEach(function (btn) {
        const val = Number(btn.dataset.starValue || 0);
        btn.classList.toggle("is-lit", val <= litUntil);
        btn.setAttribute("aria-checked", val === selectedRating ? "true" : "false");
      });
      if (starLabel) starLabel.textContent = LABELS[litUntil] || (litUntil + " / 5");
    }

    starBtns.forEach(function (btn) {
      const val = Number(btn.dataset.starValue || 5);
      btn.addEventListener("pointerenter", function () { paintStars(val); });
      btn.addEventListener("click", function () {
        selectedRating = val;
        if (ratingInput) ratingInput.value = String(val);
        paintStars(0);
      });
    });

    if (picker) {
      picker.addEventListener("pointerleave", function () { paintStars(0); });
    }
    paintStars(0);

    form.querySelectorAll("[data-tag-chip]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        const next = !chip.classList.contains("is-selected");
        chip.classList.toggle("is-selected", next);
        chip.setAttribute("aria-pressed", next ? "true" : "false");
      });
    });

    function clearPhoto() {
      pendingPhotoDataUrl = "";
      if (photoInput) photoInput.value = "";
      if (fileNameEl) fileNameEl.textContent = "Nie wybrano zdjęcia";
      if (previewWrap) previewWrap.hidden = true;
      if (previewImg) previewImg.removeAttribute("src");
    }

    if (clearPhotoBtn) clearPhotoBtn.addEventListener("click", clearPhoto);

    if (photoInput) {
      photoInput.addEventListener("change", function () {
        const file = photoInput.files && photoInput.files[0];
        if (!file || !file.type.startsWith("image/")) {
          clearPhoto();
          return;
        }
        if (fileNameEl) fileNameEl.textContent = file.name;
        const reader = new FileReader();
        reader.onload = function () {
          const img = new Image();
          img.onload = function () {
            try {
              const maxSide = 420;
              const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
              const c = document.createElement("canvas");
              c.width = Math.max(1, Math.round(img.width * scale));
              c.height = Math.max(1, Math.round(img.height * scale));
              const cx = c.getContext("2d");
              cx.drawImage(img, 0, 0, c.width, c.height);
              pendingPhotoDataUrl = c.toDataURL("image/jpeg", 0.78);
              if (previewImg) previewImg.src = pendingPhotoDataUrl;
              if (previewWrap) previewWrap.hidden = false;
            } catch (err) {
              clearPhoto();
            }
          };
          img.src = String(reader.result || "");
        };
        reader.readAsDataURL(file);
      });
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const honeypot = form.querySelector('[name="website"]');
      if (honeypot && honeypot.value) return;

      if (!form.checkValidity()) {
        form.reportValidity();
        if (statusEl) {
          statusEl.textContent = "Wpisz imię oraz krótką treść opinii.";
          statusEl.dataset.state = "error";
        }
        return;
      }

      const author = (form.querySelector('[name="author"]').value || "").trim();
      const comment = (form.querySelector('[name="comment"]').value || "").trim();
      const tags = Array.from(form.querySelectorAll("[data-tag-chip].is-selected")).map(function (el) {
        return el.dataset.tagChip || el.textContent.trim();
      });

      const entry = {
        author: author,
        rating: selectedRating,
        comment: comment,
        tags: tags,
        photo: pendingPhotoDataUrl,
        dateLabel: "Przed chwilą",
      };

      if (window.KawoniaCMS && typeof window.KawoniaCMS.submitReview === "function") {
        await window.KawoniaCMS.submitReview(entry);
      }

      const list = loadUserReviews();
      list.unshift(entry);
      saveUserReviews(list);
      updateCounts(list.length);

      if (feed) {
        const node = buildReviewElement(entry);
        feed.prepend(node);
        applyFilter("all");
        if (filterBar) {
          filterBar.querySelectorAll("[data-filter]").forEach(function (b) {
            const isAll = b.dataset.filter === "all";
            b.classList.toggle("is-active", isAll);
            b.setAttribute("aria-pressed", isAll ? "true" : "false");
          });
        }
      }

      form.reset();
      selectedRating = 5;
      if (ratingInput) ratingInput.value = "5";
      paintStars(0);
      clearPhoto();
      form.querySelectorAll("[data-tag-chip]").forEach(function (chip, idx) {
        const on = idx === 0;
        chip.classList.toggle("is-selected", on);
        chip.setAttribute("aria-pressed", on ? "true" : "false");
      });

      if (statusEl) {
        statusEl.textContent = "Dziękujemy! Twoja opinia pojawiła się na liście poniżej (w kolejnym etapie podepniemy zapis w bazie Firestore).";
        statusEl.dataset.state = "success";
      }
    });
  }
})();

/* ==========================================================================
   13. Cookie Consent Banner, Customize Modal & Google Maps Consent Gate
   ========================================================================== */
(function initCookieConsent() {
  const STORAGE_KEY = "kawonia-cookie-consent-v1";
  let bannerEl = null;

  function readConsent() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  function applyExternalMapConsent(consent) {
    const mapWrap = document.querySelector("[data-map-embed]");
    if (!mapWrap) return;
    const iframe = mapWrap.querySelector("iframe[data-consent-src]");
    const gate = mapWrap.querySelector("[data-map-consent-gate]");
    const allowed = Boolean(consent && consent.functional);

    if (allowed) {
      if (iframe && iframe.dataset.consentSrc && iframe.getAttribute("src") !== iframe.dataset.consentSrc) {
        iframe.src = iframe.dataset.consentSrc;
      }
      if (gate) gate.hidden = true;
    } else {
      if (iframe && iframe.getAttribute("src") !== "about:blank") {
        iframe.src = "about:blank";
      }
      if (gate) gate.hidden = false;
    }
  }

  function saveConsent(functional, analytics) {
    const pref = {
      necessary: true,
      functional: Boolean(functional),
      analytics: Boolean(analytics),
      updatedAt: new Date().toISOString(),
      version: 1,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pref));
    } catch (err) {
      /* ignore */
    }
    applyExternalMapConsent(pref);
    if (bannerEl) {
      bannerEl.remove();
      bannerEl = null;
    }
    window.dispatchEvent(new CustomEvent("kawonia:cookies-saved", { detail: pref }));
  }

  function openBanner(expandCustomize) {
    if (bannerEl) bannerEl.remove();
    const current = readConsent();

    const banner = document.createElement("aside");
    banner.className = "cookie-banner glass-panel";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-modal", "false");
    banner.setAttribute("aria-labelledby", "cookie-banner-title");

    banner.innerHTML =
      '<div class="cookie-banner-main">' +
        '<div class="cookie-banner-copy">' +
          '<p class="eyebrow" style="margin-bottom:0.25rem">Prywatność i pliki cookies</p>' +
          '<h2 id="cookie-banner-title" class="cookie-banner-title">Szanujemy Twoją prywatność w Kawonii</h2>' +
          '<p class="cookie-banner-text">Strona zapisuje w pamięci przeglądarki dane niezbędne do działania (Twój wybór cookies, lokalne pieczątki karty stałego klienta oraz podgląd opinii) i łączy się z Firebase w celu pobrania aktualnej oferty. Za Twoją zgodą ładujemy również osadzoną mapę Google Maps.</p>' +
        '</div>' +
        '<div class="cookie-banner-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" data-cookie-accept>Akceptuj wszystkie</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-cookie-customize-btn aria-expanded="false">Dostosuj</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-cookie-essential>Tylko niezbędne</button>' +
        '</div>' +
      '</div>' +
      '<div class="cookie-customize" data-cookie-customize hidden>' +
        '<div class="cookie-option">' +
          '<div class="cookie-option-info">' +
            '<strong>Niezbędne (techniczne i funkcje strony)</strong>' +
            '<p>Zapamiętanie zgody cookies, stanu karty stałego klienta (<code>kawonia-stamps</code>), tymczasowych opinii oraz połączenia z bazą oferty Firebase Firestore.</p>' +
          '</div>' +
          '<span class="cookie-always-on">Zawsze aktywne</span>' +
        '</div>' +
        '<label class="cookie-option cookie-option-toggle">' +
          '<span class="cookie-option-info">' +
            '<strong>Funkcjonalne i mapy zewnętrzne (Google Maps)</strong>' +
            '<p>Pozwala wyświetlić interaktywną mapę dojazdu Google Maps na podstronie Kontakt (usługa Google LLC może stosować własne cookies).</p>' +
          '</span>' +
          '<span class="cookie-switch">' +
            '<input type="checkbox" data-cookie-toggle="functional">' +
            '<span class="cookie-slider" aria-hidden="true"></span>' +
          '</span>' +
        '</label>' +
        '<label class="cookie-option cookie-option-toggle">' +
          '<span class="cookie-option-info">' +
            '<strong>Analityczne i statystyki (opcjonalne)</strong>' +
            '<p>Zgoda pod ewentualne przyszłe anonimowe statystyki odwiedzin. Obecnie strona nie uruchamia reklam ani skryptów śledzących.</p>' +
          '</span>' +
          '<span class="cookie-switch">' +
            '<input type="checkbox" data-cookie-toggle="analytics">' +
            '<span class="cookie-slider" aria-hidden="true"></span>' +
          '</span>' +
        '</label>' +
        '<div class="cookie-customize-footer">' +
          '<button type="button" class="btn btn-primary btn-sm" data-cookie-save>Zapisz wybrane ustawienia</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(banner);
    bannerEl = banner;

    const customPanel = banner.querySelector("[data-cookie-customize]");
    const customBtn = banner.querySelector("[data-cookie-customize-btn]");
    const funcInput = banner.querySelector('[data-cookie-toggle="functional"]');
    const analInput = banner.querySelector('[data-cookie-toggle="analytics"]');

    if (funcInput) funcInput.checked = current ? Boolean(current.functional) : false;
    if (analInput) analInput.checked = current ? Boolean(current.analytics) : false;

    function toggleCustom(open) {
      if (!customPanel || !customBtn) return;
      customPanel.hidden = !open;
      customBtn.setAttribute("aria-expanded", open ? "true" : "false");
    }

    if (expandCustomize) toggleCustom(true);

    customBtn.addEventListener("click", function () {
      toggleCustom(customPanel.hidden);
    });

    banner.querySelector("[data-cookie-accept]").addEventListener("click", function () {
      saveConsent(true, true);
    });
    banner.querySelector("[data-cookie-essential]").addEventListener("click", function () {
      saveConsent(false, false);
    });
    banner.querySelector("[data-cookie-save]").addEventListener("click", function () {
      saveConsent(funcInput ? funcInput.checked : false, analInput ? analInput.checked : false);
    });
  }

  // Initialize map consent state immediately
  const initialConsent = readConsent();
  applyExternalMapConsent(initialConsent);

  const enableMapBtn = document.querySelector("[data-enable-map-consent]");
  if (enableMapBtn) {
    enableMapBtn.addEventListener("click", function () {
      const existing = readConsent();
      saveConsent(true, existing ? Boolean(existing.analytics) : false);
    });
  }

  // Footer "Ustawienia cookies" button(s)
  document.querySelectorAll("[data-open-cookie-settings]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      openBanner(true);
    });
  });

  // Auto-show on first visit
  if (!initialConsent) {
    window.setTimeout(function () {
      if (!readConsent()) openBanner(false);
    }, 550);
  }
})();
