/* clearcargo.ae – homepage movement */
(function () {
  "use strict";
  var bar = document.querySelector(".progress");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  var rigs = Array.prototype.map.call(document.querySelectorAll("[data-rig]"), function (el) {
    return { el: el, wheels: el.querySelectorAll(".wheel"), x: null, y: null };
  });
  var running = false;

  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  // Each vehicle crosses its route while that route crosses the screen.
  function frame() {
    var moving = false;
    // Read all positions first, then write, to avoid repeated layout work.
    var next = rigs.map(function (r) {
      var route = r.el.parentElement;
      var box = route.getBoundingClientRect();
      var p = still.matches ? 0.5 : clamp((window.innerHeight - box.top) / (window.innerHeight + box.height));
      return {
        x: (route.clientWidth - r.el.offsetWidth) * p,
        y: r.el.dataset.rig === "air" ? -Math.min(42, route.clientWidth * 0.05) * p : 0
      };
    });
    rigs.forEach(function (r, i) {
      r.x = r.x === null || still.matches ? next[i].x : r.x + (next[i].x - r.x) * 0.14;
      r.y = r.y === null || still.matches ? next[i].y : r.y + (next[i].y - r.y) * 0.14;
      if (Math.abs(next[i].x - r.x) > 0.5 || Math.abs(next[i].y - r.y) > 0.5) moving = true;
      r.el.style.transform = "translate3d(" + r.x.toFixed(1) + "px," + r.y.toFixed(1) + "px,0)";
      for (var w = 0; w < r.wheels.length; w++) r.wheels[w].style.transform = "rotate(" + Math.round(r.x * 5) + "deg)";
    });
    if (moving) requestAnimationFrame(frame);
    else running = false;
  }

  function update() {
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? clamp(window.scrollY / max) : 0) + ")";
    }
    if (rigs.length && !running) { running = true; requestAnimationFrame(frame); }
  }

  // Pause the looping diagram when it is out of view.
  var hero = document.querySelector(".network");
  if (hero && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      hero.classList.toggle("offscreen", !entries[0].isIntersecting);
    }).observe(hero);
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();
