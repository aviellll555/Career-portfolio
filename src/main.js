const menuBtn = document.querySelector("[data-menu-btn]");
const menu = document.getElementById("mobile-menu");
const menuLabel = menuBtn?.querySelector("[data-menu-label]");

function setMenuOpen(open) {
  if (!menuBtn || !menu || !menuLabel) return;
  menuBtn.setAttribute("aria-expanded", String(open));
  menu.hidden = !open;
  menuLabel.textContent = open ? "סגירה" : "תפריט";
}

if (menuBtn && menu) {
  menuBtn.addEventListener("click", () => {
    setMenuOpen(menuBtn.getAttribute("aria-expanded") !== "true");
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !menu.hidden) {
      setMenuOpen(false);
      menuBtn.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !menuBtn.contains(event.target)) {
      setMenuOpen(false);
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860 && !menu.hidden) setMenuOpen(false);
  });
}

const navLinks = Array.from(document.querySelectorAll("[data-nav] a[href^='#']"));
if (navLinks.length && "IntersectionObserver" in window) {
  const map = {};
  navLinks.forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    (map[id] ||= []).push(link);
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => link.removeAttribute("aria-current"));
        (map[entry.target.id] || []).forEach((link) => {
          link.setAttribute("aria-current", "true");
        });
      });
    },
    { rootMargin: "-35% 0px -60% 0px" }
  );

  Object.keys(map).forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function highlightTarget(id) {
  document.querySelectorAll(".is-target").forEach((el) => el.classList.remove("is-target"));
  const target = document.getElementById(id);
  if (!target) return;
  target.classList.add("is-target");
  window.setTimeout(() => target.classList.remove("is-target"), reduceMotion ? 0 : 2200);
}

document.querySelectorAll("[data-pin]").forEach((pin) => {
  pin.addEventListener("click", (event) => {
    const id = pin.getAttribute("data-pin");
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    highlightTarget(id);
    history.replaceState(null, "", `#${id}`);
  });
});

const caseTabs = Array.from(document.querySelectorAll("[data-case-tab]"));
const caseCards = Array.from(document.querySelectorAll(".case-card"));
const caseGrid = document.getElementById("case-grid");
const casesMore = document.querySelector("[data-cases-more]");
const PREVIEW_COUNT = 6;
let caseFilter = "all";
let casesExpanded = false;

function visibleCaseCards() {
  return caseCards.filter((card) => caseFilter === "all" || card.dataset.group === caseFilter);
}

function renderCases() {
  const visible = visibleCaseCards();
  const showAll = casesExpanded || visible.length <= PREVIEW_COUNT;
  visible.forEach((card, index) => {
    card.hidden = !(showAll || index < PREVIEW_COUNT);
  });
  caseCards.forEach((card) => {
    if (!visible.includes(card)) card.hidden = true;
  });

  if (casesMore) {
    const needsToggle = visible.length > PREVIEW_COUNT;
    casesMore.hidden = !needsToggle;
    casesMore.setAttribute("aria-expanded", String(casesExpanded && needsToggle));
    casesMore.textContent = casesExpanded
      ? "הצג פחות"
      : `הצג את כל המקרים (${visible.length})`;
  }

  const activeTab = caseTabs.find((tab) => tab.dataset.caseTab === caseFilter);
  if (caseGrid && activeTab) caseGrid.setAttribute("aria-labelledby", activeTab.id);
}

caseTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    caseFilter = tab.dataset.caseTab;
    casesExpanded = false;
    caseTabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    renderCases();
  });

  tab.addEventListener("keydown", (event) => {
    const index = caseTabs.indexOf(tab);
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const delta = event.key === "ArrowLeft" ? 1 : -1;
    const next = caseTabs[(index + delta + caseTabs.length) % caseTabs.length];
    next.focus();
    next.click();
  });
});

if (casesMore) {
  casesMore.addEventListener("click", () => {
    casesExpanded = !casesExpanded;
    renderCases();
    if (!casesExpanded) {
      document.getElementById("cases")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }
  });
}

renderCases();

const gallery = document.querySelector("[data-gallery]");
const galleryCards = Array.from(document.querySelectorAll(".gallery-card"));
const projectFilters = Array.from(document.querySelectorAll("[data-project-filter]"));
const galleryPrev = document.querySelector("[data-gallery-prev]");
const galleryNext = document.querySelector("[data-gallery-next]");

function galleryStep() {
  const card = gallery?.querySelector(".gallery-card:not([hidden])");
  return card ? card.getBoundingClientRect().width + 16 : 320;
}

function scrollGallery(direction) {
  if (!gallery) return;
  const rtl = getComputedStyle(gallery).direction === "rtl";
  const delta = galleryStep() * direction * (rtl ? -1 : 1);
  gallery.scrollBy({ left: delta, behavior: reduceMotion ? "auto" : "smooth" });
}

galleryPrev?.addEventListener("click", () => scrollGallery(-1));
galleryNext?.addEventListener("click", () => scrollGallery(1));

projectFilters.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.projectFilter;
    projectFilters.forEach((item) => {
      const active = item === button;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-pressed", String(active));
    });
    galleryCards.forEach((card) => {
      card.hidden = !(filter === "all" || card.dataset.company === filter);
    });
    if (gallery) gallery.scrollTo({ left: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });
});

const lightbox = document.getElementById("lightbox");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCap = document.getElementById("lightbox-cap");
const lightboxDialog = lightbox?.querySelector(".lightbox-dialog");
let lightboxTrigger = null;

function lightboxFocusables() {
  if (!lightbox) return [];
  return Array.from(lightbox.querySelectorAll("button, [href], img, [tabindex]:not([tabindex='-1'])")).filter(
    (el) => !el.hasAttribute("disabled") && el.offsetParent !== null
  );
}

function openLightbox(trigger) {
  if (!lightbox || !lightboxImg || !lightboxCap || !lightboxDialog) return;
  lightboxTrigger = trigger;
  lightboxImg.src = trigger.dataset.lightbox;
  lightboxImg.alt = trigger.dataset.caption || "";
  lightboxCap.textContent = trigger.dataset.caption || "";
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  lightboxDialog.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.classList.remove("lightbox-open");
  lightboxImg.removeAttribute("src");
  lightboxTrigger?.focus();
}

document.querySelectorAll("[data-lightbox]").forEach((button) => {
  button.addEventListener("click", () => openLightbox(button));
});

lightbox?.querySelectorAll("[data-lightbox-close]").forEach((el) => {
  el.addEventListener("click", closeLightbox);
});

document.addEventListener("keydown", (event) => {
  if (!lightbox || lightbox.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeLightbox();
    return;
  }
  if (event.key !== "Tab") return;
  const items = lightboxFocusables();
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});
