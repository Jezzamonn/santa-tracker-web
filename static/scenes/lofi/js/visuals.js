/**
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

var SVG_NS = 'http://www.w3.org/2000/svg';

// Full vector bleed covered across every modular SVG asset.
var BLEED_MIN_X = -260;
var BLEED_MAX_X = 1860;
var BLEED_WIDTH = BLEED_MAX_X - BLEED_MIN_X;
var BLEED_MIN_Y = -900;
var BLEED_MAX_Y = 1580;
var BLEED_HEIGHT = BLEED_MAX_Y - BLEED_MIN_Y;

// Active sketchbook page origin & affine transform matching #el-doodle-active in lofi-elf.svg.
var PAGE_ORIGIN_X = 662;
var PAGE_ORIGIN_Y = 701;
var PAGE_SCALE = 1.08;
var PAGE_ROT_RAD = (-4 * Math.PI) / 180;
var PAGE_SKEW_TAN = Math.tan((-12 * Math.PI) / 180);
var PAGE_COS = Math.cos(PAGE_ROT_RAD);
var PAGE_SIN = Math.sin(PAGE_ROT_RAD);

var DRAW_DURATION_MS = 3900;
var HOLD_DURATION_MS = 1600;
var TURN_DURATION_MS = 720;
var CYCLE_DURATION_MS = DRAW_DURATION_MS + HOLD_DURATION_MS + TURN_DURATION_MS;

var LAYER_FILES = [
  'window-village.svg',
  'room-interior.svg',
  'window-penguin.svg',
  'lamp-and-props.svg',
  'lofi-elf.svg',
  'foreground-tools.svg',
];

/**
 * Pure-graphic Santa-themed doodle definitions drawn stroke-by-stroke on the
 * open sketchbook right page (local coordinates inside [-48..48, -32..32]).
 * Contains strictly geometric illustrations — zero text or glyphs.
 */
var DOODLES = [
  // 1. Decorated Christmas tree
  [
    {d: 'M 0 -29 L 17 -10 L -17 -10 Z', color: '#216E3D', width: 3.1},
    {d: 'M 0 -17 L 24 4 L -24 4 Z', color: '#216E3D', width: 3.1},
    {d: 'M 0 -4 L 31 19 L -31 19 Z', color: '#216E3D', width: 3.2},
    {d: 'M -6 19 L -6 29 L 6 29 L 6 19', color: '#6E4229', width: 3.0},
    {d: 'M -13 -5 Q 0 1 14 -5', color: '#D9383A', width: 2.3},
    {d: 'M -20 9 Q 0 16 21 9', color: '#D9383A', width: 2.3},
    {d: 'M 0 -35 L 0 -25 M -5 -30 L 5 -30', color: '#DF9F0E', width: 2.6},
    {d: 'M -7 2 A 2.2 2.2 0 1 0 -6.9 2.1 M 9 14 A 2.2 2.2 0 1 0 9.1 14.1 M -11 15 A 2.2 2.2 0 1 0 -10.9 15.1', color: '#D9383A', width: 3.6},
  ],
  // 2. Classic striped candy cane with festive bow
  [
    {d: 'M -10 29 L -10 -12 C -10 -29 18 -29 18 -11 L 18 -6 C 18 -1 8 -1 8 -6 L 8 -11 C 8 -18 0 -18 0 -11 L 0 29 Z', color: '#4A3228', width: 2.9},
    {d: 'M -10 20 L 0 13', color: '#D9383A', width: 3.2},
    {d: 'M -10 9 L 0 2', color: '#D9383A', width: 3.2},
    {d: 'M -10 -2 L 0 -9', color: '#D9383A', width: 3.2},
    {d: 'M -6 -21 L 2 -15', color: '#D9383A', width: 3.0},
    {d: 'M 6 -23 L 14 -16', color: '#D9383A', width: 3.0},
    {d: 'M -5 5 C -22 -4 -24 14 -5 8 C 12 14 14 -4 -5 5', color: '#216E3D', width: 2.5},
  ],
  // 3. Jolly Santa hat & smiling bearded face
  [
    {d: 'M -22 -4 L -2 -30 L 24 -12 L 22 -4', color: '#D9383A', width: 3.1},
    {d: 'M 25 -12 A 4.8 4.8 0 1 0 25.1 -11.9', color: '#4A3228', width: 2.8},
    {d: 'M -25 -4 C -25 -10 25 -10 25 -4 C 25 2 -25 2 -25 -4 Z', color: '#4A3228', width: 2.8},
    {d: 'M -20 2 C -26 16 -14 29 0 29 C 14 29 26 16 20 2', color: '#4A3228', width: 2.9},
    {d: 'M -12 14 Q -6 20 0 14 Q 6 20 12 14', color: '#4A3228', width: 2.4},
    {d: 'M 0 10 A 2.6 2.6 0 1 0 0.1 10.1', color: '#D9383A', width: 3.8},
    {d: 'M -10 6 A 1.4 1.4 0 1 0 -9.9 6.1 M 10 6 A 1.4 1.4 0 1 0 10.1 6.1', color: '#332E2E', width: 3.2},
  ],
  // 4. Ribbon-wrapped gift box
  [
    {d: 'M -25 -6 L 25 -6 L 25 26 L -25 26 Z', color: '#4A3228', width: 3.0},
    {d: 'M -29 -15 L 29 -15 L 29 -6 L -29 -6 Z', color: '#216E3D', width: 3.0},
    {d: 'M -5 -15 L -5 26 M 5 -15 L 5 26', color: '#D9383A', width: 2.8},
    {d: 'M -25 10 L 25 10', color: '#D9383A', width: 2.8},
    {d: 'M 0 -15 C -20 -33 -27 -17 -2 -15', color: '#D9383A', width: 2.9},
    {d: 'M 0 -15 C 20 -33 27 -17 2 -15', color: '#D9383A', width: 2.9},
  ],
  // 5. Six-point crystal snowflake
  [
    {d: 'M 0 -29 L 0 29', color: '#1B7FA6', width: 2.9},
    {d: 'M -25 -14.5 L 25 14.5', color: '#1B7FA6', width: 2.9},
    {d: 'M -25 14.5 L 25 -14.5', color: '#1B7FA6', width: 2.9},
    {d: 'M -7 -21 L 0 -15 L 7 -21 M -7 21 L 0 15 L 7 21', color: '#1B7FA6', width: 2.5},
    {d: 'M -21 -5 L -13 -8 L -15 -16 M 21 5 L 13 8 L 15 16', color: '#1B7FA6', width: 2.5},
    {d: 'M -15 16 L -13 8 L -21 5 M 15 -16 L 13 -8 L 21 -5', color: '#1B7FA6', width: 2.5},
    {d: 'M 0 -8 L 7 -4 L 7 4 L 0 8 L -7 4 L -7 -4 Z', color: '#1B7FA6', width: 2.2},
  ],
  // 6. Smiling snowman with jaunty hat & scarf
  [
    {d: 'M 0 2 A 18 14.5 0 1 0 0.1 2 Z', color: '#4A3228', width: 2.9},
    {d: 'M 0 -18 A 12 10 0 1 0 0.1 -18 Z', color: '#4A3228', width: 2.9},
    {d: 'M -15 -19 L 15 -19 M -9 -19 L -9 -31 L 9 -31 L 9 -19', color: '#332E2E', width: 2.9},
    {d: 'M -12 1 L 12 1 L 20 11', color: '#D9383A', width: 3.3},
    {d: 'M 0 -9 L 11 -6 L 0 -4', color: '#E06B1A', width: 2.7},
    {d: 'M -5 -12 A 1.3 1.3 0 1 0 -4.9 -11.9 M 4 -12 A 1.3 1.3 0 1 0 4.1 -11.9', color: '#332E2E', width: 3.1},
    {d: 'M -1 11 A 1.4 1.4 0 1 0 -0.9 11.1 M -1 19 A 1.4 1.4 0 1 0 -0.9 19.1', color: '#332E2E', width: 3.1},
  ],
  // 7. Cheerful reindeer face with glowing nose & antlers
  [
    {d: 'M 0 -10 C 17 -10 23 2 20 15 C 17 25 -17 25 -20 15 C -23 2 -17 -10 0 -10 Z', color: '#6E4026', width: 3.0},
    {d: 'M -17 -3 C -29 -10 -31 3 -19 4', color: '#6E4026', width: 2.6},
    {d: 'M 17 -3 C 29 -10 31 3 19 4', color: '#6E4026', width: 2.6},
    {d: 'M -10 -10 L -19 -29 M -14 -20 L -25 -23 M -15 -22 L -8 -28', color: '#6E4026', width: 2.8},
    {d: 'M 10 -10 L 19 -29 M 14 -20 L 25 -23 M 15 -22 L 8 -28', color: '#6E4026', width: 2.8},
    {d: 'M 0 10 A 4.2 4.2 0 1 0 0.1 10.1', color: '#E53935', width: 4.5},
    {d: 'M -8 1 A 1.5 1.5 0 1 0 -7.9 1.1 M 8 1 A 1.5 1.5 0 1 0 8.1 1.1', color: '#332E2E', width: 3.2},
    {d: 'M -6 17 Q 0 21 6 17', color: '#4A3228', width: 2.3},
  ],
];

function createSvgEl(tag, attrs) {
  var el = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    var keys = Object.keys(attrs);
    for (var i = 0; i < keys.length; i += 1) {
      el.setAttribute(keys[i], String(attrs[keys[i]]));
    }
  }
  return el;
}

function resolveImgBase(container) {
  var hasDatasetBase = container && container.dataset && container.dataset.assetBase;
  var rawBase = hasDatasetBase
    ? container.dataset.assetBase
    : new URL('../', new URL(import.meta.url, document.baseURI)).href;
  var baseHref = new URL(rawBase, document.baseURI).href;
  if (baseHref.slice(-1) !== '/') {
    baseHref += '/';
  }
  if (baseHref.slice(-4) === 'img/') {
    return baseHref;
  }
  return new URL('img/', baseHref).href;
}

function mapPagePointToScene(x, y) {
  var lx = x * PAGE_SCALE;
  var ly = y * PAGE_SCALE;
  var sx = lx + ly * PAGE_SKEW_TAN;
  var sy = ly;
  return {
    x: PAGE_ORIGIN_X + sx * PAGE_COS - sy * PAGE_SIN,
    y: PAGE_ORIGIN_Y + sx * PAGE_SIN + sy * PAGE_COS,
  };
}

function computeViewBox(width, height) {
  var safeW = Math.max(1, width);
  var safeH = Math.max(1, height);
  var aspect = safeW / safeH;
  var targetLandscape = 16 / 9;
  var vx;
  var vy;
  var vw;
  var vh;

  if (aspect >= targetLandscape) {
    vh = 900;
    vw = Math.min(BLEED_WIDTH, vh * aspect);
    if (vw / vh < aspect) {
      vh = vw / aspect;
      vy = Math.max(0, Math.min(82, 900 - vh));
    } else {
      vy = 0;
    }
    vx = (1600 - vw) * 0.5;
  } else {
    var rawT = (targetLandscape - aspect) / (targetLandscape - 0.58);
    var t = Math.max(0, Math.min(1, rawT));
    var ease = t * t * (3 - 2 * t);
    // Smoothly frame the hero cluster on tall portrait screens:
    // lamp shade + reindeer, poinsettia, cocoa mug, tabby cat, sketchbook, and elf.
    vw = 1600 - (1600 - 1012) * ease;
    var centerX = 800 - (800 - 728) * ease;
    vh = vw / aspect;

    if (vh > BLEED_HEIGHT) {
      vh = BLEED_HEIGHT;
      vw = vh * aspect;
    }

    // Keep the sketchbook comfortably above the bottom song-title safe band.
    var anchorFrac = 0.839 - 0.116 * ease;
    vy = 755 - vh * anchorFrac;

    if (vy < BLEED_MIN_Y) {
      vy = BLEED_MIN_Y;
    }
    if (vy + vh > BLEED_MAX_Y) {
      vy = BLEED_MAX_Y - vh;
    }
    vx = centerX - vw * 0.5;
    if (vx < BLEED_MIN_X) {
      vx = BLEED_MIN_X;
    }
    if (vx + vw > BLEED_MAX_X) {
      vx = BLEED_MAX_X - vw;
    }
  }

  return vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1);
}

function buildSnowLayer() {
  var wrapper = createSvgEl('g', {
    class: 'lofi-layer lofi-layer--snow',
    'clip-path': 'url(#lofi-snow-clip)',
  });

  // Deterministic pseudo-random scatter so the snowfall reads balanced every load.
  var seed = 20261224;
  function nextRand() {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  }

  var bands = [
    {count: 20, minR: 1.9, maxR: 3.1, minDur: 16, maxDur: 22, opacity: 0.55, drift: 12},
    {count: 18, minR: 3.2, maxR: 4.8, minDur: 11.5, maxDur: 15.5, opacity: 0.78, drift: 20},
    {count: 12, minR: 5.0, maxR: 6.8, minDur: 8.5, maxDur: 11.5, opacity: 0.92, drift: 28},
  ];

  for (var b = 0; b < bands.length; b += 1) {
    var band = bands[b];
    for (var i = 0; i < band.count; i += 1) {
      var x = 316 + nextRand() * 708;
      var r = band.minR + nextRand() * (band.maxR - band.minR);
      var dur = band.minDur + nextRand() * (band.maxDur - band.minDur);
      var delay = -nextRand() * dur;
      var drift = (nextRand() > 0.5 ? 1 : -1) * (band.drift * (0.65 + nextRand() * 0.6));
      var restProgress = Math.abs(delay) / dur;
      var restY = 40 + restProgress * 1420;
      var restX = Math.sin(restProgress * Math.PI * 2) * drift * 0.5;

      var lane = createSvgEl('g', {
        transform: 'translate(' + x.toFixed(1) + ' -892)',
      });
      var flake = createSvgEl('circle', {
        class: 'lofi-snow-flake',
        cx: 0,
        cy: 0,
        r: r.toFixed(2),
        fill: '#FFFFFF',
        opacity: band.opacity.toFixed(2),
      });
      flake.style.animationDuration = dur.toFixed(2) + 's';
      flake.style.animationDelay = delay.toFixed(2) + 's';
      flake.style.setProperty('--lofi-snow-drift', drift.toFixed(1) + 'px');
      flake.style.setProperty('--lofi-snow-rest-x', restX.toFixed(1) + 'px');
      flake.style.setProperty('--lofi-snow-rest-y', restY.toFixed(1) + 'px');
      lane.appendChild(flake);
      wrapper.appendChild(lane);
    }
  }

  return wrapper;
}

function populateDoodleGroup(groupEl, strokes, isGhost) {
  groupEl.textContent = '';
  var entries = [];
  for (var i = 0; i < strokes.length; i += 1) {
    var stroke = strokes[i];
    var path = createSvgEl('path', {
      d: stroke.d,
      fill: 'none',
      stroke: isGhost ? '#6D5544' : stroke.color,
      'stroke-width': isGhost ? (stroke.width * 0.85).toFixed(2) : stroke.width.toFixed(2),
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    });
    groupEl.appendChild(path);
    if (!isGhost) {
      var len = 1;
      try {
        len = Math.max(1, path.getTotalLength());
      } catch (err) {
        len = 40;
      }
      path.style.strokeDasharray = len.toFixed(2);
      path.style.strokeDashoffset = len.toFixed(2);
      entries.push({path: path, len: len});
    }
  }
  return entries;
}

function loadSvgLayer(url, signal) {
  return fetch(url, {signal: signal})
    .then(function (resp) {
      if (!resp.ok) {
        throw new Error('Failed to load SVG layer: ' + url + ' (' + resp.status + ')');
      }
      return resp.text();
    })
    .then(function (svgText) {
      var parser = new DOMParser();
      var doc = parser.parseFromString(svgText, 'image/svg+xml');
      if (doc.querySelector('parsererror') || !doc.documentElement) {
        throw new Error('Invalid XML in SVG layer: ' + url);
      }
      return doc.documentElement;
    });
}

function computeBobPeriodSeconds(bpm) {
  if (typeof bpm !== 'number' || !isFinite(bpm) || bpm <= 0) {
    return 2.2;
  }
  // Half-bar (2 beats) or full-bar (4 beats) in 4/4 for a relaxed lofi nod.
  var period = 120 / bpm;
  while (period < 1.6) {
    period *= 2;
  }
  while (period > 3.2) {
    period *= 0.5;
  }
  return Math.max(1.6, Math.min(3.2, period));
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

/**
 * Mounts the animated Google Santa Tracker lofi scene inside `container`.
 *
 * @param {!HTMLElement} container
 * @return {{setPlaying: function(boolean): void, setTrack: function(?Object): void, destroy: function(): void}}
 */
export function mountLofiScene(container) {
  var destroyed = false;
  var rafId = 0;
  var resizeObserver = null;
  var controller = typeof AbortController === 'function' ? new AbortController() : null;
  var motionQuery = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var reducedMotion = Boolean(motionQuery && motionQuery.matches);

  container.textContent = '';

  var stage = document.createElement('div');
  stage.className = 'lofi-stage';
  stage.setAttribute('aria-hidden', 'true');

  var svg = createSvgEl('svg', {
    class: 'lofi-stage-svg',
    viewBox: computeViewBox(
      container.clientWidth || window.innerWidth || 1600,
      container.clientHeight || window.innerHeight || 900
    ),
    preserveAspectRatio: 'xMidYMid slice',
    focusable: 'false',
    'aria-hidden': 'true',
  });

  var sharedDefs = createSvgEl('defs');
  var snowClip = createSvgEl('clipPath', {id: 'lofi-snow-clip'});
  snowClip.appendChild(createSvgEl('rect', {x: 312, y: -870, width: 716, height: 1446}));
  sharedDefs.appendChild(snowClip);
  svg.appendChild(sharedDefs);

  var layerSlots = {};
  for (var i = 0; i < LAYER_FILES.length; i += 1) {
    var name = LAYER_FILES[i];
    var slot = createSvgEl('g', {
      class: 'lofi-layer lofi-layer--' + name.replace('.svg', ''),
    });
    layerSlots[name] = slot;
    svg.appendChild(slot);
    if (name === 'window-village.svg') {
      svg.appendChild(buildSnowLayer());
    }
    if (name === 'lofi-elf.svg') {
      layerSlots.lampBeamOverlay = createSvgEl('g', {
        class: 'lofi-layer lofi-layer--beam-overlay',
        'pointer-events': 'none',
      });
      svg.appendChild(layerSlots.lampBeamOverlay);
    }
  }

  stage.appendChild(svg);
  container.appendChild(stage);

  function updateViewBox() {
    if (destroyed) {
      return;
    }
    var rect = container.getBoundingClientRect();
    var w = rect.width || window.innerWidth || 1600;
    var h = rect.height || window.innerHeight || 900;
    svg.setAttribute('viewBox', computeViewBox(w, h));
  }

  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(updateViewBox);
    resizeObserver.observe(container);
  }
  window.addEventListener('resize', updateViewBox);

  // References wired once lofi-elf.svg is imported.
  var activeGroup = null;
  var prevGroup = null;
  var pageWipe = null;
  var handGroup = null;
  var forearmShadow = null;
  var forearmMain = null;
  var forearmHi = null;

  var currentDoodleIndex = 0;
  var activeStrokes = [];
  var totalStrokeLen = 1;
  var cycleStartMs = 0;
  var smoothedDx = 0;
  var smoothedDy = 0;
  var handedOffTurn = false;

  function updateDrawingArm(dx, dy, tiltDeg) {
    if (!handGroup) {
      return;
    }
    handGroup.setAttribute(
      'transform',
      'translate(' + dx.toFixed(2) + ' ' + dy.toFixed(2) + ') rotate(' +
        tiltDeg.toFixed(2) + ' ' + PAGE_ORIGIN_X + ' ' + PAGE_ORIGIN_Y + ')'
    );
    var wristX = 758 + dx;
    var wristY = 704 + dy;
    var elbowX = 958 + dx * 0.16;
    var elbowY = 724 + dy * 0.1;

    if (forearmShadow) {
      forearmShadow.setAttribute(
        'd',
        'M1076 534 Q1038 ' + (elbowY + 2).toFixed(1) + ' ' + elbowX.toFixed(1) + ' ' +
          (elbowY + 4).toFixed(1) + ' L' + wristX.toFixed(1) + ' ' + (wristY + 4).toFixed(1)
      );
    }
    if (forearmMain) {
      forearmMain.setAttribute(
        'd',
        'M1076 530 Q1038 ' + (elbowY - 2).toFixed(1) + ' ' + elbowX.toFixed(1) + ' ' +
          elbowY.toFixed(1) + ' L' + wristX.toFixed(1) + ' ' + wristY.toFixed(1)
      );
    }
    if (forearmHi) {
      forearmHi.setAttribute(
        'd',
        'M1066 532 Q1030 ' + (elbowY - 18).toFixed(1) + ' ' + elbowX.toFixed(1) + ' ' +
          (elbowY - 16).toFixed(1) + ' L' + (wristX + 4).toFixed(1) + ' ' + (wristY - 15).toFixed(1)
      );
    }
  }

  function loadDoodlePair(index) {
    if (!activeGroup || !prevGroup) {
      return;
    }
    var prevIndex = (index + DOODLES.length - 1) % DOODLES.length;
    populateDoodleGroup(prevGroup, DOODLES[prevIndex], true);
    activeStrokes = populateDoodleGroup(activeGroup, DOODLES[index], false);
    totalStrokeLen = 0;
    for (var s = 0; s < activeStrokes.length; s += 1) {
      totalStrokeLen += activeStrokes[s].len;
    }
    if (totalStrokeLen < 1) {
      totalStrokeLen = 1;
    }
    activeGroup.style.opacity = '1';
  }

  function applyStaticReducedMotionDoodle() {
    loadDoodlePair(0);
    for (var s = 0; s < activeStrokes.length; s += 1) {
      activeStrokes[s].path.style.strokeDashoffset = '0';
    }
    if (pageWipe) {
      pageWipe.setAttribute('opacity', '0');
    }
    updateDrawingArm(26, 8, 2);
  }

  function stepSketch(nowMs) {
    if (destroyed || reducedMotion) {
      rafId = 0;
      return;
    }
    if (!cycleStartMs) {
      cycleStartMs = nowMs;
    }
    var elapsed = nowMs - cycleStartMs;
    if (elapsed >= CYCLE_DURATION_MS) {
      cycleStartMs = nowMs;
      elapsed = 0;
      handedOffTurn = false;
    }

    var targetDx = 24;
    var targetDy = -12;
    var targetTilt = 2.5;

    if (elapsed < DRAW_DURATION_MS) {
      var progress = easeInOutQuad(elapsed / DRAW_DURATION_MS);
      var drawnTarget = progress * totalStrokeLen;
      var accum = 0;
      var tipLocal = {x: 0, y: 0};

      for (var s = 0; s < activeStrokes.length; s += 1) {
        var entry = activeStrokes[s];
        var remain = drawnTarget - accum;
        if (remain >= entry.len) {
          entry.path.style.strokeDashoffset = '0';
        } else if (remain > 0) {
          entry.path.style.strokeDashoffset = (entry.len - remain).toFixed(2);
          try {
            var pt = entry.path.getPointAtLength(remain);
            tipLocal = {x: pt.x, y: pt.y};
          } catch (err) {
            tipLocal = {x: 0, y: 0};
          }
          for (var rest = s + 1; rest < activeStrokes.length; rest += 1) {
            activeStrokes[rest].path.style.strokeDashoffset = activeStrokes[rest].len.toFixed(2);
          }
          break;
        } else {
          entry.path.style.strokeDashoffset = entry.len.toFixed(2);
        }
        accum += entry.len;
      }

      var wobbleX = Math.sin(nowMs * 0.024) * 0.9;
      var wobbleY = Math.cos(nowMs * 0.031) * 0.8;
      var scenePt = mapPagePointToScene(tipLocal.x + wobbleX, tipLocal.y + wobbleY);
      targetDx = scenePt.x - PAGE_ORIGIN_X;
      targetDy = scenePt.y - PAGE_ORIGIN_Y;
      targetTilt = Math.sin(nowMs * 0.014) * 2.1;

      if (pageWipe) {
        pageWipe.setAttribute('opacity', '0');
      }
      if (activeGroup) {
        activeGroup.style.opacity = '1';
      }
    } else if (elapsed < DRAW_DURATION_MS + HOLD_DURATION_MS) {
      for (var h = 0; h < activeStrokes.length; h += 1) {
        activeStrokes[h].path.style.strokeDashoffset = '0';
      }
      var holdT = (elapsed - DRAW_DURATION_MS) / HOLD_DURATION_MS;
      targetDx = 30 + Math.sin(holdT * Math.PI) * 6;
      targetDy = -11 + Math.cos(holdT * Math.PI) * 2;
      targetTilt = 4.2;
      if (pageWipe) {
        pageWipe.setAttribute('opacity', '0');
      }
    } else {
      var turnT = (elapsed - DRAW_DURATION_MS - HOLD_DURATION_MS) / TURN_DURATION_MS;
      var turnEase = easeInOutQuad(turnT);
      if (pageWipe) {
        var wipeX = 760 - turnEase * 440;
        var wipeOpacity = Math.sin(turnT * Math.PI);
        pageWipe.setAttribute('x', wipeX.toFixed(1));
        pageWipe.setAttribute('opacity', (wipeOpacity * 0.92).toFixed(3));
      }
      if (turnT >= 0.48 && !handedOffTurn) {
        handedOffTurn = true;
        currentDoodleIndex = (currentDoodleIndex + 1) % DOODLES.length;
        loadDoodlePair(currentDoodleIndex);
      }
      if (activeGroup) {
        activeGroup.style.opacity = turnT < 0.48 ? (1 - turnT * 1.9).toFixed(3) : '1';
      }
      targetDx = 42;
      targetDy = -16;
      targetTilt = 6.2;
    }

    smoothedDx += (targetDx - smoothedDx) * 0.24;
    smoothedDy += (targetDy - smoothedDy) * 0.24;
    updateDrawingArm(smoothedDx, smoothedDy, targetTilt);

    rafId = window.requestAnimationFrame(stepSketch);
  }

  function startOrPauseSketch() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (!activeGroup || destroyed) {
      return;
    }
    if (reducedMotion) {
      applyStaticReducedMotionDoodle();
    } else {
      cycleStartMs = 0;
      handedOffTurn = false;
      loadDoodlePair(currentDoodleIndex);
      rafId = window.requestAnimationFrame(stepSketch);
    }
  }

  function handleMotionChange(event) {
    reducedMotion = Boolean(event.matches);
    startOrPauseSketch();
  }

  if (motionQuery) {
    if (typeof motionQuery.addEventListener === 'function') {
      motionQuery.addEventListener('change', handleMotionChange);
    } else if (typeof motionQuery.addListener === 'function') {
      motionQuery.addListener(handleMotionChange);
    }
  }

  var imgBase = resolveImgBase(container);
  var fetchSignal = controller ? controller.signal : undefined;

  Promise.all(
    LAYER_FILES.map(function (fileName) {
      return loadSvgLayer(imgBase + fileName, fetchSignal).then(function (rootEl) {
        return {fileName: fileName, rootEl: rootEl};
      });
    })
  )
    .then(function (loaded) {
      if (destroyed) {
        return;
      }
      for (var k = 0; k < loaded.length; k += 1) {
        var item = loaded[k];
        var slotEl = layerSlots[item.fileName];
        var children = item.rootEl.childNodes;
        for (var c = 0; c < children.length; c += 1) {
          var node = children[c];
          if (node.nodeType !== 1) {
            continue;
          }
          slotEl.appendChild(document.importNode(node, true));
        }
      }

      // Keep the warm desk front overhang cleanly masking the bottom edge of the seated elf & chair.
      var deskFrontEl = svg.querySelector('#ri-desk-front');
      if (deskFrontEl && layerSlots.lampBeamOverlay) {
        layerSlots.lampBeamOverlay.appendChild(deskFrontEl);
      }

      // Elevate the translucent warm lamp beam cone gently across the desk & elf.
      var beamEl = svg.querySelector('.lofi-lamp-beam');
      if (beamEl && layerSlots.lampBeamOverlay) {
        layerSlots.lampBeamOverlay.appendChild(beamEl);
      }

      activeGroup = svg.querySelector('#el-doodle-active');
      prevGroup = svg.querySelector('#el-doodle-prev');
      pageWipe = svg.querySelector('#el-page-wipe');
      handGroup = svg.querySelector('#el-drawing-hand');
      forearmShadow = svg.querySelector('#el-drawing-arm-shadow');
      forearmMain = svg.querySelector('#el-drawing-arm');
      forearmHi = svg.querySelector('#el-drawing-arm-hi');

      updateViewBox();
      startOrPauseSketch();
      stage.setAttribute('data-ready', 'true');
    })
    .catch(function (err) {
      if (!destroyed && err && err.name !== 'AbortError') {
        console.warn('[lofi-visuals]', err);
      }
    });

  return {
    setPlaying: function (isPlaying) {
      if (destroyed) {
        return;
      }
      stage.classList.toggle('lofi-stage--paused', !isPlaying);
    },
    setTrack: function (track) {
      if (destroyed) {
        return;
      }
      var bpm = track && typeof track.bpm === 'number' ? track.bpm : null;
      var periodSec = computeBobPeriodSeconds(bpm);
      stage.style.setProperty('--lofi-bob-period', periodSec.toFixed(2) + 's');
    },
    destroy: function () {
      if (destroyed) {
        return;
      }
      destroyed = true;
      if (controller) {
        controller.abort();
      }
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
      }
      window.removeEventListener('resize', updateViewBox);
      if (motionQuery) {
        if (typeof motionQuery.removeEventListener === 'function') {
          motionQuery.removeEventListener('change', handleMotionChange);
        } else if (typeof motionQuery.removeListener === 'function') {
          motionQuery.removeListener(handleMotionChange);
        }
      }
      container.textContent = '';
    },
  };
}
