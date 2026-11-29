/* Runs in <head> before paint: stored choice wins, otherwise follow prefers-color-scheme. */
(function () {
  var t = null;
  try { t = localStorage.getItem("atu-theme"); } catch (e) {}
  if (t !== "light" && t !== "dark") t = (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
  var d = document.documentElement;
  d.setAttribute("data-theme", t);
  d.classList.add("js");
})();
