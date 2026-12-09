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
  const bgImg = document.querySelector(".page-bg img");
  const reduceMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointerQuery = window.matchMedia("(pointer: fine)");

  let ticking = false;
  let docHeight = Math.max(0, root.scrollHeight - window.innerHeight);
  let lastProgress = "";
  let lastScrolled = null;

  function measureDocHeight() {
    docHeight = Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function applyScrollFrame() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    const progress = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
    const progressStr = progress.toFixed(4);

    if (progressStr !== lastProgress) {
      root.style.setProperty("--scroll-p", progressStr);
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
      const shift = Math.min(34, y * 0.032);
      bgImg.style.transform = "translate3d(0, -" + shift.toFixed(1) + "px, 0) scale(1.05)";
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

  window.setTimeout(function () {
    const livePromo = window.KawoniaCMS && window.KawoniaCMS.state && window.KawoniaCMS.state.global
      ? window.KawoniaCMS.state.global.promo
      : DEFAULT_PROMO;
    showPromo(livePromo || DEFAULT_PROMO);
  }, 1100);

  window.addEventListener("kawonia:cms-updated", function (e) {
    if (!e.detail || e.detail.key !== "global") return;
    const g = e.detail.data;
    if (g && Array.isArray(g.openingHours)) {
      updateLiveStatus(g.openingHours);
    }
    if (g && g.promo) {
      showPromo(g.promo);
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
    { threshold: 0.08, rootMargin: "0px 0px -4% 0px" }
  );

  targets.forEach(function (el, idx) {
    el.style.setProperty("--reveal-delay", Math.min(idx * 0.04, 0.2) + "s");
    observer.observe(el);
  });
})();
