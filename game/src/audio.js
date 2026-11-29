// Tumbleworks — every sound is synthesized with WebAudio, so the game
// ships no audio files: thuds when parts land, pops when they are placed,
// and a little chime when a challenge is completed.

/** The sound board: muted until the player first interacts with the page. */
export function createAudio() {
  return { context: null, muted: false, lastThudAt: 0 };
}

/** Create the AudioContext on the first user gesture; browsers require it. */
export function unlockAudio(audio) {
  if (audio.context) return;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    audio.context = new Ctor();
  } catch {
    audio.context = null;
  }
}

/** A short filtered-noise thud, quieter for softer landings. */
export function playThud(audio, strength) {
  if (!audio.context || audio.muted) return;
  const now = audio.context.currentTime;
  if (now - audio.lastThudAt < 0.07) return;
  audio.lastThudAt = now;
  const duration = 0.12;
  const buffer = audio.context.createBuffer(1, audio.context.sampleRate * duration, audio.context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  const source = audio.context.createBufferSource();
  source.buffer = buffer;
  const filter = audio.context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = audio.context.createGain();
  gain.gain.value = Math.min(0.5, 0.08 + strength * 0.0006);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(audio.context.destination);
  source.start();
}

/** A short sine blip, for placing a part or flipping a switch. */
export function playPop(audio, frequency = 520) {
  if (!audio.context || audio.muted) return;
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.18, audio.context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.context.currentTime + 0.12);
  oscillator.connect(gain);
  gain.connect(audio.context.destination);
  oscillator.start();
  oscillator.stop(audio.context.currentTime + 0.13);
}

/** A rising three-note chime for a completed challenge. */
export function playChime(audio) {
  if (!audio.context || audio.muted) return;
  [523, 659, 784].forEach((frequency, index) => {
    window.setTimeout(() => playPop(audio, frequency), index * 110);
  });
}
