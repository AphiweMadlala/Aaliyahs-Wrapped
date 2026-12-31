/* Builds every chapter from the data files. */
(function () {
  const L = window.CONTENT.labels, C = window.CONTENT, M = window.MEDIA, X = window.EXTRAS, S = window.SETTINGS;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const stat = (id) => window.STATS.find((s) => s.id === id);

  /* ---------- media ---------- */
  const webp = (p) => ((window.WEBP || []).includes(p) ? p.replace(/\.jpg$/, ".webp") : "");
  const source = (path, media) => `<source${media ? ` media="${media}"` : ""} type="image/webp" srcset="${esc(path)}">`;
  function media(m, cls, opts) {
    opts = opts || {};
    const cap = opts.caption === false ? "" : (opts.caption || m.caption);
    /* a looping clip can name a still frame, shown when reduced motion is on */
    const calm = "(prefers-reduced-motion: reduce)";
    const still = m.still ? (webp(m.still) ? source(webp(m.still), calm) : "") + `<source media="${calm}" srcset="${esc(m.still)}">` : "";
    const light = m.src && webp(m.src) ? source(webp(m.src)) : "";
    /* the picture's real size, so its space is held before it loads and nothing jumps */
    const size = (window.SIZES || {})[m.src];
    const dims = size ? ` width="${size[0]}" height="${size[1]}"` : "";
    const inner = m.src
      ? `<button class="zoom" type="button"${m.pan ? " data-pan" : ""} aria-label="Enlarge: ${esc(m.alt)}"><picture>${still}${light}<img src="${esc(m.src)}" alt="${esc(m.alt)}"${dims} loading="${m.eager ? "eager" : "lazy"}"${m.eager ? ' fetchpriority="high"' : ""} decoding="async"${m.focus ? ` style="object-position:${esc(m.focus)}"` : ""}></picture>${(m.highlights || []).map(([top, h]) => `<i class="hl" style="top:${top}%;height:${h}%"></i>`).join("")}</button>`
      : `<div class="ph" style="aspect-ratio:${m.ratio}" role="img" aria-label="Placeholder: ${esc(m.label)}">
           <span class="ph-label">${esc(m.label)}</span><span class="ph-file">${esc(m.file.replace("assets/", ""))}</span></div>`;
    const shape = size ? ` style="--r:${(size[0] / size[1]).toFixed(4)}"` : "";
    return `<figure class="media ${cls || ""}"${shape}>${inner}${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
  }

  /* ---------- stats ---------- */
  const num = (n, sep) => n.toLocaleString("en-US").replace(/,/g, sep || ",");
  const counter = (n) => `<span data-count="${n}">${num(n)}</span>`;

  function statPanel(s) {
    const title = `<h3 data-reveal>${esc(s.heading)}</h3>`;
    const copy = s.description ? `<p class="stat-copy" data-reveal>${esc(s.description)}</p>` : "";
    let body;
    if (s.ranking) {
      body = `${copy}
        <div class="choices" role="group" aria-label="${esc(s.label)}">
          ${s.shown.map((o) => `<button type="button" data-guess="${esc(o)}">${esc(o)}</button>`).join("")}
        </div>
        <ol class="ranking" aria-live="polite" hidden>
          ${s.ranking.map((o, i) => `<li data-answer="${esc(o)}"><b>${i + 1}</b><span>${esc(o)}</span></li>`).join("")}
        </ol>`;
    } else if (s.from) {
      const total = num(stat(s.from).value, "\u00a0");
      const parts = s.description.split("{n}");
      body = `<p class="sentence" data-reveal>${esc(parts[0])}<strong>${total}</strong>${esc(parts[1])}</p>`;
    } else {
      const big = `<p class="big">${counter(s.value)}${s.suffix || ""}</p>${s.unit ? `<p class="unit">${esc(s.unit)}</p>` : ""}`;
      const date = s.date ? `<p class="when-was"><time datetime="${s.iso}">${esc(s.date)}</time></p>` : "";
      body = `<div data-reveal>${big}</div>${copy}${date}`;
    }
    return `<div class="panel ${s.theme}" id="stat-${s.id}">${title}${body}</div>`;
  }

  /* any stat switched back on without its own design gets this one */
  function plainPanel(s) {
    if (s.value === null && !S.showPlaceholders) return "";
    const v = s.value === null ? `<p><span class="token">${esc(s.token)}</span></p>`
      : `<p class="big">${typeof s.value === "number" ? counter(s.value) : esc(s.value)}</p>`;
    return `<div class="panel p-love" id="stat-${s.id}"><h3 data-reveal>${esc(s.label)}</h3><div data-reveal>${v}</div></div>`;
  }

  /* ---------- shared bits ---------- */
  const head = (n, title, sub) =>
    `<header class="head"><h2 id="t${n}">${title}</h2><p class="sub">${esc(sub)}</p></header>`;
  const horseshoe = `<svg class="shoe" viewBox="0 0 100 100" aria-hidden="true"><path d="M22 90 C6 68 8 30 26 17 C40 6 60 6 74 17 C92 30 94 68 78 90" fill="none" stroke="currentColor" stroke-width="15" stroke-linecap="butt"/><g fill="var(--hole,#2547F9)"><circle cx="19" cy="72" r="2.6"/><circle cx="16.5" cy="52" r="2.6"/><circle cx="24" cy="30" r="2.6"/><circle cx="76" cy="30" r="2.6"/><circle cx="83.5" cy="52" r="2.6"/><circle cx="81" cy="72" r="2.6"/></g></svg>`;

  const ch = {};

  ch.c1 = () => `
  <section class="chapter c1" id="ch1" data-ch="1" aria-labelledby="t1">
    <div class="c1-hero">
      <div class="blob b1"></div><div class="blob b2"></div>
      <svg class="burst" viewBox="-50 -50 100 100" aria-hidden="true"><path d="${burst(16, 49, 33)}"/></svg>
      <h1 id="t1" aria-label="Your 2026, Wrapped">
        <span class="l1">Your</span><span class="l2">2026,</span><span class="l3">Wrapped</span>
      </h1>
      <div class="ribbon" aria-hidden="true"><div>${"<span>Aaliyah</span><span>2026</span>".repeat(8)}</div></div>
      <p class="cue" aria-hidden="true">${esc(L.cue)}</p>
    </div>
    <div class="c1-letter">
      ${media(M.opener, "c1-portrait", { caption: false })}
      ${C.c1.copy.map((p) => `<p data-reveal>${esc(p)}</p>`).join("")}
    </div>
  </section>`;

  ch.c2 = () => `
  <section class="chapter c2" id="ch2" data-ch="2" aria-labelledby="t2">
    ${head(2, C.c2.title, C.c2.subtitle)}
    <div class="stamp" data-reveal>
      <p class="date">${esc(C.c2.date)}</p>
      <p class="time">${esc(C.c2.time)}</p>
    </div>
    <div class="thread">
      <div class="node" data-reveal>${horseshoe}</div>
      <div class="pfp" data-reveal>${media(M.horse, "round", { caption: false })}</div>
      ${media(M.start[0], "shot s1", { caption: false })}
      ${media(M.start[1], "shot s2")}
      <p class="letter" data-reveal>${esc(C.c2.copy)}</p>
      ${media(M.start[2], "shot s3", { caption: false })}
    </div>
  </section>`;

  ch.twist = () => `
  <section class="interlude twist" aria-labelledby="twist-t">
    <h2 id="twist-t" data-reveal>The star of the show</h2>
    <div class="poster" data-reveal>
      <p class="poster-top">${esc(L.twist.top)}</p>
      <div class="poster-art">
        <svg class="rays" viewBox="-50 -50 100 100" aria-hidden="true"><path d="${burst(28, 50, 30)}"/></svg>
        ${media(M.horse, "round", { caption: false })}
      </div>
      <p class="poster-name">${esc(L.twist.name)}</p>
      <p class="poster-role">${esc(L.twist.role)}</p>
    </div>
    <ol class="chain">
      ${L.twist.chain.map((t) => `<li data-reveal>${esc(t)}</li>`).join("")}
    </ol>
  </section>`;

  ch.c3 = () => `
  <section class="chapter c3" id="ch3" data-ch="3" aria-labelledby="t3">
    <div class="c3-open">
      ${head(3, "Your milestones", C.c3.subtitle)}
      <p class="c3-intro" data-reveal>${esc(C.c3.intro)}</p>
    </div>
    <article class="feat road">
      <div class="sign" data-reveal><b>01</b><h3>${esc(C.c3.roadTitle)}</h3></div>
      ${media(M.driving, "wonky", { caption: false })}
      <p data-reveal>${esc(C.c3.road)}</p>
      <div class="lane" aria-hidden="true"></div>
    </article>
    <article class="feat scholar">
      <h3 data-reveal><b>02</b>${esc(C.c3.resultsTitle)}</h3>
      <p class="huge" data-reveal><span>${C.c3.distinctions}</span><mark>Distinctions.</mark></p>
      <div class="sheet" data-reveal>${media(M.results, "", { caption: false })}<span class="seal">of ${C.c3.modules}</span></div>
      <p class="hint">Tap your results to zoom in, then swipe sideways.</p>
      <p class="body" data-reveal>${esc(C.c3.results)}</p>
    </article>
    <article class="feat work">
      <h3 data-reveal><b>03</b>${esc(C.c3.workTitle)}</h3>
      ${media(M.work, "", { caption: false })}
      <p class="body" data-reveal>${esc(C.c3.work)}</p>
    </article>
    <div class="finale" data-reveal aria-label="${esc(C.c3.finale)}">
      <p aria-hidden="true"><span>And you did all of that in</span><strong>ONE</strong><span>year.</span></p>
    </div>
  </section>`;

  ch.c4 = () => `
  <section class="chapter c4" id="ch4" data-ch="4" aria-labelledby="t4">
    ${head(4, C.c4.title, C.c4.subtitle)}
    <p class="note" data-reveal>${esc(C.c4.copy)}</p>
    <div class="pile">${M.funny.map((m, i) => media(m, "snap p" + (i % 6))).join("")}</div>
    <p class="hint">Tap a photo to pull it out of the pile.</p>
  </section>`;

  ch.things = () => {
    const rows = X.things.filter((t) => t.items.length || S.showPlaceholders);
    if (!rows.length) return "";
    return `<section class="interlude things" aria-labelledby="things-t">
      <h2 id="things-t" data-reveal>${esc(X.thingsTitle)}</h2>
      <div class="stickers">${rows.map((t, i) => `
        <div class="sticker k${i % 6}" data-reveal>
          <h3>${esc(t.name)}</h3>
          <ul>${(t.items.length ? t.items.map((x) => `<li>${esc(x)}</li>`) : [`<li><span class="token">${t.token}</span></li>`]).join("")}</ul>
        </div>`).join("")}</div>
    </section>`;
  };

  ch.c5 = () => `
  <section class="chapter c5" id="ch5" data-ch="5" aria-labelledby="t5">
    ${head(5, "Your<br>Personal<br>Runway", C.c5.subtitle)}
    <p class="standfirst" data-reveal>${esc(C.c5.copy)}</p>
    <article class="look one">
      ${media(M.jeansBoots, "", { caption: false })}
      <h3 data-reveal>Jeans <em>&amp;</em> boots</h3>
      <p class="cap">${esc(L.looks[0])}</p>
    </article>
    <article class="look two">
      <h3 data-reveal>Parisian<br>vintage</h3>
      ${media(M.pinkDress, "", { caption: false })}
      <p class="cap">${esc(L.looks[1])}</p>
    </article>
    <article class="look three">
      <div>
        <h3 data-reveal>Gas<br>Outfit</h3>
        <p class="cap">${esc(L.looks[2])}</p>
      </div>
      ${media(M.pinkTop, "", { caption: false })}
    </article>
  </section>`;

  ch.c6 = () => `
  <section class="chapter c6" id="ch6" data-ch="6" aria-labelledby="t6">
    ${head(6, "Spawning point", C.c6.subtitle)}
    <p class="page-note" data-reveal>${esc(C.c6.copy)}</p>
    <div class="album">${M.little.map((m, i) => `<div class="pola q${i % 4}" data-reveal>${media(m, "")}</div>`).join("")}</div>
    <div class="haircut" data-reveal>
      <h3>Honourable mention</h3>
      <div class="pola big">${media(M.haircut, "", { caption: "Not an old one but it’s most definitely a favourite" })}</div>
      <svg class="arrow" viewBox="0 0 120 80" aria-hidden="true"><path d="M6 8 C60 2 104 24 92 66 M92 66 L78 52 M92 66 L104 48"/></svg>
    </div>
  </section>`;

  ch.c7 = () => `
  <section class="chapter c7" id="ch7" data-ch="7" aria-labelledby="t7">
    ${head(7, "Peak<br>moments", C.c7.subtitle)}
    <p class="speech" data-reveal>${esc(C.c7.copy)}</p>
    ${M.moments.map((m, i) => `
      <article class="induct h${i % 4}" data-reveal>
        <p class="plaque"><b>${String(i + 1).padStart(2, "0")}</b><span>${esc(L.plaques[i % L.plaques.length])}</span></p>
        ${m.sixSeven
          ? `<div class="sixes"><div class="frame">${media(m, "", { caption: m.caption || false })}</div>${"<i aria-hidden=\"true\">67</i>".repeat(12)}</div>`
          : `<div class="frame">${media(m, "", { caption: m.caption || false })}</div>`}
      </article>`).join("")}
    <p class="hint">Tap a screenshot to read it full size.</p>
  </section>`;

  ch.stats = () => {
    const html = window.STATS.filter((s) => !s.omit).map((s) => (s.heading ? statPanel(s) : plainPanel(s))).join("");
    return html ? `<section class="interlude numbers" aria-label="2026 in numbers">${html}</section>` : "";
  };

  ch.timeline = () => {
    const rows = X.timeline.filter((e) => !e.placeholder || S.showPlaceholders)
      .map((e, i) => ({ e, i }))
      .sort((a, b) => (a.e.sort && b.e.sort ? a.e.sort.localeCompare(b.e.sort) : a.i - b.i));
    const tok = (s) => (/^\[.*\]$/.test(s) ? (S.showPlaceholders ? `<span class="token">${esc(s)}</span>` : "") : esc(s));
    return `<section class="interlude timeline" aria-labelledby="tl-t">
      <h2 id="tl-t" data-reveal>The 2026 timeline</h2>
      <ol class="track">
        <span class="fill" aria-hidden="true"></span>
        ${rows.map(({ e }) => `<li data-reveal>
          ${e.date ? `<p class="when">${tok(e.date)}${e.time ? `, ${esc(e.time)}` : ""}</p>` : ""}
          <p class="what">${tok(e.title)}</p>${e.note ? `<p class="aside">${esc(e.note)}</p>` : ""}</li>`).join("")}
        <li class="next" data-reveal><p class="when">2027</p><p class="what">Whatever comes next.</p></li>
      </ol>
    </section>`;
  };

  ch.c8 = () => `
  <section class="chapter c8" id="ch8" data-ch="8" aria-labelledby="t8">
    ${head(8, "One For The Books", C.c8.subtitle)}
    <div class="quiet">${C.c8.copy.map((p) => `<p data-read>${esc(p)}</p>`).join("")}</div>
  </section>`;

  ch.c9 = () => {
    const shots = M.together.slice();
    let roll = "";
    /* spread the photos evenly between the credit lines */
    const rows = C.c9.credits.length, total = shots.length;
    C.c9.credits.forEach(([role, name], i) => {
      roll += `<div class="credit" data-reveal><span>${esc(role)}</span><b>${esc(name)}</b></div>`;
      if (Math.floor(((i + 1) * total) / rows) > Math.floor((i * total) / rows)) roll += media(shots.shift(), "us", { caption: false });
    });
    roll += shots.map((m) => media(m, "us", { caption: false })).join("");
    return `
  <section class="chapter c9" id="ch9" data-ch="9" aria-labelledby="t9">
    <div class="roll" id="roll">
      <h2 id="t9" data-reveal>End Credits</h2>
      <p class="title-card" data-reveal>Aaliyah Wrapped 2026</p>
      ${roll}
      <div class="made-by" data-reveal>
        <div class="credit"><span>${esc(C.c9.signoff[0])}</span><b>${esc(C.c9.signoff[1])}</b></div>
        ${media(M.signoff, "us", { caption: false })}
      </div>
    </div>
    <div class="next-year" id="next-year">
      <div class="next-head" data-reveal>
        <h3>${esc(C.c9.nextTitle)}</h3>
        <p>${esc(C.c9.nextSubtitle)}</p>
      </div>
      <div class="next-copy">${C.c9.nextCopy.map((p) => `<p data-read>${esc(p)}</p>`).join("")}</div>
    </div>
    <div class="lily" id="lily">
      <div class="lily-stage"><div class="lily-view" role="img" aria-label="Pink Oriental lilies with butterflies, turning in three dimensions"></div></div>
    </div>
    <div class="the-end" id="the-end">
      <p class="e1" data-reveal>${esc(C.c9.final[0])}</p>
      <p class="e2" data-reveal>${esc(C.c9.final[1])}</p>
    </div>
  </section>`;
  };

  function burst(points, r1, r2) {
    let d = "";
    for (let i = 0; i < points * 2; i++) {
      const a = (Math.PI * i) / points, r = i % 2 ? r2 : r1;
      d += (i ? "L" : "M") + (Math.cos(a) * r).toFixed(1) + " " + (Math.sin(a) * r).toFixed(1);
    }
    return d + "Z";
  }

  document.getElementById("story").innerHTML =
    ["c1", "c2", "twist", "c3", "c4", "things", "c5", "c6", "c7", "stats", "timeline", "c8", "c9"]
      .map((k) => ch[k]()).join("");
})();
