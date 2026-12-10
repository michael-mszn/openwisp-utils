"use strict";
// Dark mode toggle: Django's theme.js applies the stored theme before the
// page renders and defaults to "auto" (operating system preference) until
// the user picks a theme here
(function () {
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function isDark() {
    const theme = document.documentElement.dataset.theme;
    return theme === "dark" || (theme !== "light" && darkQuery.matches);
  }

  function updateButtons() {
    const dark = String(isDark());
    document.querySelectorAll(".ow-theme-toggle").forEach(function (button) {
      button.setAttribute("aria-pressed", dark);
    });
  }

  function toggleTheme() {
    const theme = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    updateButtons();
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll(".ow-theme-toggle").forEach(function (button) {
      button.addEventListener("click", toggleTheme);
    });
    updateButtons();
  });
  darkQuery.addEventListener("change", updateButtons);
})();
