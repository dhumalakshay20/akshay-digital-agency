/* Scroll motion shared by the clinic demo and the portfolio.
   Wide screens with a mouse get ScrollSmoother; phones keep native scrolling.
   Reduced motion, or a missing GSAP file, leaves the page still and fully readable. */
window.Motion = (() => {
  const g = window.gsap, ST = window.ScrollTrigger;
  const has = !!(g && ST);
  const still = matchMedia('(prefers-reduced-motion:reduce)');
  const wide = matchMedia('(min-width:992px) and (pointer:fine)');
  if (has) g.registerPlugin(ST, ...[window.ScrollSmoother, window.SplitText].filter(Boolean));
  const live = () => has && !still.matches;
  let ctx, sm, scene, curtain;

  const smooth = () => {
    const want = live() && wide.matches && window.ScrollSmoother;
    if (want && !sm) sm = window.ScrollSmoother.create({ smooth: 1.1, onFocusIn: (s, e) => e.target.tabIndex !== -1 /* a menu jump focuses its section; don't re-centre it */ });
    if (!want && sm) { sm.kill(); sm = null; }
  };
  const drop = () => { ctx?.revert(); ctx = null; };
  /* `when` settles when the hero may start moving */
  const build = when => {
    smooth();
    if (!live()) return;
    const mine = ctx = g.context(() => {});
    ctx.add(() => scene({ wide: wide.matches, go: f => when.then(() => mine === ctx && f()) }));
    ST.refresh();
  };
  const fonts = () => Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1200))]);

  const start = f => {
    scene = f;
    const redo = () => { drop(); build(Promise.resolve()); };
    build(fonts());
    document.fonts.ready.then(() => live() && ST.refresh());
    wide.addEventListener('change', redo);
    still.addEventListener('change', redo);
  };
  /* Change the page's text or photos behind a curtain */
  const swap = (change, ready) => {
    const c = document.getElementById('wipe');
    if (!live() || !c) { drop(); change(); build(Promise.resolve()); return; }
    curtain?.kill();
    if (!c.classList.contains('on')) { c.classList.add('on'); g.set(c, { yPercent: 100 }); }
    let lift; const up = new Promise(r => lift = r);
    curtain = g.to(c, { yPercent: 0, duration: .5, ease: 'power3.inOut', onComplete: async () => {
      drop(); change(); build(up);
      const mine = curtain;
      await Promise.race([Promise.resolve(ready?.()).catch(() => {}), new Promise(r => setTimeout(r, 1000))]);
      if (mine !== curtain) return;
      lift();
      curtain = g.to(c, { yPercent: -100, duration: .7, ease: 'power3.inOut', onComplete: () => c.classList.remove('on') });
    } });
  };

  const words = el => {
    if (!window.SplitText) return [el];
    return window.SplitText.create(el, { type: 'words', aria: 'none' }).words;
  };
  const reveal = (sel, from = {}) => g.utils.toArray(sel).forEach(el => {
    const i = [...el.parentElement.children].indexOf(el) % 4;
    g.from(el, { opacity: 0, y: 44, duration: .9, delay: i * .07, ease: 'power3.out', clearProps: 'opacity,transform,clipPath', ...from,
      scrollTrigger: { trigger: el, start: 'clamp(top 92%)', once: true } });
  });
  const heading = sel => g.utils.toArray(sel).forEach(el =>
    g.from(words(el), { opacity: 0, y: '.6em', duration: .8, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'clamp(top 90%)', once: true } }));
  /* Bar slides away while reading down and returns on the way up */
  const bar = el => ST.create({ start: 0, end: 'max', onUpdate: s =>
    el.classList.toggle('away', s.direction > 0 && s.scroll() > 320 && !el.querySelector('.collapse.show,.collapsing')) });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.hash.slice(1));
    if (!to) return;
    e.preventDefault();
    const top = a.hash === '#top';
    if (sm) sm.scrollTo(top ? 0 : to, true, 'top ' + (to.dataset.gap ?? 24) + 'px');
    else if (top) scrollTo({ top: 0, behavior: still.matches ? 'auto' : 'smooth' });
    else to.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    if (!top) { to.tabIndex = -1; to.focus({ preventScroll: true }); }
  });
  return { start, swap, words, reveal, heading, bar, refresh: () => live() && ST.refresh() };
})();
