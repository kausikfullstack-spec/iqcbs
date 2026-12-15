(() => {
  const section = document.querySelector('.stories');
  const videos = [...section.querySelectorAll('video')];
  const meters = section.querySelectorAll('.stories-meter span');
  const counter = section.querySelector('strong');
  let active = 0;
  let playing = false;
  let previousOffset;
  const sound = section.querySelector('.stories-sound');
  const soundLabel = sound.querySelector('span');
  let mutedByChoice = false;

  function updateSound() {
    const video = videos[active];
    const audible = !video.muted && !video.paused;
    sound.classList.toggle('is-audible', audible);
    soundLabel.textContent = video.paused ? 'Play video' : audible ? 'Mute' : 'Enable sound';
  }

  async function playCurrent() {
    const video = videos[active];
    video.muted = mutedByChoice;
    try {
      await video.play();
    } catch (error) {
      if (!playing || video !== videos[active] || error.name === 'AbortError') return;
      if (error.name !== 'NotAllowedError') {
        console.warn('Testimonial playback failed', error);
        return;
      }
      video.muted = true;
      video.play().catch(updateSound);
    }
    sound.hidden = false;
    updateSound();
  }

  sound.addEventListener('click', () => {
    const video = videos[active];
    mutedByChoice = !video.paused && !video.muted;
    playing = true;
    playCurrent();
  });

  function updateVisibility() {
    const rect = section.getBoundingClientRect();
    const offset = rect.top + (rect.height - innerHeight) / 2;
    const crossedCenter = previousOffset * offset < 0;
    previousOffset = offset;
    const inView = Math.abs(offset) < innerHeight * 0.5;
    const centered = Math.abs(offset) <= innerHeight * 0.08 || crossedCenter;
    const shouldPlay = !document.hidden && inView && (playing || centered);
    if (playing === shouldPlay) return;
    playing = shouldPlay;
    if (playing) playCurrent();
    else {
      videos[active].pause();
      sound.hidden = true;
    }
  }

  videos.forEach((video, index) => {
    video.addEventListener('volumechange', updateSound);
    video.addEventListener('playing', updateSound);
    video.addEventListener('timeupdate', () => {
      if (video.duration) meters[index].style.setProperty('--progress', video.currentTime / video.duration);
    });
    video.addEventListener('ended', () => {
      video.hidden = true;
      active = (index + 1) % videos.length;
      if (active === 0) meters.forEach(meter => meter.style.setProperty('--progress', 0));
      const next = videos[active];
      next.currentTime = 0;
      next.hidden = false;
      counter.textContent = [active + 1, videos.length].map(n => String(n).padStart(2, '0')).join(' / ');
      if (playing) playCurrent();
    });
  });

  window.addEventListener('scroll', updateVisibility, { passive: true });
  window.addEventListener('resize', updateVisibility);
  window.addEventListener('load', updateVisibility);
  document.addEventListener('visibilitychange', updateVisibility);
  updateVisibility();
})();
