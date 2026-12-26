
/* =========================================
   YAMAGATA FUTURE PROJECT
   Main JavaScript
========================================= */

document.addEventListener("DOMContentLoaded", () => {

  /* =========================================
     1. MOBILE NAVIGATION
  ========================================= */

  const menuButton = document.querySelector(".menu-toggle");
  const globalNav = document.querySelector(".global-nav");

  if (menuButton && globalNav) {

    // メニューの状態を更新
    const updateMenu = (isOpen) => {

      menuButton.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

      menuButton.setAttribute(
        "aria-label",
        isOpen ? "メニューを閉じる" : "メニューを開く"
      );

      globalNav.classList.toggle("is-open", isOpen);
    };

    // ボタンクリック
    menuButton.addEventListener("click", () => {

      const isOpen =
        menuButton.getAttribute("aria-expanded") === "true";

      updateMenu(!isOpen);

    });

    // リンク選択時に閉じる
    globalNav.querySelectorAll("a").forEach((link) => {

      link.addEventListener("click", () => {
        updateMenu(false);
      });

    });

    // Escapeキーで閉じる
    document.addEventListener("keydown", (event) => {

      if (event.key === "Escape") {
        updateMenu(false);
      }

    });

    // PC表示に戻ったときもメニュー状態をリセット
    window.addEventListener("resize", () => {

      if (window.innerWidth > 900) {
        updateMenu(false);
      }

    });

  }


  /* =========================================
     2. SMOOTH SCROLL
  ========================================= */

  const anchorLinks = document.querySelectorAll(
    'a[href^="#"]'
  );

  anchorLinks.forEach((link) => {

    link.addEventListener("click", (event) => {

      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") {
        return;
      }

      const target = document.querySelector(targetId);

      if (!target) {
        return;
      }

      event.preventDefault();

      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start"
      });

    });

  });


  /* =========================================
     3. FOOTER CURRENT YEAR
  ========================================= */

  const currentYear = document.querySelector(".current-year");

  if (currentYear) {

    currentYear.textContent =
      new Date().getFullYear();

  }


  /* =========================================
     4. HEADER SCROLL EFFECT
  ========================================= */

  const siteHeader = document.querySelector(".site-header");

  if (siteHeader) {

    const updateHeader = () => {

      siteHeader.classList.toggle(
        "is-scrolled",
        window.scrollY > 30
      );

    };

    updateHeader();

    window.addEventListener("scroll", updateHeader, {
      passive: true
    });

  }


  /* =========================================
     5. EXTERNAL LINKS SECURITY
  ========================================= */

  document.querySelectorAll('a[target="_blank"]').forEach((link) => {

    link.relList.add("noopener", "noreferrer");

  });


  /* =========================================
     6. INITIALIZATION MESSAGE
  ========================================= */

  console.log(
    "YAMAGATA FUTURE PROJECT initialized."
  );

});
<script src="./js/community.js" defer></script>
