// Small WebAudio blips for plant, water, harvest and the end of a day. The
// garden plays fine with no sound at all: every call is guarded, so a browser
// without audio (or a headless screenshot run) never breaks the game.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null || muted) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function blip(frequency, seconds, type, gainValue) {
    const audio = ensure();
    if (audio === null) return;
    try {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(gainValue, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + seconds);
    } catch {
      // Sound is decoration; a failure here must never stop the game.
    }
  }

  return {
    plant() { blip(520, 0.12, 'sine', 0.08); },
    water() { blip(300, 0.25, 'sine', 0.06); blip(420, 0.18, 'sine', 0.04); },
    harvest() { blip(660, 0.1, 'triangle', 0.08); blip(880, 0.16, 'triangle', 0.08); },
    day() { blip(392, 0.2, 'sine', 0.06); blip(523, 0.3, 'sine', 0.06); },
    wilt() { blip(180, 0.3, 'sawtooth', 0.04); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
