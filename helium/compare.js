// vanssay.net/helium: two real video files in one frame, with a line to drag between them.
(function () {
  var box = document.getElementById('cmp');
  if (!box) return;
  var videos = box.querySelectorAll('video'), original = videos[0], helium = videos[1];
  var slider = box.querySelector('input'), button = document.querySelector('.cmp-play'), tag = document.getElementById('cmp-tag');
  var START = 2.2; // the moment shown by the posters, so pressing play doesn't jump
  var started = false, wanted = false;
  var resume = false; // play again when the clip comes back into view

  slider.addEventListener('input', function () { box.style.setProperty('--x', slider.value + '%'); });

  function show(playing) {
    button.classList.toggle('on', playing);
    button.querySelector('span').textContent = playing ? 'Pause' : 'Play';
  }
  // The two files are lined up only when they start and when they loop. Never correct one while it plays:
  // Safari stutters on every change of speed or position, and only the corrected side would look laggy.
  function both() {
    original.play().catch(pause);
    helium.play().catch(function () {});
  }
  function moving(v) {
    return new Promise(function (done) {
      if (!v.paused && v.readyState > 2) return done();
      v.addEventListener('playing', done, { once: true });
    });
  }
  var run = 0;
  function play() {
    wanted = true;
    var mine = ++run, first = !started;
    if (first) { started = true; original.currentTime = helium.currentTime = START; }
    show(true);
    both();
    if (!first) return;
    // On a first play one file can arrive well before the other.
    Promise.all([moving(original), moving(helium)]).then(function () {
      if (mine !== run || Math.abs(original.currentTime - helium.currentTime) < 0.08) return;
      original.currentTime = helium.currentTime = START;
      both();
    });
  }
  function pause() {
    wanted = false; run++;
    original.pause(); helium.pause();
    if (started) helium.currentTime = original.currentTime; // the same frame on both sides
    show(false);
  }
  button.addEventListener('click', function () { wanted ? pause() : play(); resume = wanted; });

  original.addEventListener('ended', function () {
    original.currentTime = helium.currentTime = 0;
    if (wanted) both();
  });

  // Desktop or phone file on the right-hand side.
  var options = document.querySelectorAll('.seg button');
  options.forEach(function (option) {
    option.addEventListener('click', function () {
      if (option.getAttribute('aria-pressed') === 'true') return;
      options.forEach(function (o) { o.setAttribute('aria-pressed', String(o === option)); });
      tag.textContent = 'Helium, ' + option.dataset.size;
      var file = '/helium/media/clip-' + option.dataset.v;
      helium.poster = file + '.webp';
      helium.src = file + '.mp4';
      if (!started) return;
      helium.addEventListener('loadedmetadata', function () {
        helium.currentTime = original.currentTime;
        if (wanted) helium.play().catch(function () {});
      }, { once: true });
      helium.load();
    });
  });

  // Plays by itself on larger screens only: on a phone, or with data saving or reduced motion on, nothing downloads until you press play.
  var saving = navigator.connection && navigator.connection.saveData;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window)) return;
  resume = !saving && !still && matchMedia('(min-width: 821px)').matches;
  new IntersectionObserver(function (entries) {
    var seen = entries[0].isIntersecting;
    if (!seen && wanted) pause();
    else if (seen && !wanted && resume) play();
  }, { threshold: 0.35 }).observe(box);
})();
