(() => {
  const { GUIDE, COUPLES, ACHATS } = window;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
  const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const plu = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  let toastT;
  const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3500); };

  /* ---------- État enregistré sur l’appareil (ne pas renommer les clés) ---------- */
  const KEY = 'culasse-etapes', VKEY = 'culasse-vis', IKEY = 'culasse-ici', MKEY = 'culasse-minuteur';
  const vis0 = () => ({ des: { p: 0, n: 0 }, ser: { p: 0, n: 0 } });
  let done = load(KEY, {}), vis = { ...vis0(), ...load(VKEY, {}) }, ici = load(IKEY, '');

  /* ---------- Les fenêtres, dans l’ordre : ouverture de phase, étapes, fin de partie ---------- */
  const pages = [], steps = [];
  GUIDE.forEach((part, pi) => {
    let n = 0, k = 0;
    part.n = part.phases.reduce((a, p) => a + p.etapes.length, 0);
    part.phases.forEach((ph, i) => {
      ph.id = `${part.id}-ph${i + 1}`; ph.items = [];
      pages.push({ id: ph.id, type: 'ph', part, ph, first: !i });
      ph.etapes.forEach(st => {
        const s = { id: `${part.id}-${st.id || ++k}`, type: 'st', part, ph, st, n: ++n };
        ph.items.push(s); steps.push(s); pages.push(s);
      });
    });
    pages.push({ id: part.id + '-fin', type: 'fin', part, nextPart: GUIDE[pi + 1] });
  });
  const of = part => steps.filter(s => s.part === part);
  const nDone = list => list.filter(s => done[s.id]).length;
  const setDone = (id, on) => { if (on) done[id] = 1; else delete done[id]; store(KEY, done); };

  // La fenêtre où reprendre : la dernière vue si elle reste à faire, sinon la prochaine étape non cochée.
  const resume = () => {
    const i = pages.findIndex(p => p.id === ici), todo = p => p.type === 'st' && !done[p.id];
    if (i >= 0 && (pages[i].type === 'ph' || todo(pages[i])) && steps.some(todo)) return pages[i];
    const s = pages.slice(Math.max(i, 0)).find(todo) || pages.find(todo);
    if (!s) return pages[pages.length - 1];
    return nDone(s.ph.items) || s !== s.ph.items[0] ? s : pages[pages.indexOf(s) - 1];
  };

  /* ---------- Dessin du joint : 4 cylindres, 10 trous de vis ---------- */
  const gasket = ({ L, W, m, p, off, r, h, pc }) => {
    const at = (a, b) => h ? [a, b] : [b, a];
    const c = (a, b, R, x = '') => { const [X, Y] = at(a, b); return `<circle cx="${X}" cy="${Y}" r="${R}" ${x}/>`; };
    const box = (a, b, l, w, R, x = '') => { const [X, Y] = at(a, b), [w1, h1] = at(l, w); return `<rect x="${X}" y="${Y}" width="${w1}" height="${h1}" rx="${R}" ${x}/>`; };
    const B = [0, 1, 2, 3, 4].flatMap(i => [off, W - off].map(b => [m + i * p, b])), C = [0, 1, 2, 3].map(i => m + (i + .5) * p);
    const shape = box(m - 14, off - 9, 4 * p + 28, W - 2 * off + 18, 16) + B.map(([a, b]) => c(a, b, 19)).join('');
    return `<svg viewBox="0 0 ${h ? `${L} ${W}` : `${W} ${L}`}" aria-hidden="true"><g transform="translate(5 7)" fill="#0F2270">${shape}</g><g fill="#D3D9E4">${shape}</g>
      ${h ? '' : C.map(a => [off - 2, W - off - 5].map(b => box(a - 15, b, 30, 7, 3.5, 'fill="#1F3FB5"')).join('')).join('')}
      ${B.map(([a, b]) => c(a, b, 12, 'fill="none" stroke="#9AA4B8" stroke-width="2"') + c(a, b, 8, 'fill="#1F3FB5"')).join('')}
      ${C.map((a, i) => {
        const len = 2 * Math.PI * r, v = pc ? pc[i] : 0, [X, Y] = at(a, W / 2);
        return c(a, W / 2, r + 8, 'fill="none" stroke="#9AA4B8" stroke-width="2.500"') + c(a, W / 2, r + 2, `fill="${v === 100 ? '#FF9DBB' : '#172F90'}"`)
          + (pc ? `<circle cx="${X}" cy="${Y}" r="${r}" fill="none" stroke="#FF9DBB" stroke-width="7" stroke-linecap="butt" stroke-dasharray="${len * v / 100} ${len}" transform="rotate(-90 ${X} ${Y})"/>
          ${v === 100 ? `<path d="M${X - 13} ${Y}l9 10 17-20" fill="none" stroke="#3A0718" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="${X}" y="${Y + 7}" text-anchor="middle" fill="#fff" style="font:800 20px var(--d)">${v} %</text>`}` : '');
      }).join('')}</svg>`;
  };

  /* ---------- Accueil ---------- */
  const home = () => {
    const pc = GUIDE.map(p => { const k = nDone(of(p)); return k && k < p.n ? Math.min(99, Math.max(1, Math.round(k / p.n * 100))) : k ? 100 : 0; });
    $('#carte').innerHTML = gasket({ L: 400, W: 150, m: 26, p: 87, off: 24, r: 31, pc })
      + `<div>${GUIDE.map((p, i) => { const k = nDone(of(p)); return `<a href="#${p.id}"><b>${esc(p.titre)}</b><span>${pc[i] === 100 ? 'Terminé' : k ? `${k} sur ${p.n} étapes` : `${p.n} étapes`}</span></a>`; }).join('')}</div>`;
    const r = resume(), any = nDone(steps) || ici;
    $('#go').innerHTML = nDone(steps) === steps.length ? 'Tout est terminé<small>Revoir la dernière fenêtre</small>'
      : any ? `Continuer<small>${esc(r.type === 'st' ? r.st.h : r.type === 'ph' ? r.ph.titre : r.part.titre)}</small>` : 'Commencer la dépose';
    const left = ACHATS.filter(a => !done[a[0]]).length;
    $('#nach').textContent = left ? `${plu(ACHATS.length - left, 'pièce')} sur ${ACHATS.length} dans le panier` : 'Tout est acheté';
    $('#rstall').hidden = !Object.keys(done).length && !ici;
  };
  $('#go').addEventListener('click', () => go(resume().id));

  /* ---------- Liste des étapes ---------- */
  let planPart = GUIDE[0].id;
  const plan = () => {
    const part = GUIDE.find(p => p.id === planPart), open = $$('#plan details[open]').map(d => d.id), here = pages.find(p => p.id === ici);
    $('#segp').innerHTML = GUIDE.map(p => `<a href="#${p.id}"${p === part ? ' aria-current="true"' : ''}>${esc(p.court)}</a>`).join('');
    const cur = here?.part === part && here.ph ? here.ph : part.phases.find(h => nDone(h.items) < h.items.length);
    $('#plan').innerHTML = `<h2>${esc(part.titre)}</h2><p>${esc(part.intro)}</p>` + part.phases.map(h => {
      const k = nDone(h.items);
      return `<details class="f" id="d-${h.id}"${open.includes('d-' + h.id) || (!open.length && h === cur) ? ' open' : ''}><summary><b>${esc(h.titre)}</b><span>${h.sachet ? `Sachet ${h.sachet}<br>` : ''}${k === h.items.length ? 'Fini' : `${k} sur ${h.items.length}`}</span></summary>
        <ol>${h.items.map(s => `<li><button type="button" class="ck" data-n="${s.n}" data-ck="${s.id}" aria-pressed="${!!done[s.id]}" aria-label="Étape ${s.n} faite"></button><a href="#${s.id}">${esc(s.st.h)}</a></li>`).join('')}</ol></details>`;
    }).join('') + (nDone(of(part)) ? `<p><button type="button" class="txt" id="rst">Effacer les coches de cette partie</button></p>` : '');
  };
  // Effacer demande deux touches : la première arme le bouton pendant 4 secondes.
  const twice = (b, go) => {
    if (b.dataset.arm) { b.textContent = b.dataset.arm; delete b.dataset.arm; go(); return; }
    b.dataset.arm = b.textContent; b.textContent = 'Toucher encore pour effacer';
    setTimeout(() => { if (b.dataset.arm) { b.textContent = b.dataset.arm; delete b.dataset.arm; } }, 4000);
  };
  $('#plan').addEventListener('click', e => {
    const c = e.target.closest('[data-ck]');
    if (c) { setDone(c.dataset.ck, !done[c.dataset.ck]); plan(); $(`[data-ck="${c.dataset.ck}"]`).focus(); }
    if (e.target.id === 'rst') twice(e.target, () => { of(GUIDE.find(p => p.id === planPart)).forEach(s => delete done[s.id]); store(KEY, done); plan(); });
  });
  $('#rstall').addEventListener('click', e => twice(e.currentTarget, () => { done = {}; vis = vis0(); ici = ''; store(KEY, done); store(VKEY, vis); store(IKEY, ici); buy(); home(); }));

  /* ---------- Couples ---------- */
  const rows = r => `<div class="tq">${r.map(([a, b]) => `<div><span>${a}</span><b>${esc(b).replace(/ \| /g, '\n')}</b></div>`).join('')}</div>`;
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  $$('.cpl').forEach((box, i) => {
    box.innerHTML = `<input type="search" id="cq${i}" placeholder="Chercher une pièce" aria-label="Chercher une pièce" autocomplete="off"><div></div>`;
    const draw = () => {
      const q = plain($('input', box).value.trim());
      const hit = COUPLES.map(([g, r]) => [g, plain(g).includes(q) ? r : r.filter(x => plain(x[0]).includes(q))]).filter(g => g[1].length);
      box.lastElementChild.innerHTML = hit.map(([g, r]) => `<h3>${esc(g)}</h3>${rows(r.map(x => [esc(x[0]), x[1]]))}`).join('') || '<p>Aucune pièce de ce nom. Essayez un mot plus court, par exemple « vis ».</p>';
    };
    $('input', box).addEventListener('input', draw); draw();
  });

  /* ---------- Achats ---------- */
  const buy = () => { $('#buy').innerHTML = ACHATS.map(([k, t]) => `<label><input type="checkbox" id="${k}"${done[k] ? ' checked' : ''}><span>${esc(t)}</span></label>`).join(''); };
  $('#buy').addEventListener('change', e => setDone(e.target.id, e.target.checked));
  $('#cp').addEventListener('click', async () => {
    const text = 'Joint de culasse Picanto 1.2 (G4LA), à acheter\n' + ACHATS.filter(a => !done[a[0]]).map(a => '- ' + a[1]).join('\n');
    try { await navigator.clipboard.writeText(text); toast('Liste copiée'); } catch { toast('La copie est bloquée par ce navigateur.'); }
  });

  /* ---------- Vis de culasse ---------- */
  // Même disposition que le dessin Kia : rangée du haut puis du bas, de gauche à droite.
  const BOLTS = {
    des: { rows: [[4, 6, 9, 7, 1], [2, 8, 10, 5, 3]], fait: 'desserrée', fin: 'Les 10 vis sont retirées',
      passes: [['¼ de tour', 'chaque vis'], ['½ tour', 'chaque vis'], ['Retirer', 'les vis']],
      note: 'Kia demande plusieurs passes dans cet ordre, sans donner de fraction de tour : ¼ puis ½ tour est un conseil d’atelier.' },
    ser: { rows: [[7, 5, 2, 4, 10], [9, 3, 1, 6, 8]], fait: 'serrée', fin: 'Les 10 vis sont serrées',
      passes: [['12,7 – 16,7', 'N·m'], ['+ 90 – 95°', 'à l’angle'], ['+ 120 – 125°', 'à l’angle']],
      note: 'Vis neuves uniquement. Faites la passe sur les 10 vis avant de commencer la suivante.' }
  };
  const bolts = () => {
    const el = $('.bm'); if (!el) return;
    const m = el.dataset.mode, B = BOLTS[m], s = vis[m], fin = s.p >= 3, G = { L: 360, W: 206, m: 30, p: 75, off: 34, r: 27, h: true };
    el.innerHTML = `<ol>${B.passes.map((p, i) => `<li class="${i < s.p ? 'ok2' : i === s.p ? 'on' : ''}">Passe ${i + 1}${i < s.p ? ', finie' : ''}<b>${p[0]}</b>${p[1]}</li>`).join('')}</ol>
      <div class="bmap">${gasket(G)}${B.rows.flatMap((r, y) => r.map((k, x) => {
        const ok = fin || k <= s.n, nx = !fin && k === s.n + 1;
        return `<button type="button" class="bt${ok ? ' fa' : nx ? ' nx' : ''}" data-bolt="${k}" style="left:${(G.m + x * G.p) / 3.6}%;top:${(y ? G.W - G.off : G.off) / 2.06}%" aria-label="Vis ${k}${ok ? ', faite' : nx ? ', la prochaine' : ''}">${ok ? '✓' : k}</button>`;
      })).join('')}</div>
      ${fin ? `<p class="q"><b>${B.fin}</b></p>` : `<button type="button" class="go" data-bolt="${s.n + 1}">Vis ${s.n + 1} ${m === 'des' && s.p === 2 ? 'retirée' : B.fait}</button>`}
      <div class="bf"><button type="button" class="txt" data-undo>Annuler la dernière</button><button type="button" class="txt" data-reset>Recommencer</button></div>
      <p class="fine">${esc(B.note)}</p>`;
  };
  const onBolt = e => {
    const el = e.target.closest('.bm'), b = e.target.closest('button'); if (!el || !b) return;
    const m = el.dataset.mode, s = vis[m], B = BOLTS[m], k = +b.dataset.bolt;
    if ('undo' in b.dataset) { if (s.n) s.n--; else if (s.p) { s.p--; s.n = 9; } }
    else if ('reset' in b.dataset) { twice(b, () => { vis[m] = { p: 0, n: 0 }; store(VKEY, vis); bolts(); }); return; }
    else {
      if (s.p >= 3 || k <= s.n) return;
      if (k !== s.n + 1) { toast(`Suivez l’ordre : la vis ${s.n + 1} d’abord.`); return; }
      if (++s.n === 10) { s.p++; s.n = 0; toast(s.p >= 3 ? B.fin : `Passe ${s.p} finie. Passe ${s.p + 1} : ${B.passes[s.p].join(' ')}`); navigator.vibrate?.(150); }
    }
    store(VKEY, vis); bolts();
  };

  /* ---------- Minuteur de la pâte : reste affiché d’une fenêtre à l’autre ---------- */
  let end = +load(MKEY, 0), audio;
  if (end < Date.now()) end = 0;
  const beep = () => { try { [0, .35, .7].forEach(t => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audio.destination); g.gain.value = .25; o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .22); }); } catch {} };
  const tick = () => {
    const left = Math.ceil((end - Date.now()) / 1000);
    if (end && left <= 0) { end = 0; store(MKEY, 0); beep(); navigator.vibrate?.([300, 150, 300]); toast('Temps écoulé : la pâte commence à prendre.'); }
    $('#tb').hidden = !end; $$('.tmr').forEach(b => { b.hidden = !!end; });
    if (end) $('#tb b').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  };
  setInterval(() => { if (end) tick(); }, 500);
  const start = min => { end = Date.now() + min * 60000; store(MKEY, end); try { audio ||= new AudioContext(); audio.resume(); } catch {} tick(); };
  $('#tb button').addEventListener('click', () => { end = 0; store(MKEY, 0); tick(); });

  /* ---------- Fenêtre d’étape ---------- */
  const lt = s => esc(s).replace(/(^|[\s(])([A-E])(?=[\s,.;:)]|$)/g, '$1<span class="l">$2</span>');
  const ORD = ['1er', '2e', '3e'];
  const stepHtml = p => {
    const { st, part } = p, tx = st.img ? lt : esc, dep = part.id === 'depose';
    const pic = st.img ? `<button type="button" class="im" data-im="${st.img[0]}" aria-label="Agrandir le dessin"><img src="img/${st.img[0]}.webp" width="801" height="603" alt="Dessin du manuel Kia : ${esc(st.h)}"></button>
      ${st.img.length > 1 ? `<div class="dt">${st.img.map((im, i) => `<button type="button" data-d="${im}" aria-pressed="${!i}">${ORD[i]} dessin</button>`).join('')}</div>` : ''}` : '';
    const nm = st.tq?.some(r => /N·m|°/.test(r[1]));
    const tq = st.tq && st.bolts !== 'ser' ? rows(st.tq.map(r => [tx(r[0]), r[1]])) + (st.n ? `<p class="fine">${esc(st.n)}</p>` : '') : '';
    return `<article class="ar${st.img ? '' : ' solo'}">
      ${st.img ? `<div class="fg">${st.bolts ? `<div class="bm" data-mode="${st.bolts}"></div>` : pic}</div>` : ''}
      <div class="tx">${done[p.id] ? '<p class="ok">✓ Étape faite</p>' : ''}<h2 tabindex="-1">${esc(st.h)}</h2><p class="q">${tx(st.t)}</p>
      ${st.pq ? `<p class="why"><b>Pourquoi ?</b> ${esc(st.pq)}</p>` : ''}
      ${st.w ? `<div class="nt w"><b>Attention</b><p>${esc(st.w)}</p></div>` : ''}
      ${st.d ? `<ul class="dl">${st.d.map(x => `<li>${tx(x)}</li>`).join('')}</ul>` : ''}
      ${st.timer ? `<button type="button" class="tmr" data-min="${st.timer}">Pâte posée : lancer ${st.timer} minutes</button>` : ''}
      ${dep ? '' : tq}
      ${st.bolts ? `<h3>Le dessin Kia</h3><div class="kd">${pic}</div>` : ''}
      ${st.k ? `<div class="nt"><b>À savoir (Kia)</b><p>${esc(st.k)}</p></div>` : ''}
      ${st.tip ? `<div class="nt tip"><b>Conseil atelier, hors manuel</b><p>${esc(st.tip)}</p></div>` : ''}
      ${dep && tq ? `<details class="later"><summary>${nm ? 'Couple pour le remontage' : 'Valeurs'}</summary>${tq}</details>` : ''}</div></article>`;
  };
  const list = items => `<ul>${items.map(s => `<li><a href="#${s.id}" data-n="${s.n}"${done[s.id] ? ' class="dn"' : ''}>${esc(s.st.h)}</a></li>`).join('')}</ul>`;
  const bag = n => `<svg class="bag" viewBox="0 0 118 132" aria-hidden="true"><path d="M14 18h96v100a12 12 0 0 1-12 12H26a12 12 0 0 1-12-12z" fill="#0F2270"/><path d="M6 10h96v100a12 12 0 0 1-12 12H18a12 12 0 0 1-12-12z" fill="#E3E8F4"/><path d="M6 10h96v13H6z" fill="#FF9DBB"/><path d="M6 30h96" stroke="#9AA4B8" stroke-width="3"/><path d="M16 40v62" stroke="#fff" stroke-width="5" stroke-linecap="round"/><text x="55" y="93" text-anchor="middle" fill="#1F3FB5" style="font:800 56px var(--d)">${n}</text></svg>`;
  const phHtml = p => {
    const s = p.ph.sachet, dep = p.part.id === 'depose';
    return `<div class="op"><div>${s ? bag(s) : ''}<h2 tabindex="-1">${esc(p.ph.titre)}</h2><p class="q but">${esc(p.ph.but)}</p>
      ${p.first ? `<p class="q">${esc(p.part.intro)}</p>` : ''}${s ? `<p class="q">${dep ? `Rangez les vis et petites pièces dans le sachet ${s}.` : `Reprenez les pièces du sachet ${s}.`}</p>` : ''}${list(p.ph.items)}</div></div>`;
  };
  const finHtml = p => {
    const miss = of(p.part).filter(s => !done[s.id]);
    return `<div class="op"><div><h2 tabindex="-1">${miss.length ? `Il reste ${plu(miss.length, 'étape')}` : `${esc(p.part.titre)} : terminé`}</h2>
      <p class="q">${miss.length ? 'Ces étapes ne sont pas cochées. Touchez-en une pour y revenir.' : p.nextPart ? esc(p.nextPart.intro) : 'Le joint de culasse est changé. Gardez un œil sur les niveaux les premiers jours.'}</p>${list(miss)}</div></div>`;
  };
  let at = -1, lock = null, told = false;
  const keepOn = async () => {
    if (lock || !navigator.wakeLock) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); if (!told) { told = true; toast('L’écran reste allumé pendant les étapes.'); } } catch { lock = null; }
  };
  const draw = dir => {
    const p = pages[at], box = $('#pb'), st = p.type === 'st';
    ici = p.id; store(IKEY, ici);
    box.innerHTML = st ? stepHtml(p) : p.type === 'ph' ? phHtml(p) : finHtml(p);
    box.scrollTop = 0;
    if (dir) { const el = box.firstElementChild; el.classList.add('mv'); el.style.setProperty('--dx', dir * 24 + 'px'); $('h2', box)?.focus({ preventScroll: true }); }
    bolts(); tick();
    $('#pt').href = '#' + p.part.id;
    $('#pt b').textContent = p.ph ? p.ph.titre : p.part.titre;
    $('#pt span').textContent = st ? `Étape ${p.n} sur ${p.part.n}` : p.ph ? p.part.titre : 'Fin de la partie';
    $('#sgs').innerHTML = p.part.phases.map(h => `<i style="flex:${h.items.length};--w:${nDone(h.items) / h.items.length * 100}%"></i>`).join('');
    $('#prev').disabled = !at; $('#prev').style.visibility = at ? '' : 'hidden';
    $('#next').textContent = st ? done[p.id] ? 'Étape suivante' : 'C’est fait' : p.type === 'ph' ? 'Voir la première étape' : p.nextPart ? p.nextPart.titre : 'Retour à l’accueil';
    $('#skip').hidden = !st; $('#skip').textContent = done[p.id] ? 'Décocher' : 'Passer';
  };
  const move = d => { const p = pages[at + d]; if (p) go(p.id, d); else if (d > 0) go('accueil'); };
  $('#next').addEventListener('click', () => { const p = pages[at]; if (p.type === 'st') setDone(p.id, true); move(1); });
  $('#prev').addEventListener('click', () => move(-1));
  $('#skip').addEventListener('click', () => { const p = pages[at]; if (done[p.id]) { setDone(p.id, false); draw(); } else move(1); });
  $('#pb').addEventListener('click', e => {
    onBolt(e);
    const t = e.target.closest('.tmr'), d = e.target.closest('[data-d]');
    if (t) start(+t.dataset.min);
    if (d) { const im = $('.fg .im'); im.dataset.im = d.dataset.d; $('img', im).src = `img/${d.dataset.d}.webp`; $$('[data-d]').forEach(x => x.setAttribute('aria-pressed', x === d)); }
  });
  // Balayer change de fenêtre, sauf depuis les bords (geste « retour » du téléphone), à deux doigts ou page agrandie.
  let sx = 0, sy = 0, sw = false;
  $('#pb').addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; sw = e.touches.length === 1 && sx > 28 && sx < innerWidth - 28 && !(window.visualViewport?.scale > 1.05); }, { passive: true });
  $('#pb').addEventListener('touchend', e => {
    if (!sw || e.target.closest('.bm')) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) move(dx < 0 ? 1 : -1);
  });
  addEventListener('keydown', e => {
    if (document.body.dataset.s !== 'pas' || $('dialog[open]')) return;
    if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1);
  });

  /* ---------- Dialogues ---------- */
  $('#nm').addEventListener('click', () => $('#tq').showModal());
  $$('[data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
  $('#tq').addEventListener('click', e => { if (e.target.id === 'tq') e.target.close(); });
  document.addEventListener('click', e => {
    const im = e.target.closest('.im'); if (!im) return;
    zc.innerHTML = `<img src="img/${im.dataset.im}.webp" alt="${esc($('img', im).alt)}" draggable="false">`; $('#zoom').showModal();
    const img = $('img', zc); img.onload = () => zoomTo(1); if (img.complete) zoomTo(1);
  });
  // Zoom : le point touché reste sous le doigt. 1 = dessin entier, 5 = maximum.
  const zc = $('#zc');
  let zz = 1, pinch = null;
  const zoomTo = (z, x, y) => {
    const img = $('img', zc); if (!img || !img.naturalWidth) return;
    const b = zc.getBoundingClientRect(), r = img.getBoundingClientRect();
    if (x === undefined) { x = b.left + b.width / 2; y = b.top + b.height / 2; }
    const fx = r.width ? (x - r.left) / r.width : .5, fy = r.height ? (y - r.top) / r.height : .5;
    zz = Math.min(5, Math.max(1, z));
    img.style.width = Math.min(b.width, b.height * img.naturalWidth / img.naturalHeight) * zz + 'px';
    const n = img.getBoundingClientRect();
    zc.scrollLeft += n.left + fx * n.width - x; zc.scrollTop += n.top + fy * n.height - y;
  };
  zc.addEventListener('click', e => { if (e.target.tagName === 'IMG') zoomTo(zz > 1.05 ? 1 : 2.5, e.clientX, e.clientY); });
  $('#zp').addEventListener('click', () => zoomTo(zz * 1.5));
  $('#zm').addEventListener('click', () => zoomTo(zz / 1.5));
  const two = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
  zc.addEventListener('touchstart', e => { pinch = e.touches.length === 2 ? { d: two(e).d, z: zz } : null; }, { passive: true });
  zc.addEventListener('touchmove', e => { if (!pinch || e.touches.length !== 2) return; e.preventDefault(); const t = two(e); zoomTo(pinch.z * t.d / pinch.d, t.x, t.y); }, { passive: false });
  zc.addEventListener('touchend', () => { pinch = null; });
  addEventListener('resize', () => { if ($('#zoom').open) zoomTo(1); });

  /* ---------- Taille du texte ---------- */
  const SIZES = [1, 1.15, 1.3, 1.5];
  let zi = Math.max(0, SIZES.indexOf(+load('culasse-taille', 1)));
  const size = () => { document.documentElement.style.setProperty('--z', SIZES[zi]); $$('.aa').forEach(b => b.setAttribute('aria-label', `Taille du texte : ${Math.round(SIZES[zi] * 100)} %. Toucher pour changer.`)); };
  $$('.aa').forEach(b => b.addEventListener('click', () => { zi = (zi + 1) % SIZES.length; store('culasse-taille', SIZES[zi]); size(); toast(`Taille du texte : ${Math.round(SIZES[zi] * 100)} %`); }));
  size();

  /* ---------- Navigation : un nom d’ancre par fenêtre ---------- */
  const PANES = ['avant', 'achats', 'outils'];
  const BLUE = '#1F3FB5';
  let now = '';
  const show = (name, dir) => {
    const i = pages.findIndex(p => p.id === name);
    let s = 'accueil';
    if (i >= 0) { s = 'pas'; at = i; }
    else if (GUIDE.some(p => p.id === name)) { s = 'etapes'; if (planPart !== name) { planPart = name; $('#plan').innerHTML = ''; } }
    else if (name === 'etapes') { s = name; planPart = pages.find(p => p.id === ici)?.part.id || planPart; $('#plan').innerHTML = ''; }
    else if (name === 'preparer' || PANES.includes(name)) s = 'preparer';
    else if (name === 'couples') s = name;
    now = name; document.body.dataset.s = s;
    $('meta[name=theme-color]').content = s === 'accueil' || (i >= 0 && pages[i].type !== 'st') ? BLUE : getComputedStyle(document.body).backgroundColor;
    $$('.scr').forEach(x => { x.hidden = x.id !== 's-' + s; });
    $$('#nav a').forEach(a => { if (a.dataset.s === s) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (s === 'pas') { draw(dir); keepOn(); } else lock?.release().catch(() => {});
    if (s === 'accueil') home();
    if (s === 'etapes') plan();
    if (s === 'preparer') {
      const q = PANES.includes(name) ? name : 'avant';
      PANES.forEach(x => { $('#p-' + x).hidden = x !== q; });
      $$('#segq a').forEach(a => { if (a.hash === '#' + q) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    if (s !== 'pas') scrollTo(0, 0);
  };
  // D’une étape à l’autre, on remplace l’entrée : « retour » du téléphone quitte les étapes d’un coup.
  const go = (name, dir) => {
    const same = document.body.dataset.s === 'pas' && pages.some(p => p.id === name);
    show(name, dir);
    try { if (same) location.replace('#' + name); else location.hash = name; } catch {}
  };
  addEventListener('hashchange', () => { const n = location.hash.slice(1) || 'accueil'; if (n !== now) show(n); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); go(a.hash.slice(1));
  });
  document.addEventListener('visibilitychange', () => { if (document.body.dataset.s === 'pas' && document.visibilityState === 'visible') keepOn(); });

  /* ---------- Partager et installer (site web uniquement) ---------- */
  if (window.top === window && location.protocol === 'https:') {
    $('#web').hidden = false;
    $('#inst').hidden = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
    $('#share').addEventListener('click', async () => {
      const url = location.origin + location.pathname;
      if (navigator.share) { try { await navigator.share({ title: document.title, text: 'Changer le joint de culasse d’une Picanto 1.2, étape par étape', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); toast('Lien copié'); } catch { toast(url); }
    });
  }

  /* ---------- Hors ligne (site web uniquement) ---------- */
  if ('serviceWorker' in navigator && window.top === window && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});

  buy(); show(location.hash.slice(1) || 'accueil');
})();
