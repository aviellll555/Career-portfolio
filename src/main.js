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
const waFloat = document.querySelector(".wa-float");
function updateWaFloat() {
  if (!waFloat) return;
  waFloat.classList.toggle("is-visible", window.scrollY > 280);
}
if (waFloat) {
  updateWaFloat();
  window.addEventListener("scroll", updateWaFloat, { passive: true });
}
const story = document.querySelector("[data-story]");
const isoStage = document.querySelector("[data-iso-stage]");
const stageCards = Array.from(document.querySelectorAll("[data-stage-card]"));
const stageButtons = Array.from(document.querySelectorAll("[data-stage-btn]"));
const STAGE_BY_ID = { ch1: "a", ch2: "b", ch3: "c", qc: "d" };
const STAGE_LABELS = {
  a: "שלב A · יסודות וקומת קרקע",
  b: "שלב B · שלד בטון ועגורן",
  c: "שלב C · חיפוי וגמרים",
  d: "שלב D · מגדל מגורים גמור",
};
const stageLabel = document.querySelector("[data-stage-label]");
const stageImages = Array.from(document.querySelectorAll("[data-stage-img]"));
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
  stageImages.forEach((image) => {
    image.classList.toggle("is-active", image.dataset.stageImg === stage);
  });
  if (stageLabel && STAGE_LABELS[stage]) {
    stageLabel.textContent = STAGE_LABELS[stage];
  }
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

document.querySelectorAll("[data-jump]").forEach((control) => {
  control.addEventListener("click", (event) => {
    const id = control.getAttribute("data-jump");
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
const casesEmpty = document.querySelector("[data-cases-empty]");
let caseFilter = caseTabs[0]?.dataset.caseTab || "eng";

function visibleCaseCards() {
  return caseCards.filter((card) => card.dataset.group === caseFilter);
}

function renderCases() {
  const visible = visibleCaseCards();
  visible.forEach((card) => {
    card.hidden = false;
  });
  caseCards.forEach((card) => {
    if (!visible.includes(card)) card.hidden = true;
  });

  if (casesEmpty) casesEmpty.hidden = visible.length > 0;
  if (casesMore) casesMore.hidden = true;

  const activeTab = caseTabs.find((tab) => tab.dataset.caseTab === caseFilter);
  if (caseGrid && activeTab) caseGrid.setAttribute("aria-labelledby", activeTab.id);
}

caseTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    caseFilter = tab.dataset.caseTab;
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

function applyProjectFilter(filter) {
  projectFilters.forEach((item) => {
    const active = item.dataset.projectFilter === filter;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  galleryCards.forEach((card) => {
    card.hidden = card.dataset.company !== filter;
  });
  if (gallery) gallery.scrollTo({ left: 0, behavior: reduceMotion ? "auto" : "smooth" });
}

projectFilters.forEach((button) => {
  button.addEventListener("click", () => {
    applyProjectFilter(button.dataset.projectFilter);
  });
});

if (projectFilters.length) {
  applyProjectFilter(projectFilters[0].dataset.projectFilter);
}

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

function setPageInert(on) {
  Array.from(document.body.children).forEach((el) => {
    if (el === lightbox || el.tagName === "SCRIPT") return;
    if (on) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  });
}

function openLightbox(trigger) {
  if (!lightbox || !lightboxImg || !lightboxCap || !lightboxDialog) return;
  lightboxTrigger = trigger;
  lightboxImg.src = trigger.dataset.lightbox;
  lightboxImg.alt = trigger.dataset.caption || "";
  lightboxCap.textContent = trigger.dataset.caption || "";
  lightbox.hidden = false;
  document.body.classList.add("lightbox-open");
  setPageInert(true);
  lightboxDialog.focus();
}

function closeLightbox() {
  if (!lightbox || lightbox.hidden) return;
  lightbox.hidden = true;
  document.body.classList.remove("lightbox-open");
  setPageInert(false);
  lightboxImg.removeAttribute("src");
  lightboxTrigger?.focus();
}

document.querySelectorAll("[data-lightbox]").forEach((button) => {
  button.addEventListener("click", () => openLightbox(button));
});

const fieldFilters = Array.from(document.querySelectorAll("[data-field-filter]"));
const fieldCards = Array.from(document.querySelectorAll(".field-card"));

function applyFieldFilter(filter) {
  fieldFilters.forEach((item) => {
    const active = item.dataset.fieldFilter === filter;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  let shown = 0;
  fieldCards.forEach((card) => {
    const visible = card.dataset.company === filter;
    card.hidden = !visible;
    if (visible) shown += 1;
  });
  const count = document.querySelector("[data-field-count]");
  if (count) count.textContent = `${shown} תמונות`;
}

fieldFilters.forEach((button) => {
  button.addEventListener("click", () => {
    applyFieldFilter(button.dataset.fieldFilter);
  });
});

if (fieldFilters.length) {
  applyFieldFilter(fieldFilters[0].dataset.fieldFilter);
}

const heroCarousel = document.querySelector("[data-hero-carousel]");
if (heroCarousel) {
  const slides = Array.from(heroCarousel.querySelectorAll("[data-hero-slide]"));
  const dots = Array.from(heroCarousel.querySelectorAll("[data-hero-dot]"));
  let heroIndex = 0;
  let heroTimer = 0;
  let heroUserPaused = false;
  const pauseBtn = heroCarousel.querySelector("[data-hero-pause]");

  function showHero(index) {
    heroIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === heroIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, i) => {
      const active = i === heroIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
    });
  }

  function stopHero() {
    window.clearInterval(heroTimer);
    heroTimer = 0;
  }

  function startHero() {
    if (reduceMotion || heroUserPaused || heroTimer) return;
    heroTimer = window.setInterval(() => showHero(heroIndex + 1), 5200);
  }

  function setHeroPaused(paused) {
    heroUserPaused = paused;
    if (pauseBtn) {
      pauseBtn.setAttribute("aria-pressed", String(paused));
      pauseBtn.textContent = paused ? "הפעלה" : "השהיה";
    }
    if (paused) stopHero();
    else startHero();
  }

  pauseBtn?.addEventListener("click", () => setHeroPaused(!heroUserPaused));
  if (reduceMotion) setHeroPaused(true);

  heroCarousel.querySelector("[data-hero-prev]")?.addEventListener("click", () => {
    stopHero();
    showHero(heroIndex - 1);
  });
  heroCarousel.querySelector("[data-hero-next]")?.addEventListener("click", () => {
    stopHero();
    showHero(heroIndex + 1);
  });
  dots.forEach((dot) => {
    dot.addEventListener("click", () => {
      stopHero();
      showHero(Number(dot.dataset.heroDot));
    });
  });

  heroCarousel.addEventListener("mouseenter", stopHero);
  heroCarousel.addEventListener("mouseleave", startHero);
  heroCarousel.addEventListener("focusin", stopHero);
  heroCarousel.addEventListener("focusout", (event) => {
    if (!heroCarousel.contains(event.relatedTarget)) startHero();
  });

  showHero(0);
  startHero();
}

lightbox?.querySelectorAll("[data-lightbox-close]").forEach((el) => {
  el.addEventListener("click", closeLightbox);
});

const LOGO_DETAILS = {
  "shalom-nathan": {
    kicker: "חברה · ניסיון",
    title: "שלום את נתן",
    role: "מנהל בקרת איכות (2026)",
    desc: "הובלת בקרת איכות, פיקוח בתהליך וליווי מחלקת הבדק בפרויקטי התחדשות עירונית.",
    href: "https://www.shalom-nathan.co.il/",
    linkLabel: "לאתר שלום את נתן",
  },
  "zvi-ron": {
    kicker: "חברה · ניסיון",
    title: "אינג' צבי רון הנדסה ושמאות מקרקעין",
    role: "התמחות בשמאות מקרקעין וליקויי בנייה",
    desc: "עבודה לצד מומחה מטעם בית המשפט בחוות דעת הנדסיות ושמאיות.",
    href: "https://www.zvi-ron.com/",
    linkLabel: "לאתר צבי רון",
  },
  dona: {
    kicker: "חברה · ניסיון",
    title: "דונה",
    role: "מנהל עבודה במחלקת בדק (2023–2024)",
    desc: 'ניהול בדק במרכז ל-6 פרויקטי מגורים (~800 יח"ד) בראש העין ומודיעין.',
    href: "https://www.dona.co.il/",
    linkLabel: "לאתר דונה",
  },
  shitufit: {
    kicker: "חברה · ניסיון",
    title: "שיתופית",
    role: "עוזר מנהל עבודה ועוזר בטיחות (2021–2022)",
    desc: "קבלן ראשי בקריית החינוך רמת אפעל (17 מבני ציבור).",
    href: "https://www.shitufit.co.il/",
    linkLabel: "לאתר שיתופית",
  },
  megurim: {
    kicker: "חברה · ניסיון",
    title: 'מנהלת המגורים של צה"ל',
    role: "ליווי פרויקטים מהצד היזמי",
    desc: 'בדיקות כדאיות, זכויות בנייה ותב"עות, קבלת טופס 4 ומסירות לדיירים.',
    href: "https://www.amutot-megurim.co.il/",
    linkLabel: "לאתר מנהלת המגורים",
  },
  "bar-ilan": {
    kicker: "השכלה והסמכות",
    title: "אוניברסיטת בר-אילן",
    role: "2022–2025 · תואר ראשון (B.A) במדעי החברה, בהתמחות שמאות מקרקעין.",
  },
  "ort-rehovot": {
    kicker: "השכלה והסמכות",
    title: 'מכללת "אורט" רחובות',
    role: "2016–2018 · דיפלומת הנדסאי הנדסת בנייה ואדריכלות (עתודה טכנולוגית טרום השירות הצבאי).",
  },
  "ort-modiin": {
    kicker: "השכלה והסמכות",
    title: 'תיכון "אורט עירוני ד\'", מודיעין',
    role: '2011–2016 · בגרות טכנולוגית מלאה, מגמות אדריכלות (10 יח"ל) ופיזיקה (1 יח"ל).',
  },
  "engineers-assoc": {
    kicker: "השכלה והסמכות",
    title: "איגוד המהנדסים לבנייה ותשתיות",
    role: "2026 · קורס איכות בבנייה",
  },
  "handasa-bagova": {
    kicker: "השכלה והסמכות",
    title: "מכללת הנדסה בגובה",
    role: "2026 · השתלמות בקר בטיחות",
  },
  "appraisers-council": {
    kicker: "השכלה והסמכות",
    title: "מועצת שמאי המקרקעין",
    role: "2025 · בוגר התמחות בשמאות מקרקעין",
  },
  technion: {
    kicker: "השכלה והסמכות",
    title: "הטכניון",
    role: "2024 · ניהול פרויקטים בבנייה",
  },
  "ministry-of-labor": {
    kicker: "השכלה והסמכות",
    title: "משרד העבודה",
    role: "2022–2023 · מאתר ליקויי בנייה – תעודה ממשלתית מטעם משרד העבודה",
  },
  "safety-assistant": {
    kicker: "השכלה והסמכות",
    title: "עוזר בטיחות מוסמך",
    role: "2021 · היחידה ללימודי חוץ",
  },
};

function waitForImages(root) {
  const images = Array.from(root.querySelectorAll("img"));
  return Promise.all(
    images.map((img) =>
      img.complete
        ? Promise.resolve()
        : new Promise((resolve) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", resolve, { once: true });
          })
    )
  );
}

function fillMarqueeGroup(group, viewport) {
  const originals = Array.from(group.children);
  if (!originals.length) return;
  let guard = 0;
  while (group.scrollWidth < viewport.clientWidth + 48 && guard < 8) {
    originals.forEach((node) => {
      const clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.tabIndex = -1;
      clone.querySelectorAll("button, a, [tabindex]").forEach((el) => {
        el.tabIndex = -1;
        el.setAttribute("aria-hidden", "true");
      });
      group.appendChild(clone);
    });
    guard += 1;
  }
}

function initMarquee(marqueeRoot) {
  const marqueeTrack = marqueeRoot.querySelector("[data-marquee-track]");
  const marqueeGroup = marqueeRoot.querySelector("[data-marquee-group]");
  const marqueeViewport = marqueeRoot.querySelector("[data-marquee-viewport]");
  const marqueePopover = marqueeRoot.querySelector("[data-marquee-popover]");
  const marqueeKicker = marqueeRoot.querySelector("[data-marquee-kicker]");
  const marqueeTitle = marqueeRoot.querySelector("[data-marquee-title]");
  const marqueeRole = marqueeRoot.querySelector("[data-marquee-role]");
  const marqueeDesc = marqueeRoot.querySelector("[data-marquee-desc]");
  const marqueeLink = marqueeRoot.querySelector("[data-marquee-link]");
  const marqueeClose = marqueeRoot.querySelector("[data-marquee-close]");
  const marqueeSection = marqueeRoot.closest(".logo-marquee");

  if (!marqueeTrack || !marqueeGroup || !marqueeViewport || !marqueePopover || !marqueeSection) {
    return null;
  }

  let pinnedLogo = null;
  let hoverLogo = null;
  let closeTimer = 0;
  let suppressFocusOpen = false;

  const logoButtons = () => Array.from(marqueeRoot.querySelectorAll("[data-logo]"));

  function setExpanded(id) {
    logoButtons().forEach((button) => {
      button.setAttribute("aria-expanded", String(button.dataset.logo === id && !button.hasAttribute("aria-hidden")));
    });
  }

  function fillPopover(id) {
    const item = LOGO_DETAILS[id];
    if (!item || !marqueeKicker || !marqueeTitle || !marqueeRole || !marqueeDesc || !marqueeLink) return;
    marqueeKicker.textContent = item.kicker;
    marqueeTitle.textContent = item.title;
    marqueeRole.textContent = item.role;
    if (item.desc) {
      marqueeDesc.hidden = false;
      marqueeDesc.textContent = item.desc;
    } else {
      marqueeDesc.hidden = true;
      marqueeDesc.textContent = "";
    }
    if (item.href) {
      marqueeLink.hidden = false;
      marqueeLink.href = item.href;
      marqueeLink.textContent = item.linkLabel;
    } else {
      marqueeLink.hidden = true;
      marqueeLink.removeAttribute("href");
      marqueeLink.textContent = "";
    }
  }

  function popoverFocusables() {
    return Array.from(marqueePopover.querySelectorAll("button, [href]")).filter(
      (el) => !el.hidden && !el.hasAttribute("disabled")
    );
  }

  function openPopover(id, { pin = false, moveFocus = false } = {}) {
    if (!LOGO_DETAILS[id]) return;
    window.clearTimeout(closeTimer);
    fillPopover(id);
    marqueePopover.hidden = false;
    marqueePopover.setAttribute("aria-modal", pin ? "true" : "false");
    marqueeSection.classList.add("is-paused");
    if (pin) pinnedLogo = id;
    hoverLogo = id;
    setExpanded(id);
    if (moveFocus) marqueeClose?.focus();
  }

  function closePopover({ restoreFocus = false } = {}) {
    window.clearTimeout(closeTimer);
    const previous = pinnedLogo || hoverLogo;
    pinnedLogo = null;
    hoverLogo = null;
    marqueePopover.hidden = true;
    marqueePopover.setAttribute("aria-modal", "false");
    marqueeSection.classList.remove("is-paused");
    setExpanded(null);
    if (restoreFocus && previous) {
      suppressFocusOpen = true;
      marqueeGroup.querySelector(`[data-logo="${previous}"]:not([aria-hidden="true"])`)?.focus();
      window.setTimeout(() => {
        suppressFocusOpen = false;
      }, 0);
    }
  }

  function scheduleClose() {
    if (pinnedLogo) return;
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => {
      if (!pinnedLogo && !marqueeRoot.matches(":hover") && !marqueeRoot.contains(document.activeElement)) {
        closePopover();
      }
    }, 120);
  }

  marqueeRoot.addEventListener("pointerover", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    const button = event.target.closest("[data-logo]");
    if (!button || !marqueeRoot.contains(button)) return;
    openPopover(button.dataset.logo, { pin: Boolean(pinnedLogo) });
  });

  marqueeRoot.addEventListener("focusin", (event) => {
    if (suppressFocusOpen) return;
    const button = event.target.closest("[data-logo]");
    if (!button || !marqueeRoot.contains(button)) return;
    openPopover(button.dataset.logo, { pin: Boolean(pinnedLogo) });
  });

  marqueeRoot.addEventListener("pointerleave", (event) => {
    if (event.pointerType && event.pointerType !== "mouse") return;
    scheduleClose();
  });

  marqueeRoot.addEventListener("focusout", (event) => {
    if (marqueeRoot.contains(event.relatedTarget)) return;
    if (pinnedLogo) return;
    scheduleClose();
  });

  marqueeRoot.addEventListener("click", (event) => {
    const closeBtn = event.target.closest("[data-marquee-close]");
    if (closeBtn) {
      closePopover({ restoreFocus: true });
      return;
    }
    const button = event.target.closest("[data-logo]");
    if (!button) return;
    const id = button.dataset.logo;
    if (pinnedLogo === id && window.matchMedia("(pointer: coarse)").matches) {
      closePopover();
      return;
    }
    openPopover(id, { pin: true, moveFocus: true });
  });

  marqueeClose?.addEventListener("click", (event) => {
    event.stopPropagation();
    closePopover({ restoreFocus: true });
  });

  if (!reduceMotion) {
    waitForImages(marqueeRoot).then(() => {
      fillMarqueeGroup(marqueeGroup, marqueeViewport);
      const clone = marqueeGroup.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.querySelectorAll("button").forEach((button) => {
        button.tabIndex = -1;
        button.setAttribute("aria-hidden", "true");
        button.setAttribute("tabindex", "-1");
      });
      marqueeTrack.appendChild(clone);
    });
  }

  const pauseBtn = document.querySelector(`[data-marquee-pause="${marqueeSection.id === "logos-companies" ? "companies" : ""}"]`)
    || marqueeSection.querySelector("[data-marquee-pause]");
  pauseBtn?.addEventListener("click", () => {
    const paused = !marqueeSection.classList.contains("is-user-paused");
    marqueeSection.classList.toggle("is-user-paused", paused);
    pauseBtn.setAttribute("aria-pressed", String(paused));
    pauseBtn.textContent = paused ? "הפעלת הלוגואים" : "השהיית הלוגואים";
  });

  marqueePopover.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || marqueePopover.hidden || marqueePopover.getAttribute("aria-modal") !== "true") return;
    const items = popoverFocusables();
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

  return {
    marqueeRoot,
    marqueePopover,
    closePopover,
    isOpen: () => !marqueePopover.hidden,
  };
}

const marquees = Array.from(document.querySelectorAll("[data-marquee]"))
  .map((root) => initMarquee(root))
  .filter(Boolean);

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const openMarquee = marquees.find((marquee) => marquee.isOpen());
  if (!openMarquee) return;
  event.preventDefault();
  openMarquee.closePopover({ restoreFocus: true });
});

document.addEventListener("pointerdown", (event) => {
  marquees.forEach((marquee) => {
    if (!marquee.isOpen()) return;
    if (marquee.marqueeRoot.contains(event.target)) return;
    marquee.closePopover();
  });
});

function initEduMarquee() {
  const root = document.querySelector("[data-edu-marquee]");
  const viewport = root?.querySelector("[data-edu-viewport]");
  const track = root?.querySelector("[data-edu-track]");
  const group = root?.querySelector("[data-edu-group]");
  if (!root || !viewport || !track || !group) return;

  let looping = false;
  const wrapScroll = () => {
    if (!looping) return;
    const half = group.getBoundingClientRect().width;
    if (half <= 0) return;
    if (viewport.scrollLeft >= half) viewport.scrollLeft -= half;
    if (viewport.scrollLeft < 0) viewport.scrollLeft += half;
  };

  viewport.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End") {
      return;
    }
    event.preventDefault();
    const step = Math.max(220, Math.round(viewport.clientWidth * 0.7));
    if (event.key === "Home") viewport.scrollLeft = 0;
    else if (event.key === "End") viewport.scrollLeft = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
    else viewport.scrollBy({ left: event.key === "ArrowLeft" ? -step : step, behavior: "auto" });
    wrapScroll();
  });

  if (reduceMotion) {
    const eduPauseBtn = document.querySelector("[data-edu-pause]");
    if (eduPauseBtn) {
      eduPauseBtn.setAttribute("aria-pressed", "true");
      eduPauseBtn.textContent = "הפעלת פס ההשכלה";
    }
    return;
  }

  const clone = group.cloneNode(true);
  clone.setAttribute("aria-hidden", "true");
  clone.querySelectorAll("[tabindex]").forEach((node) => {
    node.tabIndex = -1;
    node.setAttribute("aria-hidden", "true");
  });
  track.appendChild(clone);
  looping = true;

  let paused = false;
  let userPaused = false;
  let last = 0;
  const speed = 34;
  const canHover = window.matchMedia("(hover: hover)").matches;
  const eduPauseBtn = document.querySelector("[data-edu-pause]");

  const shouldPause = () =>
    paused ||
    userPaused ||
    (canHover && root.matches(":hover")) ||
    root.contains(document.activeElement);

  eduPauseBtn?.addEventListener("click", () => {
    userPaused = !userPaused;
    eduPauseBtn.setAttribute("aria-pressed", String(userPaused));
    eduPauseBtn.textContent = userPaused ? "הפעלת פס ההשכלה" : "השהיית פס ההשכלה";
  });

  const tick = (now) => {
    if (!last) last = now;
    const dt = Math.min(48, now - last);
    last = now;
    if (!shouldPause()) {
      viewport.scrollLeft += (speed * dt) / 1000;
      wrapScroll();
    }
    requestAnimationFrame(tick);
  };

  const pause = () => {
    paused = true;
  };
  const resume = () => {
    paused = false;
  };

  root.addEventListener("focusin", pause);
  root.addEventListener("focusout", (event) => {
    if (!root.contains(event.relatedTarget)) resume();
  });
  viewport.addEventListener("pointerdown", pause);
  viewport.addEventListener("pointerup", resume);
  viewport.addEventListener("pointercancel", resume);
  viewport.addEventListener("scroll", wrapScroll, { passive: true });

  requestAnimationFrame(tick);
}

initEduMarquee();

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
