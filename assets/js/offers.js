(function () {
  var root = document.getElementById("offer-slider");
  if (!root) return;
  var track = root.querySelector(".slider-track");
  var slides = track.querySelectorAll(".slide");
  var now = document.getElementById("slider-now");
  var timer = null;
  function step() { return slides[0].getBoundingClientRect().width + 20; }
  function index() { return Math.min(slides.length, Math.round(track.scrollLeft / step()) + 1); }
  function go(dir) {
    var atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    if (dir > 0 && atEnd) { track.scrollTo({ left: 0 }); return; }
    track.scrollBy({ left: dir * step() });
  }
  root.querySelector(".prev").addEventListener("click", function () { go(-1); });
  root.querySelector(".next").addEventListener("click", function () { go(1); });
  track.addEventListener("scroll", function () { now.textContent = index(); }, { passive: true });
  track.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { go(1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { go(-1); e.preventDefault(); }
  });
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function start() { if (!reduce && !timer) timer = setInterval(function () { go(1); }, 4500); }
  function stop() { clearInterval(timer); timer = null; }
  ["mouseenter", "focusin", "touchstart", "pointerdown"].forEach(function (ev) { root.addEventListener(ev, stop, { passive: true }); });
  root.addEventListener("mouseleave", start);
  start();
})();
