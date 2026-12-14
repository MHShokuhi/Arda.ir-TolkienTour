'use strict';
(function () {
  var container = document.getElementById('timeline-1');
  if (!container) return;
  var items = Array.prototype.slice.call(container.querySelectorAll('.timeline-item'));
  if (!items.length) return;
  var current = null;

  function setActive(item) {
    if (!item || item === current) return;
    if (current) current.classList.remove('timeline-item--active');
    current = item;
    current.classList.add('timeline-item--active');
    var img = current.querySelector('.timeline__img');
    if (img) {
      var src = img.getAttribute('src');
      container.style.backgroundImage = 'url("' + src.replace(/["\\]/g, '') + '")';
    }
  }

  setActive(items[0]);

  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target);
      });
    }, { rootMargin: '-45% 0px -45% 0px', threshold: 0 });
    items.forEach(function (item) { observer.observe(item); });
  } else {
    container.classList.add('timeline-item--active');
    items[0].classList.add('timeline-item--active');
  }

  // Last item may never cross the center band at max scroll; force it there.
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var doc = document.documentElement;
      if (window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        setActive(items[items.length - 1]);
      }
    });
  }, { passive: true });
})();
