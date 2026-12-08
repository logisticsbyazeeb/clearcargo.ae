/* clearcargo.ae – homepage movement tied to scrolling */
(function () {
  "use strict";
  var bar = document.querySelector(".progress");
  var scene = document.querySelector(".journey");
  var rigs = Array.prototype.slice.call(document.querySelectorAll("[data-rig]"));
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  // Start and end of each trip, as a share of the free width.
  var path = { air: [-0.15, 1.05], road: [0, 0.92], sea: [0.9, 0.15] };
  var current = null, running = false;

  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  // 0 when the lanes start to enter the screen, 1 when they are about to leave.
  function progress() {
    var r = scene.getBoundingClientRect();
    return clamp((window.innerHeight - r.top) / (window.innerHeight + r.height));
  }

  function place(p) {
    rigs.forEach(function (rig) {
      var kind = rig.getAttribute("data-rig");
      var free = rig.parentElement.clientWidth - rig.offsetWidth;
      var ends = path[kind];
      var x = free * (ends[0] + (ends[1] - ends[0]) * p);
      var y = kind === "air" ? 30 - 60 * p : 0;
      rig.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      if (kind === "road") rig.style.setProperty("--spin", (x * 3.4).toFixed(0) + "deg");
    });
  }

  function frame() {
    var target = still.matches ? 0.5 : progress();
    current = current === null || still.matches ? target : current + (target - current) * 0.12;
    place(current);
    if (Math.abs(target - current) > 0.001) requestAnimationFrame(frame);
    else running = false;
  }

  function update() {
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? clamp(window.scrollY / max) : 0) + ")";
    }
    if (scene && !running) { running = true; requestAnimationFrame(frame); }
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
