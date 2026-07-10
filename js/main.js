/* ────────────────────────────────────────────────
   Vidhi Vazirani — cosmic journey engine
   Scrolling is travelling: sections drift past like
   objects in space, scenery is anchored along the
   route, and a galaxy waits at the end of the page.
   ──────────────────────────────────────────────── */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut(v) { return 1 - Math.pow(1 - v, 3); }
  function easeIn(v)  { return v * v; }

  /* ══════════════════════════════════════════════
     1 · BACKGROUND UNIVERSE (canvas)
     3D warp starfield · scenery anchored to the
     document (you fly past it) · destination galaxy
     ══════════════════════════════════════════════ */
  var canvas = document.getElementById('stars');
  if (canvas) {
    var ctx = canvas.getContext('2d');
    var nebulaEl = document.querySelector('.nebula');
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);

    var stars = [];
    var nodes = [];
    var meteors = [];
    var scenery = [];
    var galaxy = null;

    var scrollY = window.pageYOffset, prevScrollY = scrollY, vel = 0;

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    }

    function newStar(z) {
      return {
        x: Math.random() * 2 - 1,
        y: Math.random() * 2 - 1,
        z: z,
        px: null, py: null,
        tw: Math.random() * Math.PI * 2,
        ts: 0.4 + Math.random() * 0.9
      };
    }

    function seed() {
      stars = [];
      var starCount = Math.min(260, Math.floor((W * H) / 6500));
      for (var i = 0; i < starCount; i++) stars.push(newStar(Math.random() * 0.95 + 0.05));

      nodes = [];
      var nodeCount = Math.min(40, Math.floor(W / 34));
      for (var j = 0; j < nodeCount; j++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.12,
          vy: (Math.random() - 0.5) * 0.12
        });
      }

      buildGalaxy();
      buildScenery();
    }

    /* ── Scenery: cosmic landmarks pinned along the page.
         Each sits at a document position and glides past
         at parallax speed as you scroll — real "walking
         through the universe" scenery. ── */
    function buildScenery() {
      scenery = [];
      var types = ['planet', 'comet', 'constellation', 'pulsar', 'cluster'];
      var sections = document.querySelectorAll('main section');
      var ti = 0;
      sections.forEach(function (sec) {
        if (sec.id === 'hero' || sec.id === 'contact') return; // galaxy owns the finale
        var rect = sec.getBoundingClientRect();
        var docY = rect.top + window.pageYOffset + rect.height / 2;
        var type = types[ti % types.length];
        scenery.push({
          type: type,
          docY: docY,
          xf: (ti % 2 === 0) ? 0.85 : 0.13,   // alternate sides
          depth: 0.45 + (ti % 3) * 0.08,
          pts: makeScenePoints(type),
          phase: ti * 1.7
        });
        ti++;
      });
    }

    function makeScenePoints(type) {
      var pts = [];
      if (type === 'constellation') {
        // a wandering 7-star constellation
        var x = 0, y = 0;
        for (var i = 0; i < 7; i++) {
          x += (Math.random() * 70 + 30) * (Math.random() > 0.5 ? 1 : -1) * 0.7;
          y += Math.random() * 55 + 20;
          pts.push([x, y - 130]);
        }
      } else if (type === 'cluster') {
        for (var k = 0; k < 34; k++) {
          var ang = Math.random() * Math.PI * 2;
          var rad = Math.pow(Math.random(), 0.6) * 85;
          pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad * 0.8, Math.random()]);
        }
      }
      return pts;
    }

    /* proximity: 1 when the landmark is mid-viewport, fades to 0 away */
    function proximity(sy) {
      return clamp01(1 - Math.abs(sy - H * 0.5) / (H * 0.85));
    }

    function sceneScreenY(obj) {
      // lands at viewport centre exactly when its section is centred
      return H * 0.5 + (obj.docY - H * 0.5 - scrollY) * obj.depth;
    }

    function drawScenery(t) {
      for (var i = 0; i < scenery.length; i++) {
        var o = scenery[i];
        var sy = sceneScreenY(o) + Math.sin(t * 0.2 + o.phase) * 6;
        if (sy < -320 || sy > H + 320) continue;
        var cx = W * o.xf;
        var near = proximity(sy);
        if (near <= 0.01) continue;

        if (o.type === 'planet') drawSceneryPlanet(cx, sy, near, t, o.phase);
        else if (o.type === 'comet') drawComet(cx, sy, near, t);
        else if (o.type === 'constellation') drawConstellation(cx, sy, near, t, o.pts);
        else if (o.type === 'pulsar') drawPulsar(cx, sy, near, t);
        else if (o.type === 'cluster') drawCluster(cx, sy, near, t, o.pts);
      }
      ctx.globalAlpha = 1;
    }

    function drawSceneryPlanet(cx, cy, near, t, phase) {
      var r = 46;
      ctx.save();
      ctx.globalAlpha = 0.55 * near;
      var g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.4, r * 0.15, cx, cy, r);
      g.addColorStop(0, 'rgba(124,127,242,0.8)');
      g.addColorStop(0.55, 'rgba(124,127,242,0.22)');
      g.addColorStop(1, 'rgba(10,13,31,0.9)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      // ring with a slow wobble
      ctx.globalAlpha = 0.35 * near;
      ctx.strokeStyle = 'rgba(167,176,208,0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.8, r * 0.5, -0.35 + Math.sin(t * 0.15 + phase) * 0.05, 0, Math.PI * 2);
      ctx.stroke();
      // a tiny moon orbiting
      var ma = t * 0.5 + phase;
      var mx = cx + Math.cos(ma) * r * 2.3, my = cy + Math.sin(ma) * r * 0.7;
      ctx.globalAlpha = 0.7 * near;
      ctx.fillStyle = '#c7d2fe';
      ctx.beginPath();
      ctx.arc(mx, my, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawComet(cx, cy, near, t) {
      ctx.save();
      var flick = 0.85 + Math.sin(t * 3) * 0.15;
      // tail
      var tx = cx + 190, ty = cy - 120;
      var grad = ctx.createLinearGradient(cx, cy, tx, ty);
      grad.addColorStop(0, 'rgba(199,210,254,' + (0.5 * near * flick) + ')');
      grad.addColorStop(1, 'rgba(124,127,242,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx + 80, cy - 40, tx, ty);
      ctx.stroke();
      // sparkles along the tail
      for (var i = 0; i < 7; i++) {
        var f = (i + 1) / 8;
        var sx = cx + (tx - cx) * f + Math.sin(t * 2 + i * 2) * 6;
        var sy2 = cy + (ty - cy) * f + Math.cos(t * 1.7 + i) * 6;
        ctx.globalAlpha = (1 - f) * 0.5 * near;
        ctx.fillStyle = '#c7d2fe';
        ctx.fillRect(sx, sy2, 1.4, 1.4);
      }
      // head
      var hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 12);
      hg.addColorStop(0, 'rgba(238,241,251,' + (0.95 * near) + ')');
      hg.addColorStop(1, 'rgba(90,162,255,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawConstellation(cx, cy, near, t, pts) {
      ctx.save();
      // lines draw themselves in as you approach
      var reveal = easeOut(near);
      var total = pts.length - 1;
      var shown = reveal * total;
      ctx.strokeStyle = 'rgba(148,163,255,0.5)';
      ctx.lineWidth = 0.8;
      for (var i = 0; i < total; i++) {
        var segP = clamp01(shown - i);
        if (segP <= 0) break;
        var a = pts[i], b = pts[i + 1];
        var ex = a[0] + (b[0] - a[0]) * segP;
        var ey = a[1] + (b[1] - a[1]) * segP;
        ctx.globalAlpha = 0.5 * near;
        ctx.beginPath();
        ctx.moveTo(cx + a[0], cy + a[1]);
        ctx.lineTo(cx + ex, cy + ey);
        ctx.stroke();
      }
      for (var k = 0; k < pts.length; k++) {
        var on = clamp01(shown - k + 1);
        var twk = 0.7 + Math.sin(t * 1.4 + k * 1.8) * 0.3;
        ctx.globalAlpha = 0.9 * near * on * twk;
        ctx.fillStyle = '#dfe6ff';
        ctx.beginPath();
        ctx.arc(cx + pts[k][0], cy + pts[k][1], 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawPulsar(cx, cy, near, t) {
      ctx.save();
      // expanding rings
      for (var i = 0; i < 3; i++) {
        var rr = ((t * 34 + i * 46) % 138);
        var a = (1 - rr / 138) * 0.4 * near;
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.strokeStyle = i % 2 ? '#7c7ff2' : '#5aa2ff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 8 + rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      var pulse = 0.75 + Math.sin(t * 5) * 0.25;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, 10);
      g.addColorStop(0, 'rgba(238,241,251,' + (pulse * near) + ')');
      g.addColorStop(1, 'rgba(124,127,242,0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawCluster(cx, cy, near, t, pts) {
      ctx.save();
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var twk = 0.55 + Math.sin(t * 1.2 + p[2] * 9) * 0.45;
        ctx.globalAlpha = 0.65 * near * twk * (0.4 + p[2] * 0.6);
        ctx.fillStyle = p[2] > 0.66 ? '#b07cf7' : '#c7d2fe';
        ctx.beginPath();
        ctx.arc(cx + p[0], cy + p[1], 0.7 + p[2] * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* procedural spiral galaxy, pre-rendered once */
    function buildGalaxy() {
      galaxy = document.createElement('canvas');
      var s = 560;
      galaxy.width = s; galaxy.height = s;
      var g = galaxy.getContext('2d');
      var core = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s * 0.17);
      core.addColorStop(0, 'rgba(238, 241, 251, 0.95)');
      core.addColorStop(0.35, 'rgba(199, 210, 254, 0.40)');
      core.addColorStop(1, 'rgba(124, 127, 242, 0)');
      g.fillStyle = core;
      g.fillRect(0, 0, s, s);
      var halo = g.createRadialGradient(s / 2, s / 2, s * 0.1, s / 2, s / 2, s * 0.5);
      halo.addColorStop(0, 'rgba(124, 127, 242, 0.10)');
      halo.addColorStop(1, 'rgba(124, 127, 242, 0)');
      g.fillStyle = halo;
      g.fillRect(0, 0, s, s);
      var arms = 3;
      for (var i = 0; i < 1300; i++) {
        var arm = i % arms;
        var d = Math.pow(Math.random(), 0.55);
        var ang = arm * (Math.PI * 2 / arms) + d * 4.4 + (Math.random() - 0.5) * (0.9 - d * 0.55);
        var r = d * s * 0.46;
        var x = s / 2 + Math.cos(ang) * r;
        var y = s / 2 + Math.sin(ang) * r * 0.58;
        var c = d > 0.6 ? '176,124,247' : (d > 0.32 ? '124,127,242' : '199,210,254');
        var a = (1 - d) * 0.55 + 0.1;
        g.fillStyle = 'rgba(' + c + ',' + a.toFixed(2) + ')';
        var pr = Math.random() * 1.7 + 0.4;
        g.fillRect(x, y, pr, pr);
      }
    }

    function maxScroll() {
      return Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    }

    function journeyProgress() {
      var p = clamp01(scrollY / maxScroll());
      return p * p * (3 - 2 * p);
    }

    function drawGalaxy(prog, rot) {
      if (!galaxy) return;
      var scale = 0.13 + prog * 1.45;
      var alpha = 0.14 + prog * 0.4;
      var size = Math.min(W, H) * 0.95 * scale;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(W * 0.72, H * 0.42);
      ctx.rotate(rot);
      ctx.drawImage(galaxy, -size / 2, -size / 2, size, size);
      ctx.restore();
    }

    function spawnMeteor() {
      meteors.push({
        x: Math.random() * W * 0.6 - 40,
        y: Math.random() * H * 0.35,
        vx: 4.5 + Math.random() * 2.5,
        vy: 1.6 + Math.random() * 1.2,
        life: 1
      });
    }

    function drawStatic() {
      scrollY = window.pageYOffset;
      ctx.clearRect(0, 0, W, H);
      drawGalaxy(journeyProgress(), -0.3);
      drawScenery(1);
      var cx = W / 2, cy = H / 2, f = Math.min(W, H) * 0.85;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var sx = cx + (s.x / s.z) * f * 0.5;
        var sy = cy + (s.y / s.z) * f * 0.5;
        if (sx < 0 || sx > W || sy < 0 || sy > H) continue;
        ctx.globalAlpha = 0.5 * (1 - s.z * 0.7);
        ctx.fillStyle = '#c7d2fe';
        ctx.beginPath();
        ctx.arc(sx, sy, (1 - s.z) * 1.4 + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    var t = 0;
    function frame() {
      t += 0.016;
      ctx.clearRect(0, 0, W, H);

      var rawDelta = scrollY - prevScrollY;
      prevScrollY = scrollY;
      vel = vel * 0.88 + rawDelta * 0.12;
      var speed = Math.max(-0.045, Math.min(0.045, vel * 0.00045)) + 0.00035;
      var warp = Math.min(1, Math.abs(vel) / 30);

      var prog = journeyProgress();
      if (nebulaEl) nebulaEl.style.filter = 'hue-rotate(' + (prog * 50).toFixed(1) + 'deg)';

      // destination galaxy grows as you approach the end
      drawGalaxy(prog, -0.3 + t * 0.012);

      // landmarks glide past at parallax speed
      drawScenery(t);

      // 3D warp starfield — scroll speed = flight speed
      var cx = W / 2, cy = H / 2, f = Math.min(W, H) * 0.85;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        s.z -= speed;
        if (s.z <= 0.03) { stars[i] = newStar(1); continue; }
        if (s.z > 1)     { stars[i] = newStar(0.03 + Math.random() * 0.1); continue; }
        var sx = cx + (s.x / s.z) * f * 0.5;
        var sy = cy + (s.y / s.z) * f * 0.5;
        if (sx < -60 || sx > W + 60 || sy < -60 || sy > H + 60) { stars[i] = newStar(1); continue; }

        var depth = 1 - s.z;
        var twinkle = 0.55 + 0.45 * Math.sin(s.tw + t * s.ts);
        var alpha = (0.2 + depth * 0.55) * (0.6 + twinkle * 0.4);
        var size = depth * 1.6 + 0.3;

        if (s.px !== null) {
          var dx = sx - s.px, dy = sy - s.py;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 1.2 && dist < 90) {
            ctx.globalAlpha = Math.min(0.9, alpha * (0.5 + warp * 0.9));
            ctx.strokeStyle = warp > 0.55 ? '#a5b8ff' : '#c7d2fe';
            ctx.lineWidth = size * (0.6 + warp * 0.5);
            ctx.beginPath();
            ctx.moveTo(s.px, s.py);
            ctx.lineTo(sx, sy);
            ctx.stroke();
          } else {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#c7d2fe';
            ctx.beginPath();
            ctx.arc(sx, sy, size, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        s.px = sx; s.py = sy;
      }

      // neural nodes (the AI layer, calm on top)
      for (var j = 0; j < nodes.length; j++) {
        var n = nodes[j];
        n.x += n.vx; n.y += n.vy;
        if (n.x < -10) n.x = W + 10; if (n.x > W + 10) n.x = -10;
        if (n.y < -10) n.y = H + 10; if (n.y > H + 10) n.y = -10;
      }
      ctx.lineWidth = 0.6;
      for (var a1 = 0; a1 < nodes.length; a1++) {
        for (var b1 = a1 + 1; b1 < nodes.length; b1++) {
          var ddx = nodes[a1].x - nodes[b1].x;
          var ddy = nodes[a1].y - nodes[b1].y;
          var d2 = ddx * ddx + ddy * ddy;
          if (d2 < 12100) {
            ctx.globalAlpha = (1 - Math.sqrt(d2) / 110) * 0.12;
            ctx.strokeStyle = '#818cf8';
            ctx.beginPath();
            ctx.moveTo(nodes[a1].x, nodes[a1].y);
            ctx.lineTo(nodes[b1].x, nodes[b1].y);
            ctx.stroke();
          }
        }
      }
      for (var k = 0; k < nodes.length; k++) {
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#93a7f7';
        ctx.beginPath();
        ctx.arc(nodes[k].x, nodes[k].y, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // rare shooting star
      if (Math.random() < 0.0011 && meteors.length < 1) spawnMeteor();
      for (var mi = meteors.length - 1; mi >= 0; mi--) {
        var m = meteors[mi];
        m.x += m.vx; m.y += m.vy; m.life -= 0.014;
        if (m.life <= 0 || m.x > W + 60 || m.y > H + 60) { meteors.splice(mi, 1); continue; }
        var tailX = m.x - m.vx * 9, tailY = m.y - m.vy * 9;
        var grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, 'rgba(199, 210, 254,' + (0.5 * m.life) + ')');
        grad.addColorStop(1, 'rgba(124, 127, 242, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        ctx.fillStyle = 'rgba(238, 241, 251,' + (0.6 * m.life) + ')';
        ctx.beginPath();
        ctx.arc(m.x, m.y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener('resize', resize);
    // section heights settle after fonts/layout — re-anchor the scenery
    window.addEventListener('load', buildScenery);

    if (reduceMotion) {
      drawStatic();
      window.addEventListener('resize', drawStatic);
      window.addEventListener('scroll', function () {
        window.requestAnimationFrame(drawStatic);
      }, { passive: true });
    } else {
      window.addEventListener('scroll', function () { scrollY = window.pageYOffset; }, { passive: true });
      requestAnimationFrame(frame);
    }
  }

  /* ══════════════════════════════════════════════
     2 · CINEMATIC SECTION CHOREOGRAPHY
     Continuous, scroll-scrubbed: each section
     approaches from below, holds centre stage,
     then recedes behind you. Reversible.
     ══════════════════════════════════════════════ */
  var scenes = [];
  document.querySelectorAll('main section').forEach(function (sec) {
    if (sec.id === 'hero') return; // hero has its own parallax exit
    var target = sec.querySelector(':scope > .wrap') || sec;
    target.classList.add('scene');
    scenes.push({ sec: sec, el: target });
  });

  if (scenes.length && !reduceMotion) {
    var choreograph = function () {
      var vh = window.innerHeight;
      for (var i = 0; i < scenes.length; i++) {
        var s = scenes[i];
        var r = s.sec.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;

        // approach: top travels from 92% → 38% of viewport
        var enter = easeOut(clamp01((vh * 0.92 - r.top) / (vh * 0.54)));
        // recede: bottom travels from 55% → 8% of viewport
        var exit = easeIn(clamp01((vh * 0.55 - r.bottom) / (vh * 0.47)));

        var ty = (1 - enter) * 120 - exit * 90;
        var sc = 0.93 + enter * 0.07 - exit * 0.045;
        var op = (0.05 + enter * 0.95) * (1 - exit * 0.85);

        s.el.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0) scale(' + sc.toFixed(4) + ')';
        s.el.style.opacity = op.toFixed(3);
      }
      requestAnimationFrame(choreograph);
    };
    requestAnimationFrame(choreograph);
  }

  /* ══════════════════════════════════════════════
     3 · FLIGHT-PATH RAIL (homepage)
     A thin route down the left edge: waypoints per
     section, a glowing ship at your position.
     ══════════════════════════════════════════════ */
  if (document.getElementById('hero') && !reduceMotion) {
    var railSections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
    if (railSections.length > 3) {
      var rail = document.createElement('div');
      rail.id = 'flight-rail';
      rail.setAttribute('aria-hidden', 'true');
      rail.innerHTML = '<div class="rail-line"></div><div class="rail-fill"></div><div class="rail-ship"></div>';
      document.body.appendChild(rail);

      var railFill = rail.querySelector('.rail-fill');
      var railShip = rail.querySelector('.rail-ship');
      var labels = { hero: 'Launch', about: 'About', experience: 'Work', skills: 'Skills', publications: 'Papers', blog: 'Blog', contact: 'Arrival' };
      var dots = railSections.map(function (sec) {
        var d = document.createElement('button');
        d.className = 'rail-dot';
        d.setAttribute('data-label', labels[sec.id] || sec.id);
        d.addEventListener('click', function () { sec.scrollIntoView({ behavior: 'smooth' }); });
        rail.appendChild(d);
        return d;
      });

      var placeDots = function () {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        railSections.forEach(function (sec, i) {
          var rect = sec.getBoundingClientRect();
          var y = clamp01((rect.top + window.pageYOffset) / max);
          dots[i].style.top = (y * 100).toFixed(2) + '%';
          dots[i]._y = y;
        });
      };

      var updateRail = function () {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var p = clamp01(window.pageYOffset / max);
        railFill.style.height = (p * 100).toFixed(2) + '%';
        railShip.style.top = (p * 100).toFixed(2) + '%';
        var activeIdx = 0;
        dots.forEach(function (d, i) {
          var passed = p >= d._y - 0.02;
          d.classList.toggle('passed', passed);
          if (passed) activeIdx = i;
        });
        dots.forEach(function (d, i) { d.classList.toggle('active', i === activeIdx); });
      };

      placeDots();
      updateRail();
      window.addEventListener('load', function () { placeDots(); updateRail(); });
      window.addEventListener('resize', function () { placeDots(); updateRail(); });
      window.addEventListener('scroll', updateRail, { passive: true });
    }
  }

  /* ── Scroll reveals (one-shot, for fine elements) ── */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) { el.classList.add('in-view'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            e.target.classList.add('in-view');
            io.unobserve(e.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { io.observe(el); });
    }
  }

  document.querySelectorAll('[data-stagger]').forEach(function (parent) {
    var step = parseFloat(parent.getAttribute('data-stagger')) || 0.08;
    Array.prototype.forEach.call(parent.children, function (child, i) {
      if (child.hasAttribute('data-reveal')) {
        child.style.setProperty('--d', (i * step).toFixed(2) + 's');
      }
    });
  });

  /* ── Hero parallax exit (flying past the title) ── */
  var parallaxEls = document.querySelectorAll('[data-parallax]');
  if (parallaxEls.length && !reduceMotion) {
    var ticking = false;
    var onScroll = function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.pageYOffset;
        parallaxEls.forEach(function (el) {
          var sp = parseFloat(el.getAttribute('data-parallax')) || 0.2;
          var fade = el.hasAttribute('data-parallax-fade');
          var scale = fade ? (1 + Math.min(0.08, y / (window.innerHeight * 12))) : 1;
          el.style.transform = 'translate3d(0,' + (y * sp).toFixed(1) + 'px,0) scale(' + scale.toFixed(4) + ')';
          if (fade) {
            el.style.opacity = Math.max(0, 1 - y / (window.innerHeight * 0.85)).toFixed(2);
          }
        });
        ticking = false;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ── Animated counters ── */
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    var animateCount = function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var suffix = el.getAttribute('data-suffix') || '';
      var decimals = (String(el.getAttribute('data-count')).split('.')[1] || '').length;
      if (reduceMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
      var dur = 1400, start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    };
    if ('IntersectionObserver' in window && !reduceMotion) {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
        });
      }, { threshold: 0.4 });
      counters.forEach(function (el) { cio.observe(el); });
    } else {
      counters.forEach(animateCount);
    }
  }

  /* ── Nav: progress bar, hamburger, active link ── */
  var progress = document.querySelector('.nav-progress');
  if (progress) {
    window.addEventListener('scroll', function () {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (h > 0 ? (window.pageYOffset / h) * 100 : 0) + '%';
    }, { passive: true });
  }

  var hamburger = document.getElementById('hamburger');
  var navLinks = document.getElementById('nav-links');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function () {
      hamburger.classList.toggle('open');
      navLinks.classList.toggle('open');
    });
    navLinks.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        hamburger.classList.remove('open');
        navLinks.classList.remove('open');
      });
    });
  }

  var sections = document.querySelectorAll('section[id]');
  var navAnchors = document.querySelectorAll('.nav-links a[href^="#"], .nav-links a[href^="index.html#"]');
  if (sections.length && navAnchors.length && 'IntersectionObserver' in window) {
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          navAnchors.forEach(function (a) {
            var href = a.getAttribute('href');
            a.classList.toggle('active', href.indexOf('#' + e.target.id) !== -1);
          });
        }
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { sio.observe(s); });
  }

  /* ── Occasional rocket flyby ── */
  if (!reduceMotion) {
    var rocket = document.createElement('div');
    rocket.id = 'rocket';
    rocket.setAttribute('aria-hidden', 'true');
    rocket.innerHTML =
      '<svg viewBox="0 0 24 38" width="30" height="48" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M12 1.5 C15.2 5.5 16.4 9.5 16.4 15 L16.4 23 L7.6 23 L7.6 15 C7.6 9.5 8.8 5.5 12 1.5 Z" fill="rgba(199,210,254,0.85)"/>' +
      '<circle cx="12" cy="11" r="2.4" fill="#5aa2ff" stroke="rgba(4,5,12,0.45)" stroke-width="0.8"/>' +
      '<path d="M7.6 16.5 L3 25 L7.6 23.5 Z" fill="rgba(124,127,242,0.9)"/>' +
      '<path d="M16.4 16.5 L21 25 L16.4 23.5 Z" fill="rgba(124,127,242,0.9)"/>' +
      '<path class="flame" d="M9.6 23.5 C9.6 28 11 32 12 36 C13 32 14.4 28 14.4 23.5 Z" fill="url(#flameGrad)"/>' +
      '<defs><linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#5aa2ff"/><stop offset="1" stop-color="rgba(176,124,247,0)"/>' +
      '</linearGradient></defs></svg>';
    document.body.appendChild(rocket);

    var launchRocket = function () {
      if (document.hidden) return;
      var vw = window.innerWidth, vh = window.innerHeight;
      var x0, y0, x1, y1;
      if (Math.random() > 0.45) {
        x0 = -70; y0 = vh * (0.55 + Math.random() * 0.35);
        x1 = vw + 90; y1 = vh * (0.05 + Math.random() * 0.2);
      } else {
        x0 = vw * (0.12 + Math.random() * 0.55); y0 = vh + 80;
        x1 = x0 + vw * 0.28; y1 = -110;
      }
      var rot = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI + 90;
      rocket.style.setProperty('--x0', x0.toFixed(0) + 'px');
      rocket.style.setProperty('--y0', y0.toFixed(0) + 'px');
      rocket.style.setProperty('--x1', x1.toFixed(0) + 'px');
      rocket.style.setProperty('--y1', y1.toFixed(0) + 'px');
      rocket.style.setProperty('--rot', rot.toFixed(1) + 'deg');
      rocket.style.setProperty('--rdur', (10 + Math.random() * 5).toFixed(1) + 's');
      rocket.classList.remove('fly');
      void rocket.offsetWidth;
      rocket.classList.add('fly');
    };

    setTimeout(function schedule() {
      launchRocket();
      setTimeout(schedule, 30000 + Math.random() * 30000);
    }, 9000);
  }

  /* ── Hero entrance: fire the load sequence ── */
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      document.body.classList.add('loaded');
    });
  });

  /* fade the scroll hint once the user moves */
  var scrolledOnce = false;
  window.addEventListener('scroll', function () {
    if (!scrolledOnce && window.pageYOffset > 40) {
      scrolledOnce = true;
      document.body.classList.add('scrolled');
    }
  }, { passive: true });

  /* ── Skill tags: burst in one by one ── */
  var skillGroups = document.querySelectorAll('.skill-group');
  if (skillGroups.length) {
    skillGroups.forEach(function (group) {
      group.querySelectorAll('.skill-tag').forEach(function (tag, i) {
        tag.style.setProperty('--td', (0.15 + i * 0.06).toFixed(2) + 's');
      });
    });
    if (reduceMotion || !('IntersectionObserver' in window)) {
      skillGroups.forEach(function (g) { g.classList.add('tags-go'); });
    } else {
      var tio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { e.target.classList.add('tags-go'); tio.unobserve(e.target); }
        });
      }, { threshold: 0.25 });
      skillGroups.forEach(function (g) { tio.observe(g); });
    }
  }

  /* ── Timeline: draw the line when it enters ── */
  var timeline = document.querySelector('.timeline');
  if (timeline) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      timeline.classList.add('in-view');
    } else {
      var tlio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { timeline.classList.add('in-view'); tlio.unobserve(timeline); }
        });
      }, { threshold: 0.06 });
      tlio.observe(timeline);
    }
  }

  /* ── 3D tilt on hover ── */
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (canHover && !reduceMotion) {
    var maxTilt = 7;
    document.addEventListener('pointerover', function (ev) {
      var card = ev.target.closest && ev.target.closest('.tilt');
      if (card && !card.classList.contains('tilting')) card.classList.add('tilting');
    });
    document.addEventListener('pointermove', function (ev) {
      var card = ev.target.closest && ev.target.closest('.tilt');
      if (!card || !card.classList.contains('tilting')) return;
      var r = card.getBoundingClientRect();
      var px = (ev.clientX - r.left) / r.width - 0.5;
      var py = (ev.clientY - r.top) / r.height - 0.5;
      card.style.transform =
        'perspective(800px) rotateX(' + (-py * maxTilt).toFixed(2) + 'deg)' +
        ' rotateY(' + (px * maxTilt).toFixed(2) + 'deg) translateY(-5px) scale(1.015)';
    }, { passive: true });
    document.addEventListener('pointerout', function (ev) {
      var card = ev.target.closest && ev.target.closest('.tilt');
      if (!card) return;
      var to = ev.relatedTarget;
      if (to && card.contains(to)) return;
      card.classList.remove('tilting');
      card.style.transform = '';
    });
  }

  /* ── OOO page: map + progress bar triggers ── */
  var map = document.querySelector('.usmap');
  if (map) {
    var tiles = map.querySelectorAll('.state');
    tiles.forEach(function (tile, i) {
      tile.style.setProperty('--d', (i * 0.018).toFixed(3) + 's');
    });
    var fire = function () {
      map.classList.add('go');
      var fill = document.querySelector('.ooo-bar-fill');
      if (fill) fill.classList.add('go');
    };
    if ('IntersectionObserver' in window && !reduceMotion) {
      var mio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { fire(); mio.unobserve(map); }
        });
      }, { threshold: 0.2 });
      mio.observe(map);
    } else {
      fire();
    }
  }
})();
