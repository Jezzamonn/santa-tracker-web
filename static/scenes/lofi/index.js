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

import api from '../../src/scene/api.js';
import {createPlaylistPlayer} from './js/playlist.js';
import {mountLofiScene} from './js/visuals.js';

const TITLE_FADE_MS = 220;
const AUDIO_STATES = {
  running: true,
  suspended: true,
  closed: true,
  interrupted: true,
};
const GESTURE_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'click'];
const GESTURE_OPTIONS = {capture: true, passive: true};

const stageEl = document.getElementById('stage');
const bannerEl = document.getElementById('song-banner');
const titleEl = document.getElementById('song-title');

const moduleUrl = new URL(import.meta.url, window.location.href);
const sceneBaseUrl = new URL('./', moduleUrl).href;
const audioBaseUrl = new URL('../../audio/', moduleUrl).href;
stageEl.dataset.assetBase = sceneBaseUrl;

const inFrame = Boolean(window.parent && window.parent !== window);
const reducedMotionQuery = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

let muted = false;
let started = false;
let audioState = 'suspended';
let destroyed = false;
let notifiedUnlock = false;
let currentTrackRef = null;
let displayedTitle = '';
let titleTimer = 0;
let titleRaf = 0;
let player = null;

const visuals = mountLofiScene(stageEl);

function syncVisualPlaying() {
  if (!destroyed && visuals && typeof visuals.setPlaying === 'function') {
    visuals.setPlaying(!muted && audioState === 'running');
  }
}

function syncAudioStateFromPlayer() {
  if (!player || typeof player.getDebugState !== 'function') {
    return;
  }
  const debug = player.getDebugState();
  if (debug && typeof debug.audioState === 'string') {
    audioState = debug.audioState;
  }
}

function setSongTitle(rawTitle) {
  const nextTitle = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  if (nextTitle === displayedTitle) {
    return;
  }

  window.clearTimeout(titleTimer);
  window.cancelAnimationFrame(titleRaf);
  displayedTitle = nextTitle;

  const fadeMs = reducedMotionQuery && reducedMotionQuery.matches ? 0 : TITLE_FADE_MS;

  if (!nextTitle) {
    titleEl.classList.remove('is-switching');
    titleEl.classList.remove('is-entering');
    titleEl.classList.add('is-empty');
    bannerEl.classList.add('is-empty');
    titleTimer = window.setTimeout(() => {
      if (!destroyed && !displayedTitle) {
        titleEl.textContent = '';
      }
    }, fadeMs);
    return;
  }

  if (!titleEl.textContent || fadeMs === 0) {
    titleEl.textContent = nextTitle;
    titleEl.classList.remove('is-switching');
    titleEl.classList.remove('is-entering');
    titleRaf = window.requestAnimationFrame(() => {
      if (!destroyed && displayedTitle === nextTitle) {
        titleEl.classList.remove('is-empty');
        bannerEl.classList.remove('is-empty');
      }
    });
    return;
  }

  titleEl.classList.remove('is-entering');
  titleEl.classList.add('is-switching');
  titleTimer = window.setTimeout(() => {
    if (destroyed || displayedTitle !== nextTitle) {
      return;
    }
    titleEl.textContent = nextTitle;
    titleEl.classList.remove('is-empty');
    bannerEl.classList.remove('is-empty');
    titleEl.classList.remove('is-switching');
    titleEl.classList.add('is-entering');
    titleRaf = window.requestAnimationFrame(() => {
      titleRaf = window.requestAnimationFrame(() => {
        if (!destroyed && displayedTitle === nextTitle) {
          titleEl.classList.remove('is-entering');
        }
      });
    });
  }, fadeMs);
}

function handleTrackChange(track) {
  if (destroyed) {
    return;
  }
  const title = track && typeof track.title === 'string' ? track.title : '';
  setSongTitle(title);
  if (track !== currentTrackRef) {
    currentTrackRef = track || null;
    if (visuals && typeof visuals.setTrack === 'function') {
      visuals.setTrack(currentTrackRef);
    }
  }
}

function handleStateChange(state) {
  if (destroyed) {
    return;
  }
  if (typeof state === 'string' && AUDIO_STATES[state]) {
    audioState = state;
  } else if (state && typeof state.audioState === 'string') {
    audioState = state.audioState;
  } else {
    syncAudioStateFromPlayer();
  }
  syncVisualPlaying();
}

player = createPlaylistPlayer({
  audioBaseUrl,
  onTrackChange: handleTrackChange,
  onStateChange: handleStateChange,
});

api.addEventListener('muted', () => {
  if (destroyed) {
    return;
  }
  muted = true;
  player.setMuted(true);
  syncVisualPlaying();
});

api.addEventListener('unmuted', () => {
  if (destroyed) {
    return;
  }
  muted = false;
  player.setMuted(false);
  if (started) {
    Promise.resolve(player.resume()).then(() => {
      if (destroyed) {
        return;
      }
      syncAudioStateFromPlayer();
      syncVisualPlaying();
    }).catch(() => {});
  }
  syncVisualPlaying();
});

function handleUserGesture(ev) {
  if (destroyed || !started) {
    return;
  }
  const isTrusted = Boolean(ev && ev.isTrusted);
  const shouldNotifyUnlock = inFrame && muted && isTrusted && !notifiedUnlock;
  if (audioState === 'running' && !shouldNotifyUnlock) {
    return;
  }
  Promise.resolve(player.resume()).then(() => {
    if (destroyed) {
      return;
    }
    syncAudioStateFromPlayer();
    if (audioState === 'running' && inFrame && muted && isTrusted && !notifiedUnlock) {
      notifiedUnlock = true;
      api.audioUnlocked();
    }
    syncVisualPlaying();
  }).catch(() => {});
}

GESTURE_EVENTS.forEach((eventName) => {
  window.addEventListener(eventName, handleUserGesture, GESTURE_OPTIONS);
});

function destroy() {
  if (destroyed) {
    return;
  }
  destroyed = true;
  window.clearTimeout(titleTimer);
  window.cancelAnimationFrame(titleRaf);
  GESTURE_EVENTS.forEach((eventName) => {
    window.removeEventListener(eventName, handleUserGesture, GESTURE_OPTIONS);
  });
  window.removeEventListener('pagehide', destroy);
  if (player && typeof player.destroy === 'function') {
    player.destroy();
  }
  if (visuals && typeof visuals.destroy === 'function') {
    visuals.destroy();
  }
}

window.addEventListener('pagehide', destroy);

window.__lofiDebug = {
  getState: () => player.getDebugState(),
  skipToFade: () => player.skipToFade(),
  nextTrack: () => player.nextTrack(),
};

api.config({
  pause: false,
  sound: [],
});

api.ready(async () => {
  if (destroyed) {
    return;
  }
  started = true;
  player.setMuted(muted);
  syncVisualPlaying();
  await player.start();
  if (destroyed) {
    return;
  }
  if (player.isMuted() !== muted) {
    player.setMuted(muted);
  }
  syncAudioStateFromPlayer();
  const current = player.getCurrentTrack();
  if (current) {
    handleTrackChange(current);
  }
  syncVisualPlaying();
});
