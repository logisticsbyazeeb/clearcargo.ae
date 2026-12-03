(function () {
  var WA = "971557159767";
  var KEY = "cc_scratch_v1";
  var form = document.getElementById("sub-form");
  var msg = document.getElementById("sub-msg");
  var area = document.getElementById("card-area");
  var img = document.getElementById("card-img");
  var canvas = document.getElementById("foil");
  var reveal = document.getElementById("reveal");
  var state = null;
  var wired = false;

  function say(t, kind) { msg.textContent = t; msg.className = "msg " + (kind || ""); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }

  function normPhone(v) {
    var d = String(v).replace(/[^0-9+]/g, "");
    if (d.indexOf("+") > 0) return "";
    d = d.replace("+", "");
    if (d.indexOf("00") === 0) d = d.slice(2);
    if (/^0[0-9]{9}$/.test(d)) d = "971" + d.slice(1);
    return /^[0-9]{10,15}$/.test(d) ? "+" + d : "";
  }

  // About 1 card in 10 is a discount card; the rest are free or time-based offers.
  function pick() {
    var disc = window.CARDS.filter(function (c) { return c.type === "Discount"; });
    var rest = window.CARDS.filter(function (c) { return c.type !== "Discount"; });
    var list = Math.random() < 0.10 ? disc : rest;
    return list[Math.floor(Math.random() * list.length)];
  }

  function code(n) {
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 4; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return "CC" + (n < 10 ? "0" : "") + n + "-" + s;
  }

  function drawFoil() {
    var box = canvas.parentNode.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    var c = canvas.getContext("2d", { willReadFrequently: true });
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.globalCompositeOperation = "source-over";
    var w = box.width, h = box.height;
    var g = c.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "#c9d1da"); g.addColorStop(0.35, "#eef1f5");
    g.addColorStop(0.6, "#b5bec9"); g.addColorStop(1, "#dfe5ec");
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(11,37,69,.08)"; c.lineWidth = 1;
    for (var x = -h; x < w; x += 14) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.stroke(); }
    c.fillStyle = "#0B2545"; c.textAlign = "center";
    c.font = "700 " + Math.round(w * 0.075) + "px Poppins, Arial, sans-serif";
    c.fillText("SCRATCH HERE", w / 2, h / 2 - w * 0.01);
    c.fillStyle = "#F28C28";
    c.font = "600 " + Math.round(w * 0.04) + "px Poppins, Arial, sans-serif";
    c.fillText("clearcargo.ae · 55 days of offers", w / 2, h / 2 + w * 0.06);
    canvas.classList.remove("done");
  }

  function cleared() {
    var c = canvas.getContext("2d", { willReadFrequently: true }), w = canvas.width, h = canvas.height;
    var d = c.getImageData(0, 0, w, h).data, n = 0, total = 0;
    for (var i = 3; i < d.length; i += 160) { total++; if (d[i] < 128) n++; }
    return n / total;
  }

  function finish() {
    canvas.classList.add("done");
    document.getElementById("card-hint").textContent = "Your offer is revealed. Tap Claim on WhatsApp.";
    var card = window.CARDS[state.n - 1];
    document.getElementById("card-code").textContent = state.code;
    document.getElementById("card-head").textContent = card.head;
    document.getElementById("card-offer").textContent = card.offer;
    var text = "Hello clearcargo, I subscribed and scratched my card.\nName: " + state.name +
      "\nWhatsApp: " + state.phone + "\nCard code: " + state.code +
      "\nOffer " + card.n + " of 55: " + card.head + " (" + card.offer + ")";
    document.getElementById("claim").href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(text);
    reveal.hidden = false;
    var btn = document.getElementById("reveal-btn"); if (btn) btn.style.display = "none";
    state.revealed = true; save(state);
  }

  function wireScratch() {
    if (wired) return; wired = true;
    var drawing = false, last = null, moves = 0;
    var c = canvas.getContext("2d", { willReadFrequently: true });
    function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function stroke(p) {
      c.globalCompositeOperation = "destination-out";
      c.strokeStyle = "#000";
      c.lineCap = "round"; c.lineJoin = "round";
      c.lineWidth = Math.max(28, canvas.getBoundingClientRect().width * 0.08);
      c.beginPath(); c.moveTo(last.x, last.y); c.lineTo(p.x, p.y); c.stroke(); last = p;
      if (++moves % 12 === 0 && !state.revealed && cleared() > 0.5) finish();
    }
    canvas.addEventListener("pointerdown", function (e) {
      drawing = true; last = pos(e);
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      stroke({ x: last.x + 0.1, y: last.y + 0.1 }); e.preventDefault();
    });
    canvas.addEventListener("pointermove", function (e) { if (drawing) { stroke(pos(e)); e.preventDefault(); } });
    function up() { drawing = false; if (state && !state.revealed && cleared() > 0.5) finish(); }
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    var kb = document.createElement("button");
    kb.type = "button"; kb.id = "reveal-btn"; kb.className = "btn btn-outline";
    kb.style.cssText = "display:block;margin:14px auto 0";
    kb.textContent = "Reveal my offer";
    kb.addEventListener("click", finish);
    canvas.parentNode.parentNode.insertBefore(kb, canvas.parentNode.nextSibling);
  }

  function show(s) {
    state = s;
    var card = window.CARDS[s.n - 1];
    img.src = "assets/img/offers/offer" + (s.n < 10 ? "0" : "") + s.n + ".webp";
    img.alt = "Offer " + s.n + " of 55: " + card.head + ". " + card.offer;
    area.hidden = false; reveal.hidden = true;
    drawFoil(); wireScratch();
    var btn = document.getElementById("reveal-btn"); if (btn) btn.style.display = s.revealed ? "none" : "block";
    if (s.revealed) finish();
    area.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = form.name.value.trim(), phone = normPhone(form.phone.value);
    if (!name) return say("Please enter your name.", "err");
    if (!phone) return say("Please enter a valid WhatsApp number, for example +971 55 715 9767.", "err");
    if (!document.getElementById("s-consent").checked) return say("Please tick the box to subscribe.", "err");
    var old = load();
    if (old && old.phone === phone) { say("You already have a card for this number. Here it is.", "ok"); return show(old); }
    if (old && old.phone !== phone) { say("This browser already has a scratch card. One card per WhatsApp number: use the number you subscribed with.", "err"); return; }
    var card = pick();
    var s = { name: name, phone: phone, n: card.n, code: code(card.n), revealed: false, at: Date.now() };
    save(s); say("Subscribed. Your scratch card is ready below.", "ok"); show(s);
  });

  var saved = load();
  if (saved) {
    form.name.value = saved.name; form.phone.value = saved.phone;
    document.getElementById("s-consent").checked = true; show(saved);
  }
  window.addEventListener("resize", function () { if (state && !state.revealed) drawFoil(); });
})();
