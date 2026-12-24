
/* =========================================
   YAMAGATA FUTURE PROJECT
   Main JavaScript
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* -----------------------------------------
     1. Mobile Navigation
  ----------------------------------------- */

  const menuButton = document.querySelector(".menu-toggle");
  const globalNav = document.querySelector(".global-nav");

  if (menuButton && globalNav) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";

      menuButton.setAttribute("aria-expanded", String(!isOpen));
      globalNav.classList.toggle("is-open", !isOpen);
    });

    // Close menu when a navigation link is selected
    globalNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuButton.setAttribute("aria-expanded", "false");
        globalNav.classList.remove("is-open");
      });
    });

    // Close menu with Escape key
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        menuButton.setAttribute("aria-expanded", "false");
        globalNav.classList.remove("is-open");
      }
    });
  }

  /* -----------------------------------------
     2. Smooth Scroll
  ----------------------------------------- */

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") return;

      const target = document.querySelector(targetId);

      if (target) {
        event.preventDefault();

        target.scrollIntoView({
          behavior: window.matchMedia(
            "(prefers-reduced-motion: reduce)"
          ).matches ? "auto" : "smooth",
          block: "start"
        });
      }
    });
  });

  /* -----------------------------------------
     3. Footer Current Year
  ----------------------------------------- */

  const currentYear = document.querySelector(".current-year");

  if (currentYear) {
    currentYear.textContent = new Date().getFullYear();
  }

  /* -----------------------------------------
     4. Console Message
  ----------------------------------------- */

  console.log(
    "YAMAGATA FUTURE PROJECT initialized."
  );

});
