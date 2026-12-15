(() => {
  const section = document.querySelector('.stories');
  const videos = [...section.querySelectorAll('video')];
  const meters = section.querySelectorAll('.stories-meter span');
  const counter = section.querySelector('strong');
  let active = 0;
  let playing = false;
  let previousOffset;

  function playCurrent() {
    const video = videos[active];
    video.muted = true;
    video.play().catch(error => {
      if (error.name !== 'AbortError') console.warn('Testimonial playback failed', error);
    });
  }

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
    else videos[active].pause();
  }

  videos.forEach((video, index) => {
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
