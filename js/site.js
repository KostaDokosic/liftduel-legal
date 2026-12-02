/* LiftDuels site: reveal on scroll, tagline word reveal, pause the scoreboard off screen, eager images for print. No cookies, no tracking. */
(function () {
  'use strict';
  var d = document;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) { d.documentElement.classList.remove('js'); return; }

  var rv = d.querySelectorAll('.rv');
  if (rv.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    rv.forEach(function (el) { io.observe(el); });
  }

  var tag = d.querySelector('.tagline p');
  if (tag && !reduce) {
    var words = tag.textContent.trim().split(/\s+/);
    tag.textContent = '';
    words.forEach(function (w, i) {
      var s = d.createElement('span');
      s.className = 'w';
      s.textContent = w + (i < words.length - 1 ? ' ' : '');
      tag.appendChild(s);
    });
    var wio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-on'); wio.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -30% 0px', threshold: 0 });
    tag.querySelectorAll('.w').forEach(function (w) { wio.observe(w); });
  }

  var board = d.querySelector('.duel');
  if (board) {
    var bio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { board.classList.toggle('is-paused', !e.isIntersecting); });
    });
    bio.observe(board);
  }

  // The hero phone follows the pointer a little (only with a mouse and without reduced motion).
  var body3d = d.querySelector('.p3d__body');
  var heroEl = d.querySelector('.hero');
  if (body3d && heroEl && !reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var base = { ry: parseFloat(getComputedStyle(body3d).getPropertyValue('--ry')) || -24, rx: parseFloat(getComputedStyle(body3d).getPropertyValue('--rx')) || 6 };
    var raf = 0, tx = 0, ty = 0;
    var apply = function () { raf = 0; body3d.style.setProperty('--ry', (base.ry + tx * 14) + 'deg'); body3d.style.setProperty('--rx', (base.rx - ty * 10) + 'deg'); };
    heroEl.addEventListener('pointermove', function (ev) {
      var r = heroEl.getBoundingClientRect();
      tx = (ev.clientX - r.left) / r.width * 2 - 1; ty = (ev.clientY - r.top) / r.height * 2 - 1;
      if (!raf) raf = requestAnimationFrame(apply);
    });
    heroEl.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(apply); });
  }

  // Optional demo video: the hero loop plays only while visible and never with reduced motion; the full video opens in a dialog.
  var loop = d.querySelector('.hero__video');
  if (loop) {
    if (reduce) { loop.removeAttribute('autoplay'); loop.pause(); }
    else {
      var vio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { if (e.isIntersecting) { var p = loop.play(); if (p && p.catch) p.catch(function () {}); } else loop.pause(); });
      });
      vio.observe(loop);
    }
  }
  var dlg = d.getElementById('demo');
  if (dlg && dlg.showModal) {
    var dv = dlg.querySelector('video');
    d.querySelectorAll('[data-video="demo"]').forEach(function (a) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); dlg.showModal(); dv.load(); var p = dv.play(); if (p && p.catch) p.catch(function () {}); });
    });
    var closeDlg = function () { dv.pause(); dlg.close(); };
    dlg.querySelector('.vid__x').addEventListener('click', closeDlg);
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) closeDlg(); });
    dlg.addEventListener('close', function () { dv.pause(); });
  }

  window.addEventListener('beforeprint', function () {
    d.querySelectorAll('img[loading="lazy"]').forEach(function (img) { img.loading = 'eager'; });
    d.querySelectorAll('.rv').forEach(function (el) { el.classList.add('is-in'); });
  });
})();
