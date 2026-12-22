'use strict';
(function () {
  function normalizeChar(ch) {
    var code = ch.charCodeAt(0);
    if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
    if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
    if ((code >= 0x064b && code <= 0x0652) || code === 0x0670 || code === 0x0640) return '';
    if (code === 0x200c || code === 0x200d) return ' ';
    switch (ch) {
      case 'ي': case 'ى': return 'ی';
      case 'ك': return 'ک';
      case 'ة': return 'ه';
      case 'ؤ': return 'و';
      case 'أ': case 'إ': case 'آ': case 'ٱ': return 'ا';
      case 'ئ': return 'ی';
      default: return ch.toLowerCase();
    }
  }
  function buildMapped(text, compact) {
    var out = '', map = [], i, nch;
    for (i = 0; i < text.length; i++) {
      nch = normalizeChar(text[i]);
      if (nch === '') continue;
      if (compact && (nch === ' ' || /\s/.test(nch))) continue;
      out += nch;
      map.push(i);
    }
    return { text: out, map: map };
  }
  function normalizeText(text) {
    return buildMapped(text || '', false).text.replace(/\s+/g, ' ').trim();
  }
  function compactText(text) {
    return buildMapped(text || '', true).text;
  }
  function tokensOf(query) {
    var n = normalizeText(query);
    return n ? n.split(' ').filter(Boolean) : [];
  }
  function scoreEntry(entry, tokens) {
    var score = 0, i, token, ct;
    for (i = 0; i < tokens.length; i++) {
      token = tokens[i];
      ct = token.replace(/\s+/g, '');
      var inTitle = entry.titleNorm.indexOf(token) !== -1 || entry.titleCompact.indexOf(ct) !== -1 ||
        entry.dataNorm.indexOf(token) !== -1 || entry.dataCompact.indexOf(ct) !== -1;
      var inDesc = entry.descNorm.indexOf(token) !== -1 || entry.descCompact.indexOf(ct) !== -1;
      if (!inTitle && !inDesc) return -1;
      if (inTitle) score += 100;
      if (token === entry.dataNorm || token === entry.titleNorm) score += 150;
      if (entry.year && token === entry.year) score += 80;
      if (inDesc) score += 10;
    }
    return score;
  }
  function matchesToken(text, token) {
    return normalizeText(text).indexOf(token) !== -1 ||
      compactText(text).indexOf(token.replace(/\s+/g, '')) !== -1;
  }
  function snippetOf(entry, tokens) {
    var start = -1, i, token, idx;
    var mapped = buildMapped(entry.desc, false);
    for (i = 0; i < tokens.length; i++) {
      token = tokens[i];
      idx = mapped.text.indexOf(token);
      if (idx !== -1) { start = Math.max(0, mapped.map[idx] - 40); break; }
    }
    if (start === -1) {
      var cp = buildMapped(entry.desc, true);
      for (i = 0; i < tokens.length; i++) {
        idx = cp.text.indexOf(tokens[i].replace(/\s+/g, ''));
        if (idx !== -1) { start = Math.max(0, cp.map[idx] - 40); break; }
      }
    }
    if (start === -1) {
      var fields = [entry.dataText, entry.title, entry.desc];
      for (i = 0; i < fields.length; i++) {
        if (fields[i] && tokens.some(function (t) { return matchesToken(fields[i], t); })) {
          return fields[i].length > 130 ? fields[i].slice(0, 130).trim() + '…' : fields[i];
        }
      }
      return entry.desc.slice(0, 130);
    }
    var end = Math.min(entry.desc.length, start + 130);
    var snip = entry.desc.slice(start, end).replace(/\s+/g, ' ').trim();
    if (start > 0) snip = '…' + snip;
    if (end < entry.desc.length) snip += '…';
    return snip;
  }
  function findRanges(text, token, compact) {
    var ranges = [], mapped = buildMapped(text, compact), idx = 0, found;
    if (!token) return ranges;
    while ((found = mapped.text.indexOf(token, idx)) !== -1) {
      ranges.push([mapped.map[found], mapped.map[found + token.length - 1] + 1]);
      idx = found + token.length;
    }
    return ranges;
  }

  var form = document.getElementById('search-form');
  var input = document.getElementById('search-input');
  var resultsEl = document.getElementById('search-results');
  var countEl = document.getElementById('search-count');
  if (!form || !input || !resultsEl || !countEl) return;

  var items = Array.prototype.slice.call(document.querySelectorAll('.timeline-item'));
  var entries = items.map(function (el, order) {
    var titleEl = el.querySelector('.timeline__content-title');
    var descEl = el.querySelector('.timeline__content-desc');
    // The heading also holds a screen-reader-only event name; keep only the year here.
    var title = titleEl ? titleEl.textContent.replace(/\s+\S.*$/, '').trim() : '';
    var desc = descEl ? descEl.textContent.trim() : '';
    var dataText = el.getAttribute('data-text') || '';
    var yearMatch = normalizeText(title).match(/\d{4}/);
    el.setAttribute('tabindex', '-1');
    return {
      el: el, order: order, id: el.id, title: title, desc: desc, dataText: dataText,
      year: yearMatch ? yearMatch[0] : '',
      titleNorm: normalizeText(title), titleCompact: compactText(title),
      dataNorm: normalizeText(dataText), dataCompact: compactText(dataText),
      descNorm: normalizeText(desc), descCompact: compactText(desc)
    };
  });
  var byId = {};
  entries.forEach(function (e) { byId[e.id] = e; });

  var results = [], activeIndex = -1, currentTokens = [], resultsQuery = '', timer = null, targetTimer = null;

  function faNum(n) {
    return String(n).replace(/\d/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[Number(d)]; });
  }
  function clearHighlights() {
    document.querySelectorAll('.timeline mark').forEach(function (m) {
      m.replaceWith(document.createTextNode(m.textContent));
    });
  }
  function highlightTextNode(node, tokens) {
    var ranges = [], i;
    for (i = 0; i < tokens.length; i++) {
      var r = findRanges(node.nodeValue, tokens[i], false);
      if (!r.length) r = findRanges(node.nodeValue, tokens[i].replace(/\s+/g, ''), true);
      ranges = ranges.concat(r);
    }
    if (!ranges.length) return;
    ranges.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var merged = [];
    ranges.forEach(function (range) {
      var last = merged[merged.length - 1];
      if (last && range[0] <= last[1]) {
        if (range[1] > last[1]) last[1] = range[1];
      } else {
        merged.push([range[0], range[1]]);
      }
    });
    merged.sort(function (a, b) { return b[0] - a[0]; });
    merged.forEach(function (range) {
      if (range[0] >= range[1] || range[0] >= node.length) return;
      var tail = node.splitText(range[0]);
      var rest = tail.splitText(Math.min(range[1] - range[0], tail.length));
      var parent = tail.parentNode;
      var mark = document.createElement('mark');
      mark.appendChild(tail);
      parent.insertBefore(mark, rest);
    });
  }
  function highlightEntry(entry, tokens) {
    if (!tokens.length) return;
    [entry.el.querySelector('.timeline__content-title'),
     entry.el.querySelector('.timeline__content-desc')].forEach(function (root) {
      if (!root) return;
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) { return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
      });
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(function (n) { highlightTextNode(n, tokens); });
    });
  }
  function closeResults() {
    if (timer) { clearTimeout(timer); timer = null; }
    results = [];
    resultsEl.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    activeIndex = -1;
  }
  function setActive(i) {
    var lis = resultsEl.querySelectorAll('li');
    lis.forEach(function (li, j) {
      var on = j === i;
      li.classList.toggle('search-result--active', on);
      li.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    activeIndex = i;
    if (i >= 0 && lis[i]) {
      input.setAttribute('aria-activedescendant', lis[i].id);
      lis[i].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }
  function reveal(entry, tokens, scroll, focus) {
    if (!entry) return;
    clearHighlights();
    closeResults();
    if (scroll) {
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      entry.el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    }
    var heading = entry.el.querySelector('.timeline__content-title');
    if (heading && !heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    if (focus) (heading || entry.el).focus({ preventScroll: true });
    highlightEntry(entry, tokens);
    document.querySelectorAll('.search-target').forEach(function (el) { el.classList.remove('search-target'); });
    if (targetTimer) clearTimeout(targetTimer);
    entry.el.classList.add('search-target');
    entry.el.dispatchEvent(new CustomEvent('timeline:activate', { bubbles: true }));
    targetTimer = setTimeout(function () { entry.el.classList.remove('search-target'); }, 1800);
  }
  function goTo(entry) {
    if (!entry) return;
    reveal(entry, currentTokens, true, true);
    if (window.location.hash !== '#' + entry.id) {
      try { window.history.pushState(null, '', '#' + entry.id); } catch (e) { /* file:// etc. */ }
    }
  }
  function render(list) {
    resultsEl.innerHTML = '';
    if (!list.length) {
      resultsEl.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      activeIndex = -1;
      return;
    }
    list.forEach(function (entry, i) {
      var li = document.createElement('li');
      li.id = 'search-result-' + i;
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');
      var a = document.createElement('a');
      a.href = '#' + entry.id;
      a.tabIndex = -1;
      var titleSpan = document.createElement('span');
      titleSpan.className = 'search-result__title';
      if (entry.year) {
        var y = document.createElement('span');
        y.className = 'search-result__year';
        y.textContent = entry.title + ' ';
        titleSpan.appendChild(y);
      }
      titleSpan.appendChild(document.createTextNode(entry.dataText));
      var snip = document.createElement('span');
      snip.className = 'search-result__snippet';
      snip.textContent = snippetOf(entry, currentTokens);
      a.appendChild(titleSpan);
      a.appendChild(snip);
      li.appendChild(a);
      resultsEl.appendChild(li);
    });
    resultsEl.hidden = false;
    input.setAttribute('aria-expanded', 'true');
    setActive(0);
  }
  function doSearch() {
    if (timer) { clearTimeout(timer); timer = null; }
    clearHighlights();
    var q = input.value.trim();
    currentTokens = tokensOf(q);
    resultsQuery = q;
    if (q.length < 2 || !currentTokens.length) {
      results = [];
      closeResults();
      countEl.textContent = q ? 'حداقل ۲ نویسه بنویسید' : '';
      return;
    }
    var scored = [];
    entries.forEach(function (entry) {
      var s = scoreEntry(entry, currentTokens);
      if (s >= 0) scored.push({ entry: entry, score: s });
    });
    scored.sort(function (a, b) { return b.score - a.score || a.entry.order - b.entry.order; });
    results = scored.slice(0, 20).map(function (x) { return x.entry; });
    countEl.textContent = results.length ? faNum(results.length) + ' نتیجه یافت شد' : 'نتیجه‌ای یافت نشد';
    render(results);
  }

  input.addEventListener('input', function () {
    if (timer) clearTimeout(timer);
    timer = setTimeout(doSearch, 120);
  });
  input.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault();
      setActive(Math.min(activeIndex + 1, results.length - 1));
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault();
      setActive(Math.max(activeIndex - 1, 0));
    }
  });
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var q = input.value.trim();
    if (q.length < 2) return;
    if (!results.length || q !== resultsQuery) doSearch();
    goTo(results[activeIndex >= 0 ? activeIndex : 0]);
  });
  resultsEl.addEventListener('click', function (event) {
    var a = event.target.closest('a[href^="#"]');
    if (!a) return;
    event.preventDefault();
    var entry = byId[a.getAttribute('href').slice(1)];
    goTo(entry);
  });
  document.addEventListener('click', function (event) {
    if (!event.target.closest('.search-bar')) closeResults();
  });
  document.addEventListener('keydown', function (event) {
    var key = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k';
    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName || '') ||
      (document.activeElement && document.activeElement.isContentEditable);
    if (key) {
      event.preventDefault();
      if (document.activeElement !== input) {
        input.focus();
        input.select();
      }
    } else if (event.key === '/' && !typing) {
      event.preventDefault();
      input.focus();
    } else if (event.key === 'Escape' && !resultsEl.hidden) {
      closeResults();
    }
  });

  function deepTokens(entry) {
    var tokens = [];
    if (entry.year) tokens.push(entry.year);
    var label = normalizeText(entry.dataText);
    if (label) tokens.push(label);
    return tokens;
  }
  function applyHash() {
    var target = byId[window.location.hash.slice(1)];
    if (!target) {
      document.querySelectorAll('.search-target').forEach(function (el) { el.classList.remove('search-target'); });
      return;
    }
    reveal(target, deepTokens(target), false, false);
  }
  if (window.location.hash) applyHash();
  window.addEventListener('hashchange', applyHash);
})();
