// T813: helpers for the console of the page (README.md): the hour of the world in which a land has the weather one wants to look at. With SCHERMO
// (../a-schermo/browser.js) beside it. Loaded with <script src="/tempo.js"> once copied into dist/ (the CSP forbids eval).
(() => {
  const k = () => window.session?.k ?? window.quine ?? window.rune?.k ?? window.rune;
  const singleton = (name) => k().ecs.get(k().ecs.query(name)[0], name);
  const T = (window.TEMPO = {
    /** The lands in sight: their climates (places of each), what the sky does over them; what is seen here, and what the people know of it. */
    terre: () => Object.entries(singleton('weather_now').lands).filter(([, l]) => l).map(([name, l]) => ({ name, luoghi: l.places, climi: { ...l.climates }, ...l.look, forte: l.hard })),
    qui() {
      const p = k().wandererCarpet(), S = k().config.chunkSize, v = k().ambientSeen();
      return { ora: +(T.adesso() / k().daySeconds()).toFixed(3), addosso: k().ecs.get(k().wandererEntity, 'weather_here'), aspetto: v?.looks[v.at[`${Math.floor(p.x / S)},${Math.floor(p.y / S)}`]], gente: k().weatherAt(p), cade: window.view?.windborne?.falling };
    },
    /** The seconds of the world since its first dawn, as the module counts them. */
    adesso() {
      const d = k().hourNow();
      return d.day * d.length + d.seconds;
    },
    /** The next hour, from now, in which the sky of a land is `kind` with at least so much of it: the seconds as `adesso`. */
    quando(kind, land, climates, least = 0.5, days = 60) {
      const L = k().daySeconds(), from = Math.ceil(T.adesso());
      for (let t = from; t < from + days * L; t += 10) {
        const l = k().runModule('sys.weather', 'look', singleton('weather'), land, climates, t, L).value;
        if (l?.kind === kind && (l.amount || l.fog?.[0] || 0) >= least) return t;
      }
      return undefined;
    },
    /** The world at that hour (its clock moved ahead, never back), and a few seconds of it. */
    vai(t, seconds = 8) {
      k().time += t - T.adesso();
      SCHERMO.passi(seconds * 60);
      return T.qui();
    },
  });
  return 'TEMPO';
})();
