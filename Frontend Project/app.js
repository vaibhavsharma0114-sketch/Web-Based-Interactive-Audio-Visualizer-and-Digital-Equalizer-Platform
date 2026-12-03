
// AUDIOPULSE STUDIO: MAIN JAVASCRIPT LOGIC



// SECTION 1: GRAB HTML ELEMENTS

const audioPlayer = document.getElementById('audio-player');
const sampleSongsSelect = document.getElementById('sample-songs');
const audioFileInput = document.getElementById('audio-file');
const coverFileInput = document.getElementById('cover-file');
const albumArt = document.getElementById('album-art');
const trackTitle = document.getElementById('current-track-name');

const playPauseBtn = document.getElementById('play-pause-btn');
const seekBar = document.getElementById('seek-bar');
const currentTimeDisplay = document.getElementById('current-time');
const durationTimeDisplay = document.getElementById('duration-time');

const bassInput = document.getElementById('bass');
const midInput = document.getElementById('mid');
const trebleInput = document.getElementById('treble');
const bassVal = document.getElementById('bass-val');
const midVal = document.getElementById('mid-val');
const trebleVal = document.getElementById('treble-val');

const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');



// SECTION 2: LOADING SONGS & COVER PHOTOS

sampleSongsSelect.addEventListener('change', function() {
  if (sampleSongsSelect.value) {
    audioPlayer.src = sampleSongsSelect.value;
    trackTitle.innerText = sampleSongsSelect.options[sampleSongsSelect.selectedIndex].text;
    playAudio();
  }
});

audioFileInput.addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (file) {
    audioPlayer.src = URL.createObjectURL(file);
    trackTitle.innerText = file.name;
    playAudio();
  }
});

coverFileInput.addEventListener('change', function(e) {
  const file = e.target.files[0];
  if (file) {
    albumArt.src = URL.createObjectURL(file);
  }
});



// SECTION 3: PLAYBACK CONTROLS & TIME DISPLAY

playPauseBtn.addEventListener('click', function() {
  if (audioPlayer.paused) {
    playAudio();
  } else {
    audioPlayer.pause();
    playPauseBtn.innerText = '▶';
  }
});

function playAudio() {
  if (!audioPlayer.src) return;
  
  initWebAudio();

  // Wake up browser audio context if suspended
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  
  audioPlayer.play();
  playPauseBtn.innerText = '⏸';
}

document.getElementById('rewind-btn').addEventListener('click', function() {
  audioPlayer.currentTime = Math.max(0, audioPlayer.currentTime - 10);
});

document.getElementById('forward-btn').addEventListener('click', function() {
  audioPlayer.currentTime = Math.min(audioPlayer.duration, audioPlayer.currentTime + 10);
});

audioPlayer.addEventListener('timeupdate', function() {
  if (audioPlayer.duration) {
    seekBar.value = (audioPlayer.currentTime / audioPlayer.duration) * 100;
    currentTimeDisplay.innerText = formatTime(audioPlayer.currentTime);
    durationTimeDisplay.innerText = formatTime(audioPlayer.duration);
  }
});

seekBar.addEventListener('input', function() {
  if (audioPlayer.duration) {
    audioPlayer.currentTime = (seekBar.value / 100) * audioPlayer.duration;
  }
});

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return mins + ':' + (secs < 10 ? '0' : '') + secs;
}



// SECTION 4: WEB AUDIO API & EQUALIZER FILTERS

let audioCtx = null;
let source = null;
let analyser = null;
let bassFilter = null;
let midFilter = null;
let trebleFilter = null;

function initWebAudio() {
  if (audioCtx) return;

  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  source = audioCtx.createMediaElementSource(audioPlayer);

  bassFilter = audioCtx.createBiquadFilter();
  bassFilter.type = 'lowshelf';
  bassFilter.frequency.value = 250;

  midFilter = audioCtx.createBiquadFilter();
  midFilter.type = 'peaking';
  midFilter.frequency.value = 1000;

  trebleFilter = audioCtx.createBiquadFilter();
  trebleFilter.type = 'highshelf';
  trebleFilter.frequency.value = 4000;

  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 64;

  source.connect(bassFilter);
  bassFilter.connect(midFilter);
  midFilter.connect(trebleFilter);
  trebleFilter.connect(analyser);
  analyser.connect(audioCtx.destination);

  drawVisualizer();
}

bassInput.addEventListener('input', function() {
  bassVal.innerText = bassInput.value + ' dB';
  if (bassFilter) bassFilter.gain.value = bassInput.value;
});

midInput.addEventListener('input', function() {
  midVal.innerText = midInput.value + ' dB';
  if (midFilter) midFilter.gain.value = midInput.value;
});

trebleInput.addEventListener('input', function() {
  trebleVal.innerText = trebleInput.value + ' dB';
  if (trebleFilter) trebleFilter.gain.value = trebleInput.value;
});

function setPreset(bass, mid, treble) {
  bassInput.value = bass;
  midInput.value = mid;
  trebleInput.value = treble;

  bassVal.innerText = bass + ' dB';
  midVal.innerText = mid + ' dB';
  trebleVal.innerText = treble + ' dB';

  if (bassFilter) bassFilter.gain.value = bass;
  if (midFilter) midFilter.gain.value = mid;
  if (trebleFilter) trebleFilter.gain.value = treble;
}

document.getElementById('btn-flat').addEventListener('click', function() { setPreset(0, 0, 0); });
document.getElementById('btn-bass').addEventListener('click', function() { setPreset(10, 0, -2); });
document.getElementById('btn-rock').addEventListener('click', function() { setPreset(6, -2, 8); });
document.getElementById('btn-pop').addEventListener('click', function() { setPreset(-2, 6, 4); });



// SECTION 5: CANVAS VISUALIZER (SPECTRUM ANIMATION)

function drawVisualizer() {
  requestAnimationFrame(drawVisualizer);

  if (!analyser) return;

  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);
  analyser.getByteFrequencyData(dataArray);

  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const barWidth = canvas.width / bufferLength;
  let x = 0;

  for (let i = 0; i < bufferLength; i++) {
    const barHeight = (dataArray[i] / 255) * canvas.height;

    ctx.fillStyle = '#f9b17a';
    ctx.fillRect(x, canvas.height - barHeight, barWidth - 3, barHeight);

    x += barWidth;
  }
}