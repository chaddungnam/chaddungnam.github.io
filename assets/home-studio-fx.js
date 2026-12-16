(function () {
  "use strict";
  var bar = document.createElement("div");
  bar.className = "hd-scroll-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  var update = function () {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)) : 0).toFixed(4) + ")";
  };
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();

  document.querySelectorAll(".hd-tenkey .hd-chip-status[data-store-out]").forEach(function (el) {
    var dot = document.createElement("span");
    dot.className = "hd-live-dot";
    dot.setAttribute("aria-hidden", "true");
    el.insertBefore(dot, el.firstChild);
    el.appendChild(document.createTextNode(" · v1.0.4"));
  });

  var shots = Array.prototype.slice.call(document.querySelectorAll(".hd-tk-shots img, .hd-tk-features img"));
  if (!shots.length) return;
  var lb = document.createElement("div");
  lb.className = "hd-lightbox";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.innerHTML = '<button class="hd-lightbox-btn hd-lightbox-close" type="button" aria-label="Close">×</button>'
    + '<button class="hd-lightbox-btn hd-lightbox-prev" type="button" aria-label="Previous">‹</button>'
    + '<div class="hd-lightbox-stage"><img class="hd-lightbox-img" alt=""><p class="hd-lightbox-cap"></p></div>'
    + '<button class="hd-lightbox-btn hd-lightbox-next" type="button" aria-label="Next">›</button>';
  document.body.appendChild(lb);
  var imgEl = lb.querySelector(".hd-lightbox-img");
  var capEl = lb.querySelector(".hd-lightbox-cap");
  var idx = 0;
  var show = function (i) {
    idx = (i + shots.length) % shots.length;
    imgEl.src = shots[idx].currentSrc || shots[idx].src;
    imgEl.alt = shots[idx].alt || "";
    capEl.textContent = shots[idx].alt || "";
    lb.classList.add("is-open");
  };
  var hide = function () { lb.classList.remove("is-open"); };
  shots.forEach(function (im, i) { im.addEventListener("click", function () { show(i); }); });
  lb.querySelector(".hd-lightbox-close").addEventListener("click", hide);
  lb.querySelector(".hd-lightbox-prev").addEventListener("click", function () { show(idx - 1); });
  lb.querySelector(".hd-lightbox-next").addEventListener("click", function () { show(idx + 1); });
  lb.addEventListener("click", function (ev) { if (ev.target === lb) hide(); });
  window.addEventListener("keydown", function (ev) {
    if (!lb.classList.contains("is-open")) return;
    if (ev.key === "Escape") hide();
    else if (ev.key === "ArrowLeft") show(idx - 1);
    else if (ev.key === "ArrowRight") show(idx + 1);
  });
})();
