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
