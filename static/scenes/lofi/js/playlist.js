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

import {TRACKS} from './tracks.js';

const MIN_LOOPS = 2;
const MAX_LOOPS = 8;
const TARGET_LOOP_SECONDS = 60;
const STANDARD_FADE_SECONDS = 12;
const SHORT_LOOP_THRESHOLD_SECONDS = 25;
const SHORT_LOOP_FADE_SECONDS = 10;
const FADE_IN_SECONDS = 0.015;
const MUTE_RAMP_SECONDS = 0.04;
const TRACK_GAP_SECONDS = 0.45;
const SKIP_FADE_SECONDS = 1.5;
const SKIP_GAP_SECONDS = 0.2;
const NEXT_STOP_FADE_SECONDS = 0.12;
const PRELOAD_LEAD_SECONDS = 15;
const ERROR_SKIP_DELAY_MS = 150;
const ALL_FAILED_RETRY_DELAY_MS = 5000;
const MAX_HISTORY_LENGTH = 50;
const SILENT_RAMP_FLOOR = 0.0001;

/**
 * Computes gapless loop and fade-out timings following the standard video game
 * soundtrack rule: play the intro once, complete at least 2 full loops (with
 * shorter loops repeating more times to avoid abrupt turnover), then fade out
 * smoothly across the start of the following loop (10–12s, clamped to loop
 * length for ultra-short clips).
 *
 * @param {!Object} track
 * @param {number=} actualDuration Optional decoded AudioBuffer duration (sec).
 * @return {{
 *   loop: boolean,
 *   loops: number,
 *   introDuration: number,
 *   loopLength: number,
 *   loopStart: number,
 *   loopEnd: number,
 *   fadeDuration: number,
 *   fadeStartTime: number,
 *   playDuration: number,
 * }}
 */
export function computeLoopPlan(track, actualDuration) {
  const configuredDuration = track && typeof track.duration === 'number' && track.duration > 0
    ? track.duration
    : 0;
  const duration = typeof actualDuration === 'number' && actualDuration > 0
    ? actualDuration
    : configuredDuration;
  const shouldLoop = Boolean(track && track.loop !== false);

  const rawLoopStart = track && typeof track.loopStart === 'number' && track.loopStart > 0
    ? track.loopStart
    : 0;
  const rawLoopEnd = track && typeof track.loopEnd === 'number' && track.loopEnd > 0
    ? track.loopEnd
    : duration;
  const loopEnd = duration > 0 ? Math.min(rawLoopEnd, duration) : rawLoopEnd;
  const loopStart = rawLoopStart >= 0 && rawLoopStart < loopEnd ? rawLoopStart : 0;
  const loopLength = Math.max(0, loopEnd - loopStart);

  if (!shouldLoop || loopLength <= 0) {
    return {
      loop: false,
      loops: 1,
      introDuration: 0,
      loopLength: duration,
      loopStart: 0,
      loopEnd: duration,
      fadeDuration: 0,
      fadeStartTime: duration,
      playDuration: duration,
    };
  }

  const introDuration = loopStart;
  const loops = Math.min(
    MAX_LOOPS,
    Math.max(MIN_LOOPS, Math.ceil(TARGET_LOOP_SECONDS / loopLength))
  );
  const preferredFade = loopLength >= SHORT_LOOP_THRESHOLD_SECONDS
    ? STANDARD_FADE_SECONDS
    : SHORT_LOOP_FADE_SECONDS;
  const fadeDuration = Math.min(preferredFade, loopLength);
  const fadeStartTime = introDuration + loops * loopLength;
  const playDuration = fadeStartTime + fadeDuration;

  return {
    loop: true,
    loops: loops,
    introDuration: introDuration,
    loopLength: loopLength,
    loopStart: loopStart,
    loopEnd: loopEnd,
    fadeDuration: fadeDuration,
    fadeStartTime: fadeStartTime,
    playDuration: playDuration,
  };
}

/**
 * Checks whether two track references represent the same track.
 * @param {*} a
 * @param {*} b
 * @return {boolean}
 */
function isSameTrack(a, b) {
  if (a === b) {
    return true;
  }
  return Boolean(a && b && a.baseName && a.baseName === b.baseName);
}

/**
 * Clamps a random float to the half-open interval [0, 1).
 * @param {function(): number} rng
 * @return {number}
 */
function nextUnitRandom(rng) {
  const value = rng();
  if (!(value >= 0)) {
    return 0;
  }
  return value >= 1 ? 0.999999999999 : value;
}

/**
 * Creates a non-repeating Fisher-Yates shuffle bag that avoids immediate
 * back-to-back repeats across cycle boundaries when given 2 or more items.
 *
 * @template T
 * @param {!Array<T>} tracks
 * @param {function(): number=} rng
 * @return {{
 *   next: function(): ?T,
 *   peek: function(): ?T,
 *   remaining: function(): number,
 *   reset: function(): void,
 * }}
 */
export function createShuffleBag(tracks, rng) {
  const source = Array.isArray(tracks) ? tracks.slice() : [];
  const randomFn = typeof rng === 'function' ? rng : Math.random;
  let queue = [];
  let lastItem = null;

  function refill() {
    const batch = source.slice();
    for (let i = batch.length - 1; i > 0; i--) {
      const j = Math.floor(nextUnitRandom(randomFn) * (i + 1));
      const tmp = batch[i];
      batch[i] = batch[j];
      batch[j] = tmp;
    }
    if (batch.length > 1 && lastItem !== null && isSameTrack(batch[0], lastItem)) {
      const swapIndex = 1 + Math.floor(nextUnitRandom(randomFn) * (batch.length - 1));
      const first = batch[0];
      batch[0] = batch[swapIndex];
      batch[swapIndex] = first;
    }
    queue = batch;
  }

  return {
    next: function() {
      if (source.length === 0) {
        return null;
      }
      if (queue.length === 0) {
        refill();
      }
      const item = queue.shift();
      lastItem = item;
      return item;
    },
    peek: function() {
      if (source.length === 0) {
        return null;
      }
      if (queue.length === 0) {
        refill();
      }
      return queue[0];
    },
    remaining: function() {
      return queue.length;
    },
    reset: function() {
      queue = [];
      lastItem = null;
    },
  };
}

/**
 * Returns preferred audio extensions ordered by browser codec support
 * (`.ogg` primary, `.mp3` fallback).
 *
 * @param {function(string): string=} canPlayTypeFn Optional override for tests.
 * @return {!Array<string>}
 */
export function pickAudioExtensions(canPlayTypeFn) {
  let checker = typeof canPlayTypeFn === 'function' ? canPlayTypeFn : null;
  if (!checker &&
      typeof HTMLAudioElement !== 'undefined' &&
      HTMLAudioElement.prototype &&
      typeof HTMLAudioElement.prototype.canPlayType === 'function' &&
      typeof document !== 'undefined' &&
      typeof document.createElement === 'function') {
    const probe = document.createElement('audio');
    if (probe && typeof probe.canPlayType === 'function') {
      checker = function(mime) {
        return HTMLAudioElement.prototype.canPlayType.call(probe, mime);
      };
    }
  }
  if (!checker) {
    return ['.ogg', '.mp3'];
  }
  try {
    const oggSupport = checker('audio/ogg; codecs="vorbis"');
    if (oggSupport === 'probably' || oggSupport === 'maybe') {
      return ['.ogg', '.mp3'];
    }
    return ['.mp3', '.ogg'];
  } catch (err) {
    return ['.ogg', '.mp3'];
  }
}

/**
 * Normalizes a track's playback gain multiplier.
 * @param {!Object} track
 * @return {number}
 */
function getTrackGain(track) {
  if (track && typeof track.gain === 'number' && track.gain > 0 && isFinite(track.gain)) {
    return track.gain;
  }
  return 1;
}

/**
 * Decodes compressed audio bytes using AudioContext, supporting both promise
 * and legacy callback variants of `decodeAudioData`.
 *
 * @param {!BaseAudioContext} ctx
 * @param {!ArrayBuffer} arrayBuffer
 * @return {!Promise<!AudioBuffer>}
 */
function decodeBuffer(ctx, arrayBuffer) {
  return new Promise(function(resolve, reject) {
    const maybePromise = ctx.decodeAudioData(arrayBuffer, resolve, reject);
    if (maybePromise && typeof maybePromise.then === 'function') {
      maybePromise.then(resolve, reject);
    }
  });
}

/**
 * Builds a fetch URL for a track asset.
 * @param {string} baseUrl
 * @param {!Object} track
 * @param {string} extension
 * @return {string}
 */
function buildTrackUrl(baseUrl, track, extension) {
  const normalized = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  return normalized + encodeURIComponent(track.baseName) + extension;
}

/**
 * Creates the continuous Web Audio livestream playlist player.
 *
 * @param {{
 *   audioBaseUrl: (string|undefined),
 *   tracks: (!Array<!Object>|undefined),
 *   onTrackChange: (function(!Object): void|undefined),
 *   onStateChange: (function(string): void|undefined),
 * }=} options
 */
export function createPlaylistPlayer(options) {
  const opts = options || {};
  const audioBaseUrl = opts.audioBaseUrl !== undefined ? opts.audioBaseUrl : '../../audio/';
  const tracks = Array.isArray(opts.tracks) ? opts.tracks.slice() : TRACKS.slice();
  const onTrackChange = typeof opts.onTrackChange === 'function' ? opts.onTrackChange : function() {};
  const onStateChange = typeof opts.onStateChange === 'function' ? opts.onStateChange : function() {};

  const bag = createShuffleBag(tracks);
  const preferredExtensions = pickAudioExtensions();
  const decodedCache = new Map();
  const inFlightLoads = new Map();
  const abortControllers = new Set();

  let ctx = null;
  let masterGain = null;
  let activeEntry = null;
  const retiringEntries = new Set();

  let currentTrack = null;
  let currentPlan = null;
  let currentBuffer = null;
  let trackIndex = -1;
  let trackStartCtxTime = 0;
  let elapsedOverride = null;
  let fadeStartWallMs = 0;
  let phase = 'idle';
  let muted = false;
  let started = false;
  let destroyed = false;
  let pendingPlay = false;
  let playbackToken = 0;
  let consecutiveFailures = 0;
  let lastReportedAudioState = null;
  const history = [];

  let preloadTimer = null;
  let fadePhaseTimer = null;
  let advanceTimer = null;
  let retryTimer = null;

  function reportAudioState(state) {
    if (state === lastReportedAudioState) {
      return;
    }
    lastReportedAudioState = state;
    onStateChange(state);
  }

  function clearScheduleTimers() {
    if (preloadTimer !== null) {
      clearTimeout(preloadTimer);
      preloadTimer = null;
    }
    if (fadePhaseTimer !== null) {
      clearTimeout(fadePhaseTimer);
      fadePhaseTimer = null;
    }
    if (advanceTimer !== null) {
      clearTimeout(advanceTimer);
      advanceTimer = null;
    }
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
  }

  function stopEntryNow(entry) {
    if (!entry) {
      return;
    }
    if (entry.cleanupTimer !== null) {
      clearTimeout(entry.cleanupTimer);
      entry.cleanupTimer = null;
    }
    if (!entry.stopped) {
      entry.stopped = true;
      try {
        entry.source.stop();
      } catch (err) {
        // Node may already have stopped or never started cleanly.
      }
    }
    try {
      entry.source.disconnect();
    } catch (err) {
      // Ignore disconnect errors during teardown.
    }
    try {
      entry.gainNode.disconnect();
    } catch (err) {
      // Ignore disconnect errors during teardown.
    }
    retiringEntries.delete(entry);
  }

  function retireActiveEntry(fadeSeconds) {
    const entry = activeEntry;
    activeEntry = null;
    if (!entry) {
      return;
    }
    if (!ctx || ctx.state !== 'running' || !(fadeSeconds > 0)) {
      stopEntryNow(entry);
      return;
    }
    const now = ctx.currentTime;
    const currentGain = Math.max(SILENT_RAMP_FLOOR, entry.gainNode.gain.value);
    entry.gainNode.gain.cancelScheduledValues(now);
    entry.gainNode.gain.setValueAtTime(currentGain, now);
    entry.gainNode.gain.linearRampToValueAtTime(SILENT_RAMP_FLOOR, now + fadeSeconds);
    entry.gainNode.gain.setValueAtTime(0, now + fadeSeconds);
    retiringEntries.add(entry);
    entry.cleanupTimer = setTimeout(function() {
      stopEntryNow(entry);
    }, Math.ceil((fadeSeconds + 0.06) * 1000));
  }

  function applyMasterMute(immediate) {
    if (!ctx || !masterGain) {
      return;
    }
    const target = muted ? 0 : 1;
    const now = ctx.currentTime;
    const currentGain = masterGain.gain.value;
    masterGain.gain.cancelScheduledValues(now);
    if (immediate || ctx.state !== 'running') {
      masterGain.gain.setValueAtTime(target, now);
      masterGain.gain.value = target;
      return;
    }
    masterGain.gain.setValueAtTime(currentGain, now);
    masterGain.gain.linearRampToValueAtTime(target, now + MUTE_RAMP_SECONDS);
  }

  function handleAudioStateChange() {
    if (destroyed || !ctx) {
      return;
    }
    reportAudioState(ctx.state);
    if (ctx.state === 'running' && pendingPlay && currentTrack && currentBuffer) {
      beginBufferPlayback(currentTrack, currentBuffer, playbackToken);
    }
  }

  function ensureContext() {
    if (ctx || destroyed) {
      return ctx;
    }
    const AudioCtx = typeof window !== 'undefined'
      ? (window.AudioContext || window.webkitAudioContext)
      : null;
    if (!AudioCtx) {
      phase = 'error';
      reportAudioState('closed');
      return null;
    }
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0 : 1;
    masterGain.connect(ctx.destination);
    ctx.onstatechange = handleAudioStateChange;
    reportAudioState(ctx.state);
    return ctx;
  }

  function pruneCache(keepTrack) {
    const keepKeys = new Set();
    if (keepTrack && keepTrack.baseName) {
      keepKeys.add(keepTrack.baseName);
    }
    const upcoming = bag.peek();
    if (upcoming && upcoming.baseName) {
      keepKeys.add(upcoming.baseName);
    }
    decodedCache.forEach(function(_value, key) {
      if (!keepKeys.has(key)) {
        decodedCache.delete(key);
      }
    });
  }

  function fetchAndDecode(track) {
    const audioCtx = ensureContext();
    if (!audioCtx) {
      return Promise.reject(new Error('Web Audio API unavailable'));
    }
    const key = track.baseName;
    if (decodedCache.has(key)) {
      return Promise.resolve(decodedCache.get(key));
    }
    if (inFlightLoads.has(key)) {
      return inFlightLoads.get(key);
    }

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      abortControllers.add(controller);
    }

    function attemptExtension(index) {
      if (destroyed) {
        return Promise.reject(new Error('Player destroyed'));
      }
      const ext = preferredExtensions[index];
      const url = buildTrackUrl(audioBaseUrl, track, ext);
      const fetchOpts = controller ? {signal: controller.signal} : undefined;
      return fetch(url, fetchOpts)
        .then(function(response) {
          if (!response.ok) {
            throw new Error('HTTP ' + response.status + ' loading ' + url);
          }
          return response.arrayBuffer();
        })
        .then(function(arrayBuffer) {
          if (destroyed) {
            throw new Error('Player destroyed');
          }
          return decodeBuffer(audioCtx, arrayBuffer);
        })
        .catch(function(err) {
          if (destroyed || (controller && controller.signal && controller.signal.aborted)) {
            throw err;
          }
          if (index + 1 < preferredExtensions.length) {
            return attemptExtension(index + 1);
          }
          throw err;
        });
    }

    const loadPromise = attemptExtension(0)
      .then(function(buffer) {
        if (!destroyed) {
          decodedCache.set(key, buffer);
        }
        return buffer;
      })
      .finally(function() {
        inFlightLoads.delete(key);
        if (controller) {
          abortControllers.delete(controller);
        }
      });

    inFlightLoads.set(key, loadPromise);
    return loadPromise;
  }

  function preloadUpcoming() {
    if (destroyed || tracks.length === 0) {
      return;
    }
    const upcoming = bag.peek();
    if (!upcoming || decodedCache.has(upcoming.baseName) || inFlightLoads.has(upcoming.baseName)) {
      return;
    }
    fetchAndDecode(upcoming).catch(function() {
      // Failure is handled cleanly if/when the track becomes active.
    });
  }

  function scheduleFadePhaseCheck(plan, token) {
    if (destroyed || token !== playbackToken || !plan.loop || plan.fadeDuration <= 0) {
      return;
    }
    const targetCtxTime = trackStartCtxTime + plan.fadeStartTime;
    const remainingSec = ctx ? targetCtxTime - ctx.currentTime : plan.fadeStartTime;
    if (remainingSec <= 0.05) {
      phase = 'fading';
      return;
    }
    fadePhaseTimer = setTimeout(function() {
      fadePhaseTimer = null;
      if (destroyed || token !== playbackToken) {
        return;
      }
      if (ctx && ctx.state === 'running') {
        scheduleFadePhaseCheck(plan, token);
      } else {
        fadePhaseTimer = setTimeout(function() {
          fadePhaseTimer = null;
          scheduleFadePhaseCheck(plan, token);
        }, 250);
      }
    }, Math.ceil(remainingSec * 1000));
  }

  function scheduleAdvanceCheck(plan, token) {
    if (destroyed || token !== playbackToken) {
      return;
    }
    const targetCtxTime = trackStartCtxTime + plan.playDuration + TRACK_GAP_SECONDS;
    const remainingSec = ctx ? targetCtxTime - ctx.currentTime : plan.playDuration + TRACK_GAP_SECONDS;
    if (remainingSec <= 0.05) {
      phase = 'transitioning';
      playNextTrack(0.03);
      return;
    }
    advanceTimer = setTimeout(function() {
      advanceTimer = null;
      if (destroyed || token !== playbackToken) {
        return;
      }
      if (ctx && ctx.state === 'running') {
        scheduleAdvanceCheck(plan, token);
      } else {
        advanceTimer = setTimeout(function() {
          advanceTimer = null;
          scheduleAdvanceCheck(plan, token);
        }, 250);
      }
    }, Math.ceil(remainingSec * 1000));
  }

  function beginBufferPlayback(track, buffer, token) {
    if (destroyed || token !== playbackToken || !ctx || !masterGain) {
      return;
    }
    clearScheduleTimers();
    retireActiveEntry(0.05);

    const plan = computeLoopPlan(track, buffer.duration);
    currentPlan = plan;
    currentBuffer = buffer;
    pendingPlay = false;
    elapsedOverride = null;
    consecutiveFailures = 0;

    const source = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    source.buffer = buffer;
    if (plan.loop) {
      source.loop = true;
      source.loopStart = plan.loopStart;
      source.loopEnd = plan.loopEnd;
    } else {
      source.loop = false;
    }

    const targetGain = getTrackGain(track);
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(SILENT_RAMP_FLOOR, now);
    gainNode.gain.linearRampToValueAtTime(targetGain, now + FADE_IN_SECONDS);

    if (plan.loop && plan.fadeDuration > 0) {
      const fadeStartCtx = now + plan.fadeStartTime;
      const fadeEndCtx = now + plan.playDuration;
      gainNode.gain.setValueAtTime(targetGain, fadeStartCtx);
      gainNode.gain.linearRampToValueAtTime(SILENT_RAMP_FLOOR, fadeEndCtx);
      gainNode.gain.setValueAtTime(0, fadeEndCtx);
    }

    source.connect(gainNode);
    gainNode.connect(masterGain);

    const entry = {
      source: source,
      gainNode: gainNode,
      stopped: false,
      cleanupTimer: null,
    };
    activeEntry = entry;
    source.onended = function() {
      entry.stopped = true;
      if (activeEntry === entry) {
        activeEntry = null;
      }
      stopEntryNow(entry);
    };

    trackStartCtxTime = now;
    phase = 'playing';
    source.start(now, 0);

    pruneCache(track);
    const preloadDelayMs = Math.max(0, (plan.fadeStartTime - PRELOAD_LEAD_SECONDS) * 1000);
    preloadTimer = setTimeout(function() {
      preloadTimer = null;
      if (!destroyed && token === playbackToken) {
        preloadUpcoming();
      }
    }, Math.round(preloadDelayMs));

    scheduleFadePhaseCheck(plan, token);
    scheduleAdvanceCheck(plan, token);
  }

  function recordHistory(track) {
    history.push(track);
    if (history.length > MAX_HISTORY_LENGTH) {
      history.shift();
    }
  }

  function playNextTrack(retireFadeSeconds) {
    if (destroyed || tracks.length === 0) {
      return null;
    }
    const audioCtx = ensureContext();
    if (!audioCtx) {
      return null;
    }

    playbackToken += 1;
    const token = playbackToken;
    clearScheduleTimers();
    retireActiveEntry(retireFadeSeconds);

    const next = bag.next();
    if (!next) {
      return null;
    }

    currentTrack = next;
    currentPlan = computeLoopPlan(next);
    currentBuffer = null;
    trackIndex = tracks.indexOf(next);
    elapsedOverride = null;
    pendingPlay = false;
    phase = 'loading';
    recordHistory(next);
    onTrackChange(next);

    fetchAndDecode(next).then(function(buffer) {
      if (destroyed || token !== playbackToken || !ctx) {
        return;
      }
      currentBuffer = buffer;
      currentPlan = computeLoopPlan(next, buffer.duration);
      pruneCache(next);
      if (phase === 'fading' || phase === 'transitioning') {
        return;
      }
      if (ctx.state === 'running') {
        beginBufferPlayback(next, buffer, token);
      } else {
        pendingPlay = true;
        phase = 'suspended';
        preloadUpcoming();
      }
    }).catch(function() {
      if (destroyed || token !== playbackToken) {
        return;
      }
      consecutiveFailures += 1;
      const delayMs = consecutiveFailures >= tracks.length
        ? ALL_FAILED_RETRY_DELAY_MS
        : ERROR_SKIP_DELAY_MS;
      phase = consecutiveFailures >= tracks.length ? 'error' : 'transitioning';
      retryTimer = setTimeout(function() {
        retryTimer = null;
        if (!destroyed && token === playbackToken) {
          if (consecutiveFailures >= tracks.length) {
            consecutiveFailures = 0;
          }
          playNextTrack(0);
        }
      }, delayMs);
    });

    return next;
  }

  function computeElapsedInTrack() {
    if (!currentTrack || !currentPlan) {
      return 0;
    }
    if (elapsedOverride !== null) {
      return elapsedOverride + Math.max(0, (Date.now() - fadeStartWallMs) / 1000);
    }
    if (ctx && activeEntry && (phase === 'playing' || phase === 'fading')) {
      return Math.max(0, ctx.currentTime - trackStartCtxTime);
    }
    return 0;
  }

  return {
    start: function() {
      if (destroyed || tracks.length === 0) {
        return;
      }
      const audioCtx = ensureContext();
      if (!audioCtx) {
        return;
      }
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume().catch(function() {
          // Autoplay blocked until user gesture; listeners call resume().
        });
      }
      if (started) {
        return;
      }
      started = true;
      playNextTrack(0);
    },

    resume: function() {
      if (destroyed) {
        return Promise.resolve();
      }
      const audioCtx = ensureContext();
      if (!audioCtx) {
        return Promise.resolve();
      }
      // Invoke resume() synchronously to preserve browser user-gesture tokens.
      let resumePromise = Promise.resolve();
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        resumePromise = audioCtx.resume().catch(function() {
          // Still blocked or interrupted; wait for the next gesture.
        });
      }
      if (!started && tracks.length > 0) {
        started = true;
        playNextTrack(0);
      }
      return resumePromise.then(function() {
        if (destroyed || !ctx) {
          return;
        }
        reportAudioState(ctx.state);
        if (ctx.state === 'running' && pendingPlay && currentTrack && currentBuffer) {
          beginBufferPlayback(currentTrack, currentBuffer, playbackToken);
        }
      });
    },

    setMuted: function(nextMuted) {
      muted = Boolean(nextMuted);
      applyMasterMute(false);
    },

    isMuted: function() {
      return muted;
    },

    getCurrentTrack: function() {
      return currentTrack;
    },

    getDebugState: function() {
      return {
        currentTrack: currentTrack,
        loopPlan: currentPlan,
        elapsedInTrack: computeElapsedInTrack(),
        phase: phase,
        muted: muted,
        audioState: ctx ? ctx.state : (destroyed ? 'closed' : 'suspended'),
        trackIndex: trackIndex,
        queueRemaining: bag.remaining(),
        history: history.slice(),
      };
    },

    skipToFade: function(overrideFadeSeconds) {
      if (destroyed || !started || !currentTrack) {
        return;
      }
      const plan = currentPlan || computeLoopPlan(currentTrack);
      const defaultFade = plan.fadeDuration > 0
        ? Math.min(SKIP_FADE_SECONDS, plan.fadeDuration)
        : 0.25;
      const fadeDur = typeof overrideFadeSeconds === 'number' && overrideFadeSeconds > 0
        ? Math.min(overrideFadeSeconds, Math.max(0.1, plan.fadeDuration || overrideFadeSeconds))
        : defaultFade;

      clearScheduleTimers();
      preloadUpcoming();
      pendingPlay = false;
      phase = 'fading';
      elapsedOverride = plan.fadeStartTime;
      fadeStartWallMs = Date.now();

      const token = playbackToken;
      if (ctx && ctx.state === 'running' && activeEntry) {
        const now = ctx.currentTime;
        const startGain = Math.max(SILENT_RAMP_FLOOR, activeEntry.gainNode.gain.value);
        activeEntry.gainNode.gain.cancelScheduledValues(now);
        activeEntry.gainNode.gain.setValueAtTime(startGain, now);
        activeEntry.gainNode.gain.linearRampToValueAtTime(SILENT_RAMP_FLOOR, now + fadeDur);
        activeEntry.gainNode.gain.setValueAtTime(0, now + fadeDur);
      }

      advanceTimer = setTimeout(function() {
        advanceTimer = null;
        if (!destroyed && token === playbackToken) {
          phase = 'transitioning';
          playNextTrack(0.03);
        }
      }, Math.round((fadeDur + SKIP_GAP_SECONDS) * 1000));
    },

    nextTrack: function() {
      if (destroyed || tracks.length === 0) {
        return null;
      }
      if (!started) {
        this.start();
        return currentTrack;
      }
      return playNextTrack(NEXT_STOP_FADE_SECONDS);
    },

    destroy: function() {
      if (destroyed) {
        return;
      }
      destroyed = true;
      pendingPlay = false;
      phase = 'destroyed';
      playbackToken += 1;
      clearScheduleTimers();

      abortControllers.forEach(function(controller) {
        try {
          controller.abort();
        } catch (err) {
          // Ignore abort failures on teardown.
        }
      });
      abortControllers.clear();

      stopEntryNow(activeEntry);
      activeEntry = null;
      retiringEntries.forEach(function(entry) {
        stopEntryNow(entry);
      });
      retiringEntries.clear();

      decodedCache.clear();
      inFlightLoads.clear();
      currentBuffer = null;

      if (ctx) {
        const closingCtx = ctx;
        ctx = null;
        masterGain = null;
        closingCtx.onstatechange = null;
        if (closingCtx.state !== 'closed' && typeof closingCtx.close === 'function') {
          closingCtx.close().catch(function() {
            // Ignore close errors during teardown.
          });
        }
      }
      reportAudioState('closed');
    },
  };
}
