(function () {
  "use strict";

  document.querySelectorAll("[data-current-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  // 1-click email copy with fallback and accessible announcement
  var liveStatus = document.querySelector("[data-copy-status]");
  document.querySelectorAll("[data-copy-email]").forEach(function (btn) {
    var timer = null;
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy-email") || "business@houseduck.in";
      var defaultLabel = btn.getAttribute("data-default-label") || btn.textContent;
      var copiedLabel = btn.getAttribute("data-copied-label") || "Copied";

      var done = function () {
        btn.textContent = copiedLabel;
        btn.classList.add("is-copied");
        if (liveStatus) liveStatus.textContent = copiedLabel + ": " + text;
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () {
          btn.textContent = defaultLabel;
          btn.classList.remove("is-copied");
        }, 2200);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          fallbackCopy(text);
          done();
        });
      } else {
        fallbackCopy(text);
        done();
      }
    });
  });

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand("copy");
    } catch (_e) {
      // Ignore if blocked
    }
    document.body.removeChild(area);
  }

  // Looping gameplay video controls
  var videos = Array.prototype.slice.call(document.querySelectorAll("[data-pk-video]"));
  var toggle = document.querySelector("[data-pk-video-toggle]");
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function setPaused(paused) {
    videos.forEach(function (video) {
      if (paused) {
        video.pause();
      } else {
        var playPromise = video.play();
        if (playPromise && typeof playPromise.catch === "function") {
          playPromise.catch(function () {});
        }
      }
    });
    if (toggle) {
      toggle.setAttribute("data-state", paused ? "paused" : "playing");
      var label = paused ? toggle.getAttribute("data-play-label") : toggle.getAttribute("data-pause-label");
      if (label) toggle.setAttribute("aria-label", label);
    }
  }

  if (reduceMotion) {
    setPaused(true);
  }

  if (toggle) {
    toggle.addEventListener("click", function () {
      var isPaused = toggle.getAttribute("data-state") === "paused";
      setPaused(!isPaused);
    });
  }
})();
