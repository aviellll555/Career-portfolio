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
const story = document.querySelector("[data-story]");
const isoStage = document.querySelector("[data-iso-stage]");
const stageCards = Array.from(document.querySelectorAll("[data-stage-card]"));
const stageButtons = Array.from(document.querySelectorAll("[data-stage-btn]"));
const STAGE_BY_ID = { ch1: "a", ch2: "b", ch3: "c", qc: "d" };
let activeStage = "a";
let jumping = false;

function headerHeight() {
  return document.querySelector(".site-header")?.getBoundingClientRect().height || 76;
}

function stickyStageOffset() {
  if (!isoStage || window.innerWidth >= 900) return 0;
  return isoStage.getBoundingClientRect().height;
}

function jumpOffset() {
  return headerHeight() + stickyStageOffset() + 40;
}

function setStage(stage) {
  if (!story || !stage) return;
  activeStage = stage;
  story.setAttribute("data-stage", stage);
  stageCards.forEach((card) => {
    card.classList.toggle("is-active", card.dataset.stageCard === stage);
  });
  stageButtons.forEach((button) => {
    const on = button.dataset.stageBtn === stage;
    button.classList.toggle("is-active", on);
    button.setAttribute("aria-selected", String(on));
  });
  document.querySelectorAll(".iso-pin").forEach((pin) => {
    const id = pin.getAttribute("data-pin");
    pin.classList.toggle("is-active", STAGE_BY_ID[id] === stage);
  });
}

function highlightTarget(id) {
  document.querySelectorAll(".is-target").forEach((el) => el.classList.remove("is-target"));
  const target = document.getElementById(id);
  if (!target) return;
  target.classList.add("is-target");
  window.setTimeout(() => target.classList.remove("is-target"), reduceMotion ? 0 : 2200);
}

function jumpToChapter(id) {
  const target = document.getElementById(id);
  if (!target) return;
  const stage = STAGE_BY_ID[id];
  if (stage) setStage(stage);
  jumping = true;
  const top = target.getBoundingClientRect().top + window.scrollY - jumpOffset();
  window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion ? "auto" : "smooth" });
  highlightTarget(id);
  history.replaceState(null, "", `#${id}`);
  window.setTimeout(() => {
    jumping = false;
    updateStageFromScroll();
  }, reduceMotion ? 40 : 700);
}

function readingLine() {
  const top = jumpOffset();
  return top + Math.min(96, Math.max(36, (window.innerHeight - top) * 0.16));
}

function updateStageFromScroll() {
  if (!stageCards.length || jumping) return;
  const line = readingLine();
  const first = stageCards[0];
  const last = stageCards[stageCards.length - 1];
  const firstRect = first.getBoundingClientRect();
  const lastRect = last.getBoundingClientRect();
  const storyRect = story?.getBoundingClientRect();

  if (!storyRect || storyRect.bottom < headerHeight() + 40) {
    setStage(last.dataset.stageCard);
    return;
  }

  if (firstRect.top > line) {
    setStage(first.dataset.stageCard);
    return;
  }

  let active = first;
  stageCards.forEach((card) => {
    if (card.getBoundingClientRect().top <= line) active = card;
  });

  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 12;
  if (atBottom && lastRect.top < window.innerHeight) {
    active = last;
  }

  setStage(active.dataset.stageCard);
}

document.querySelectorAll("[data-pin], [data-jump]").forEach((control) => {
  control.addEventListener("click", (event) => {
    const id = control.getAttribute("data-pin") || control.getAttribute("data-jump");
    if (!id || !document.getElementById(id)) return;
    event.preventDefault();
    jumpToChapter(id);
  });
});

if (stageCards.length) {
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      () => updateStageFromScroll(),
      { root: null, threshold: [0, 0.1, 0.25, 0.5, 0.75, 1], rootMargin: "-20% 0px -35% 0px" }
    );
    stageCards.forEach((card) => observer.observe(card));
  }
  window.addEventListener("scroll", updateStageFromScroll, { passive: true });
  window.addEventListener("resize", updateStageFromScroll);
  updateStageFromScroll();
}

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
