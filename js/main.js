'use strict';
(function () {
  var backTop = document.querySelector('.js-cd-top');
  var bar = document.getElementById('myBar');
  var ticking = false;

  function update() {
    ticking = false;
    var doc = document.documentElement;
    var y = window.scrollY || doc.scrollTop;
    if (bar) {
      var max = doc.scrollHeight - window.innerHeight;
      var pct = max > 0 ? (y / max) * 100 : 0;
      if (pct < 0) pct = 0;
      if (pct > 100) pct = 100;
      bar.style.width = pct + '%';
    }
    if (backTop) {
      backTop.classList.toggle('cd-top--show', y > 300);
      backTop.classList.toggle('cd-top--fade-out', y > 1200);
    }
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });
  window.addEventListener('resize', update);

  if (backTop) {
    backTop.addEventListener('click', function (event) {
      event.preventDefault();
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    });
  }

  update();
})();
