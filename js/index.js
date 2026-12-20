'use strict';
(function () {
  var container = document.getElementById('timeline-1');
  if (!container) return;
  var items = Array.prototype.slice.call(container.querySelectorAll('.timeline-item'));
  if (!items.length) return;
  var current = null;
  var hasIO = 'IntersectionObserver' in window;
  var narrow = window.matchMedia('(max-width: 767px)');

  function updateBackground() {
    var img = current && current.querySelector('.timeline__img');
    var src = img && img.getAttribute('src');
    container.style.backgroundImage = (!src || narrow.matches)
      ? ''
      : 'url("' + src.replace(/["\\\n\r]/g, '') + '")';
  }

  function setActive(item) {
    if (!item || item === current) return;
    if (current) current.classList.remove('timeline-item--active');
    current = item;
    current.classList.add('timeline-item--active');
    updateBackground();
  }

  setActive(items[0]);
  narrow.addEventListener('change', updateBackground);
  container.addEventListener('timeline:activate', function (event) { setActive(event.target); });

  if (hasIO) {
    var observer = new IntersectionObserver(function (entries) {
      if (document.querySelector('.search-target')) return;
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target);
      });
    }, { rootMargin: '0px 0px -95% 0px', threshold: 0 });
    items.forEach(function (item) { observer.observe(item); });
  }

  // Without IntersectionObserver, pick the item nearest the viewport center.
  // With it, the last item may never cross the center band at max scroll; force it there.
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      if (!hasIO) {
        var mid = window.innerHeight / 2, best = null, bestDist = Infinity;
        items.forEach(function (item) {
          var r = item.getBoundingClientRect();
          var d = Math.abs(r.top + r.height / 2 - mid);
          if (d < bestDist) { bestDist = d; best = item; }
        });
        setActive(best);
      } else if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2 &&
                 !document.querySelector('.search-target')) {
        setActive(items[items.length - 1]);
      }
    });
  }, { passive: true });
})();
