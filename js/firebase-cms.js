/**
 * Kawonia — Firebase Firestore CMS & Reservations Layer
 * Zero-build Modular Web SDK (v11) connecting to project `kawonia-cc7ca`.
 * Reads `siteContent/global` and `siteContent/<pageKey>` via real-time `onSnapshot`
 * so edits made from the future Admin Panel appear live on the site without rebuilds.
 */

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import {
  getFirestore,
  doc,
  onSnapshot,
  collection,
  addDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

const FIREBASE_CONFIG = {
  projectId: "kawonia-cc7ca",
  appId: "1:1010882620926:web:e3cb228da7df04828264af",
  storageBucket: "kawonia-cc7ca.firebasestorage.app",
  apiKey: "AIzaSyCmDKeofCWk0t2uODmmOI5P5hITeJHVZTs",
  authDomain: "kawonia-cc7ca.firebaseapp.com",
  messagingSenderId: "1010882620926",
};

// Default Standard Firestore database ID (`(default)`), or update if named Enterprise DB is created.
const FIRESTORE_DATABASE_ID = "(default)";

function getBasePath() {
  const script = document.querySelector('script[src*="js/main.js"], script[src*="js/firebase-cms.js"]');
  if (!script) return "";
  return script.getAttribute("src").replace(/js\/(?:main|firebase-cms)\.js$/, "");
}

const BASE_PATH = getBasePath();

function resolveAssetUrl(pathOrUrl) {
  if (!pathOrUrl || typeof pathOrUrl !== "string") return "";
  if (/^(https?:)?\/\//i.test(pathOrUrl) || pathOrUrl.startsWith("data:")) {
    return pathOrUrl;
  }
  return BASE_PATH + pathOrUrl.replace(/^\/+/, "");
}

function getNestedValue(obj, path) {
  return path.split(".").reduce(function (acc, key) {
    return acc && acc[key] !== undefined ? acc[key] : undefined;
  }, obj);
}

let db = null;
let firestoreAvailable = false;

try {
  const app = initializeApp(FIREBASE_CONFIG);
  db = FIRESTORE_DATABASE_ID === "(default)"
    ? getFirestore(app)
    : getFirestore(app, FIRESTORE_DATABASE_ID);
  firestoreAvailable = true;
} catch (err) {
  firestoreAvailable = false;
}

const cmsState = {
  global: null,
  page: null,
  pageKey: document.body ? document.body.dataset.page || "" : "",
};

function applyCmsFields(rootKey, data) {
  if (!data || typeof data !== "object") return;

  // Text bindings: data-cms="home.title" or data-cms="global.address"
  document.querySelectorAll("[data-cms]").forEach(function (el) {
    const attr = el.dataset.cms || "";
    if (!attr.startsWith(rootKey + ".")) return;
    const fieldPath = attr.slice(rootKey.length + 1);
    const value = getNestedValue(data, fieldPath);
    if (typeof value === "string" && value.trim() !== "") {
      el.textContent = value;
    }
  });

  // Image bindings: data-cms-img="home.heroImage"
  document.querySelectorAll("[data-cms-img]").forEach(function (el) {
    const attr = el.dataset.cmsImg || "";
    if (!attr.startsWith(rootKey + ".")) return;
    const fieldPath = attr.slice(rootKey.length + 1);
    const value = getNestedValue(data, fieldPath);
    if (typeof value === "string" && value.trim() !== "") {
      el.src = resolveAssetUrl(value);
    }
    const altKey = el.dataset.cmsAlt;
    if (altKey && altKey.startsWith(rootKey + ".")) {
      const altVal = getNestedValue(data, altKey.slice(rootKey.length + 1));
      if (typeof altVal === "string") el.alt = altVal;
    }
  });

  // Page background binding: data-cms-bg="home"
  if (rootKey === "global" && data.backgrounds) {
    document.querySelectorAll("[data-cms-bg]").forEach(function (el) {
      const key = el.dataset.cmsBg;
      if (key && data.backgrounds[key]) {
        el.src = resolveAssetUrl(data.backgrounds[key]);
      }
    });
  }

  // Dynamic repeatable lists
  if (rootKey === "aktualnosci" && Array.isArray(data.offers)) {
    const offersList = document.querySelector('[data-cms-list="aktualnosci.offers"]');
    if (offersList) {
      offersList.textContent = "";
      data.offers.forEach(function (line) {
        const li = document.createElement("li");
        li.textContent = String(line);
        offersList.appendChild(li);
      });
    }
  }

  if (rootKey === "onas" && Array.isArray(data.storyParagraphs)) {
    const storyWrap = document.querySelector('[data-cms-list="onas.storyParagraphs"]');
    if (storyWrap) {
      storyWrap.textContent = "";
      data.storyParagraphs.forEach(function (text) {
        const p = document.createElement("p");
        p.textContent = String(text);
        storyWrap.appendChild(p);
      });
    }
  }

  if ((rootKey === "kawiarnia" || rootKey === "kwiaciarnia") && Array.isArray(data.categories)) {
    renderMenuFromCms(rootKey, data.categories);
  }

  if (rootKey === "galeria" && Array.isArray(data.items)) {
    renderGalleryFromCms(data.items);
  }

  window.dispatchEvent(
    new CustomEvent("kawonia:cms-updated", {
      detail: { key: rootKey, data: data, state: cmsState },
    })
  );
}

function renderMenuFromCms(pageKey, categories) {
  const grid = document.querySelector('[data-cms-menu="' + pageKey + '"]');
  if (!grid || !categories.length) return;

  grid.textContent = "";
  const leftCol = document.createElement("div");
  const rightCol = document.createElement("div");
  const splitIndex = Math.ceil(categories.length / 2);

  categories.forEach(function (cat, idx) {
    const section = document.createElement("div");
    section.className = "menu-category";
    section.dataset.category = cat.id || "cat-" + idx;

    const h2 = document.createElement("h2");
    h2.textContent = cat.name || "";
    section.appendChild(h2);

    const ul = document.createElement("ul");
    ul.className = "price-list";

    (cat.items || []).forEach(function (item) {
      const li = document.createElement("li");

      const nameSpan = document.createElement("span");
      nameSpan.className = "item-name";
      nameSpan.textContent = item.name || "";
      li.appendChild(nameSpan);

      if (item.tag) {
        const tagSpan = document.createElement("span");
        tagSpan.className = "item-tag";
        tagSpan.textContent = item.tag;
        li.appendChild(tagSpan);
      }

      const dotsSpan = document.createElement("span");
      dotsSpan.className = "item-dots";
      dotsSpan.setAttribute("aria-hidden", "true");
      li.appendChild(dotsSpan);

      const priceSpan = document.createElement("span");
      priceSpan.className = "item-price";
      priceSpan.textContent = item.price || "";
      li.appendChild(priceSpan);

      if (item.note) {
        const noteSpan = document.createElement("span");
        noteSpan.className = "item-note";
        noteSpan.textContent = item.note;
        li.appendChild(noteSpan);
      }

      ul.appendChild(li);
    });

    section.appendChild(ul);
    if (idx < splitIndex) leftCol.appendChild(section);
    else rightCol.appendChild(section);
  });

  grid.appendChild(leftCol);
  grid.appendChild(rightCol);
}

function renderGalleryFromCms(items) {
  const grid = document.querySelector('[data-cms-list="galeria.items"]');
  if (!grid || !items.length) return;

  const categoryLabels = {
    kawa: "Kawa & Desery",
    kwiaty: "Kwiaciarnia",
    klimat: "Klimat",
  };

  grid.textContent = "";
  items.forEach(function (item) {
    const fig = document.createElement("figure");
    fig.className = "gallery-card";
    fig.dataset.category = item.category || "kwiaty";
    fig.tabIndex = 0;

    const img = document.createElement("img");
    img.src = resolveAssetUrl(item.src);
    img.alt = item.alt || item.caption || "Zdjęcie Kawonii";
    img.width = 600;
    img.height = 750;
    img.loading = "lazy";
    img.decoding = "async";
    fig.appendChild(img);

    const cap = document.createElement("figcaption");
    const capText = document.createElement("span");
    capText.textContent = item.caption || item.alt || "";
    const tag = document.createElement("span");
    tag.className = "gallery-card-tag";
    tag.textContent = categoryLabels[item.category] || item.category || "";
    cap.appendChild(capText);
    cap.appendChild(tag);
    fig.appendChild(cap);

    grid.appendChild(fig);
  });
}

function startLiveSync() {
  if (!firestoreAvailable || !db) return;

  try {
    onSnapshot(
      doc(db, "siteContent", "global"),
      function (snap) {
        if (snap.exists()) {
          cmsState.global = snap.data();
          applyCmsFields("global", cmsState.global);
        }
      },
      function () {
        /* Silent graceful fallback when Firestore DB is not yet provisioned */
      }
    );

    if (cmsState.pageKey) {
      onSnapshot(
        doc(db, "siteContent", cmsState.pageKey),
        function (snap) {
          if (snap.exists()) {
            cmsState.page = snap.data();
            applyCmsFields(cmsState.pageKey, cmsState.page);
          }
        },
        function () {
          /* Silent graceful fallback */
        }
      );
    }
  } catch (err) {
    /* Graceful fallback */
  }
}

async function submitReservation(payload) {
  if (!firestoreAvailable || !db) {
    return { ok: false, reason: "offline" };
  }

  try {
    const docRef = await addDoc(collection(db, "reservations"), {
      type: String(payload.type || ""),
      name: String(payload.name || ""),
      phone: String(payload.phone || ""),
      email: String(payload.email || ""),
      date: String(payload.date || ""),
      time: String(payload.time || ""),
      guests: Number(payload.guests || 1),
      notes: String(payload.notes || ""),
      status: "new",
      source: "web",
      createdAt: serverTimestamp(),
    });
    return { ok: true, id: docRef.id };
  } catch (err) {
    return { ok: false, reason: err && err.code ? err.code : "error" };
  }
}

async function submitReview(payload) {
  // Placeholder ready for future Firestore `reviews` collection once security rules and DB are enabled
  void payload;
  return { ok: false, reason: "local-preview" };
}

window.KawoniaCMS = {
  config: FIREBASE_CONFIG,
  state: cmsState,
  resolveAssetUrl: resolveAssetUrl,
  submitReservation: submitReservation,
  submitReview: submitReview,
};

startLiveSync();
