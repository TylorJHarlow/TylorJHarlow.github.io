// Two voices go in, three recordings come out. One site follows the attended voice.

// Settings
const speed = 45;               // pixels per second
const brain = -120;             // where the voices reach the brain
const start = 240;              // where the recordings begin
const lines = [-90, -20, 90];   // baselines: two sites in Heschl's gyrus, one in STG
const hold  = 8;                // seconds until attention moves on by itself

const get   = id => document.getElementById(id);
const picks = [get('pick0'), get('pick1')];
const sites = document.querySelectorAll('#sites circle');

let playing  = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let byItself = true;
let now = 0, last = 0;

// History of attention: when it changed, and to which voice
const turns = [{ at: -99, voice: 0 }, { at: -7, voice: 1 }, { at: -2.5, voice: 0 }];

// Loudness of a made-up voice at time t, 0 to 1
function voice(k, t) {
  const s = Math.sin(7.6 * t + 2 * k) + 0.7 * Math.sin(4.7 * t + 5 * k) + 0.6 * Math.sin(1.7 * t + k);
  return Math.log(1 + Math.exp(4 * s)) / 9.2;
}

// Response of a site at time t: which voice it follows, and how strongly
function response(site, t) {
  if (site < 2) return [site, voice(site, t - 0.2)];

  const turn = turns.findLast(d => d.at <= t);
  const mix  = Math.min(1, (t - turn.at) / 0.6);
  return [turn.voice, mix * voice(turn.voice, t - 0.2) + (1 - mix) * voice(1 - turn.voice, t - 0.2)];
}

function draw() {
  // Voices: bars that move right and pass behind the brain
  for (const k of [0, 1]) {
    let d = '';
    for (let i = Math.floor(8 * now); ; i++) {
      const x = brain - (i / 8 - now) * speed;
      if (x < -600) break;
      const h = 2 + 36 * voice(k, i / 8);
      d += `M${x.toFixed(1)} ${(k ? 50 : -50) - h}v${2 * h}`;
    }
    get('in' + k).setAttribute('d', d);
  }

  // Recordings: lines that leave the electrode, in the colour of the voice they follow
  const d = ['', ''];
  lines.forEach((y, site) => {
    let was;
    for (let x = start; x <= 600; x += 3) {
      const t = now - (x - start) / speed;
      const [k, r] = response(site, t);
      const noise = Math.sin(13 * t + site) * Math.sin(17 * t + 2 * site);
      const high = Math.min(1, (x - start) / 30) * (45 * r + 2 * noise);
      d[k] += `${k === was ? 'L' : 'M'}${x} ${(y - high).toFixed(1)}`;
      was = k;
    }
  });
  get('out0').setAttribute('d', d[0]);
  get('out1').setAttribute('d', d[1]);

  // Sites grow with their response
  sites.forEach((dot, site) => {
    const [k, r] = response(site, now);
    dot.setAttribute('class', k ? 'red' : 'blue');
    dot.setAttribute('r', 1.5 + 1.8 * r);
  });
}

// Turn attention to voice k
function attend(k) {
  if (k !== turns.at(-1).voice) turns.push({ at: now, voice: k });
  if (!playing) now += 4;
  picks.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  get('voices').dataset.attended = k;
  draw();
}

// Let time run
function loop(ms) {
  if (playing) {
    now += Math.min(0.05, (ms - last) / 1000);
    if (byItself && now - turns.at(-1).at > hold) attend(1 - turns.at(-1).voice);
    draw();
  }
  last = ms;
  requestAnimationFrame(loop);
}

// Buttons
picks.forEach((b, k) => b.onclick = () => { byItself = false; attend(k); });
get('pause').onclick = () => { playing = !playing; get('pause').textContent = playing ? 'Pause' : 'Play'; };
get('pause').textContent = playing ? 'Pause' : 'Play';

draw();
requestAnimationFrame(loop);
