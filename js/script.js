// ============================================================
// JSON -> fetch -> DOM
// 1. loadPortfolio() fetches data/portfolio.json
// 2. renderPortfolio() builds every section from the data
// 3. initInteractions() adds the extra features
// ============================================================

const DATA_URL = "data/portfolio.json"; // relative path: works on GitHub Pages subpaths

const loadingEl = document.getElementById("loading");
const errorEl = document.getElementById("error");
const mainEl = document.getElementById("main");

// Small helper: create an element safely (uses textContent, not innerHTML)
function el(tag, { text, className, attrs } = {}, children = []) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  if (attrs) Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
  children.forEach((child) => node.appendChild(child));
  return node;
}

// ---------- 1. Fetch + parse + error handling ----------
async function loadPortfolio() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Could not load ${DATA_URL} (status ${response.status}).`);
    }
    const data = await response.json();
    renderPortfolio(data);
    loadingEl.hidden = true;
    mainEl.hidden = false;
    initInteractions(data);
  } catch (err) {
    console.error(err);
    loadingEl.hidden = true;
    errorEl.textContent =
      "Sorry, the portfolio content could not be loaded. Please check data/portfolio.json and refresh the page.";
    errorEl.hidden = false;
  }
}

// ---------- 2. Rendering ----------
function renderPortfolio(data) {
  renderHero(data.personalInfo);
  renderAbout(data.personalInfo);
  renderSkills(data.skills);
  renderProjects(data.projects);
  renderEducation(data.education);
  renderContact(data.personalInfo, data.socialLinks);
  renderFooter(data);
}

function renderHero(info) {
  document.title = `${info.name} | Portfolio`;
  document.getElementById("brand").textContent = info.name;
  document.getElementById("hero-role").textContent = info.role;
  document.getElementById("hero-name").textContent = info.name;
  document.getElementById("hero-tagline").textContent = info.tagline;
  const cta = document.getElementById("hero-cta");
  cta.textContent = info.ctaText;
  cta.href = info.ctaLink;
  const img = document.getElementById("hero-image");
  img.src = info.profileImage;
  img.alt = info.profileAlt;
}

function renderAbout(info) {
  const box = document.getElementById("about-content");
  box.replaceChildren(...info.about.map((p) => el("p", { text: p })));
  const list = document.getElementById("interests-list");
  list.replaceChildren(...info.interests.map((i) => el("li", { text: i, className: "tag" })));
}

function renderSkills(skills) {
  const box = document.getElementById("skills-list");
  box.replaceChildren(
    ...skills.map((group) =>
      el("article", { className: "card" }, [
        el("h3", { text: group.category }),
        el("ul", { className: "tag-list" }, group.items.map((s) => el("li", { text: s, className: "tag" }))),
      ])
    )
  );
}

function renderProjects(projects) {
  const box = document.getElementById("projects-list");
  box.replaceChildren(
    ...projects.map((p) => {
      const card = el("article", { className: "card project-card" }, [
        el("img", { attrs: { src: p.image, alt: p.imageAlt, loading: "lazy", width: "640", height: "360" } }),
        el("div", { className: "project-body" }, [
          el("h3", { text: p.title }),
          el("p", { text: p.description }),
          el("ul", { className: "tag-list" }, p.technologies.map((t) => el("li", { text: t, className: "tag" }))),
          el("a", {
            text: "View project",
            className: "btn",
            attrs: { href: p.link, target: "_blank", rel: "noopener noreferrer" },
          }),
        ]),
      ]);
      // Used by the filter feature
      card.dataset.tech = p.technologies.join("|");
      return card;
    })
  );
}

function renderEducation(education) {
  const box = document.getElementById("education-list");
  box.replaceChildren(
    ...education.map((e) =>
      el("article", { className: "card" }, [
        el("h3", { text: e.institution }),
        el("p", { text: e.program }),
        el("p", { text: e.years, className: "meta" }),
        el("p", { text: e.description }),
      ])
    )
  );
}

function renderContact(info, socialLinks) {
  const mail = document.getElementById("contact-email");
  mail.textContent = info.email;
  mail.href = `mailto:${info.email}`;
  const list = document.getElementById("social-list");
  list.replaceChildren(
    ...socialLinks.map((s) =>
      el("li", {}, [
        el("a", { text: s.label, className: "btn", attrs: { href: s.url, target: "_blank", rel: "noopener noreferrer" } }),
      ])
    )
  );
}

function renderFooter(data) {
  const year = new Date().getFullYear();
  document.getElementById("footer-text").textContent = `© ${year} ${data.footer.copyright}. All rights reserved.`;
}

// ---------- 3. Interactions (5 features) ----------
function initInteractions(data) {
  initMobileMenu();
  initThemeToggle();
  initProjectFilter(data.projects);
  initBackToTop();
  initActiveNav();
}

// Feature 1: mobile menu
function initMobileMenu() {
  const btn = document.getElementById("menu-toggle");
  const nav = document.getElementById("main-nav");
  btn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    btn.setAttribute("aria-expanded", String(open));
  });
  nav.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("open");
      btn.setAttribute("aria-expanded", "false");
    })
  );
}

// Feature 2: dark / light mode (remembered in localStorage)
function initThemeToggle() {
  const btn = document.getElementById("theme-toggle");
  const icon = document.getElementById("theme-icon");

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    icon.textContent = theme === "dark" ? "☀" : "☾";
    btn.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }

  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch (e) { /* storage unavailable */ }
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  apply(saved || (prefersDark ? "dark" : "light"));

  btn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    apply(next);
    try { localStorage.setItem("theme", next); } catch (e) { /* ignore */ }
  });
}

// Feature 3: filter projects by technology (buttons built from the JSON)
function initProjectFilter(projects) {
  const bar = document.getElementById("project-filters");
  const cards = document.querySelectorAll("#projects-list .project-card");
  const techs = ["All", ...new Set(projects.flatMap((p) => p.technologies))];

  bar.replaceChildren(
    ...techs.map((t) =>
      el("button", { text: t, className: "filter-btn", attrs: { type: "button", "aria-pressed": String(t === "All") } })
    )
  );

  bar.addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    bar.querySelectorAll(".filter-btn").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    cards.forEach((card) => {
      const show = btn.textContent === "All" || card.dataset.tech.split("|").includes(btn.textContent);
      card.hidden = !show;
    });
  });
}

// Feature 4: back-to-top button
function initBackToTop() {
  const btn = document.getElementById("back-to-top");
  window.addEventListener("scroll", () => { btn.hidden = window.scrollY < 400; });
  btn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

// Feature 5: highlight the nav link of the section being viewed
function initActiveNav() {
  const links = document.querySelectorAll(".main-nav a");
  const sections = [...links].map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${entry.target.id}`));
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px" }
  );
  sections.forEach((s) => observer.observe(s));
}

loadPortfolio();
