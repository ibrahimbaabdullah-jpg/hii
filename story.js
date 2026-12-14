/* The five states share one coordinate system, so the bridge always meets both uprights. */
const track = document.querySelector('.story');
const stage = track.querySelector('.stage');
const art = track.querySelector('.sculpture');
const assembly = art.querySelector('.assembly');
const signature = art.querySelector('.signature');
const shade = art.querySelector('.shade');
const pieces = [...art.querySelectorAll('.piece')];
const captions = [...track.querySelectorAll('.caption')];
const steps = [...track.querySelectorAll('.steps button')];
const skip = track.querySelector('a.bypass');
const replay = track.querySelector('.replay');
const next = track.querySelector('.advance');
const nextLabel = next.querySelector('span:last-child');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const arabic = document.documentElement.lang === 'ar';
const last = steps.length - 1;
const labels = {
  scroll: nextLabel.textContent,
  next: arabic ? 'المرحلة التالية' : 'Next stage',
  end: arabic ? 'عن المبادرة' : 'About HI&I'
};
const clamp = value => Math.max(0, Math.min(1, value));
const ease = value => value * value * (3 - 2 * value);
const direction = document.dir === 'rtl' ? -1 : 1;
let pinned = false;
let start = 0;
let interval = 1;
let current = -1;
let frame = 0;
let settle = 0;
let target = 0;
let lastTime = 0;
let pose = [];

// Keep the three parts in sync, including when a reader moves directly from 1 to 5.
function poseFor(value) {
  const base = Math.floor(value);
  const phase = ease(clamp((value - base - .24) / .52));
  return steps.map((_, index) => index === base ? 1 - phase : index === base + 1 ? phase : 0);
}

function render(weights) {
  const [, left, right, bridge, complete] = weights;
  const active = weights.indexOf(Math.max(...weights));

  // An idle pose between transitions gives each caption time to be read.
  if (active !== current) {
    current = active;
    pieces[1].classList.toggle('muted', active === 1 || active === 2);
    skip.hidden = active === last;
    replay.hidden = active !== last;
    steps.forEach((button, i) => {
      if (i === active) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
      captions[i].setAttribute('aria-hidden', String(i !== active));
    });
    nextLabel.textContent = active === last ? labels.end : (pinned ? labels.scroll : labels.next);
    next.setAttribute('aria-label', pinned && active !== last ? labels.scroll + ' — ' + labels.next : nextLabel.textContent);
  }
  weights.forEach((weight, i) => {
    steps[i].style.setProperty('--weight', weight);
  });

  const spread = left + right + bridge;
  const poses = [
    [-5 * spread, -3 * left + 1.5 * right, 1 + left * .065, 1 - .83 * (right + bridge)],
    [0, 0, 1 + .19 * bridge, 1 - .85 * (left + right)],
    [5 * spread, -3 * right + 1.5 * left, 1 + right * .065, 1 - .83 * (left + bridge)]
  ];
  pieces.forEach((piece, i) => {
    const [x, y, scale, opacity] = poses[i];
    piece.style.transform = 'translate3d(' + x + '%, ' + y + '%, 0) scale(' + scale + ')';
    piece.style.opacity = opacity;
  });
  assembly.style.transform = 'scale(' + (1 - .22 * complete) + ')';
  assembly.style.opacity = 1 - ease(clamp((complete - .32) / .56));
  signature.style.opacity = ease(clamp((complete - .42) / .58));
  signature.style.transform = 'translateY(' + (1 - complete) * 12 + '%) scale(' + (.92 + .08 * complete) + ')';
  shade.style.opacity = (1 - complete) * (1 - .52 * spread);
}

function tick(now) {
  const elapsed = Math.max(0, Math.min(65, now - lastTime));
  lastTime = now;
  const damping = 1 - Math.exp(-elapsed / 85);
  const goal = poseFor(target);
  let moving = false;
  pose = pose.map((weight,i) => {
    const diff = goal[i] - weight;
    if (Math.abs(diff) < .001) return goal[i];
    moving = true;
    return weight + diff * damping;
  });
  render(pose);
  frame = moving ? requestAnimationFrame(tick) : 0;
}

function moveTo(value) {
  if (value === target) return;
  target = value;
  if (!frame) {
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

function readScroll() {
  if (!pinned) return;
  const value = Math.min(last, Math.max(0, (scrollY - start) / interval));
  clearTimeout(settle);
  moveTo(value);
  // Finish a partial reveal when scrolling pauses. Never move the reader's scroll position.
  if (value > 0 && value < last) {
    settle = setTimeout(() => moveTo(Math.round(value)), 135);
  }
}

function selectStage(index) {
  clearTimeout(settle);
  if (pinned) window.scrollTo({top: start + interval * index, behavior:'instant'});
  if (motion.matches) {
    target = index;
    pose = poseFor(index);
    render(pose);
  } else moveTo(index);
}

steps.forEach((button, index) => {
  button.addEventListener('click', () => selectStage(index));
  button.addEventListener('keydown', event => {
    const keys = {ArrowLeft: index - direction, ArrowRight: index + direction, Home: 0, End: last};
    if (!Object.hasOwn(keys, event.key)) return;
    event.preventDefault();
    const destination = Math.min(last, Math.max(0, keys[event.key]));
    steps[destination].focus({preventScroll:true});
    selectStage(destination);
  });
});

function skipStory(event) {
  event.preventDefault();
  const section = document.getElementById('about');
  history.pushState(null, '', '#about');
  section.tabIndex = -1;
  section.focus({preventScroll:true});
  section.scrollIntoView({behavior:'instant'});
  syncLanguageLink();
}
skip.addEventListener('click', skipStory);
replay.addEventListener('click', () => {
  next.focus({preventScroll: true});
  selectStage(0);
});
next.addEventListener('click', event => {
  if (current === last) skipStory(event);
  else selectStage(current + 1);
});

/* Paint the fine strands only when the scene changes size, never while scrolling. */
function drawField(width, height) {
  const canvas = stage.querySelector('canvas');
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const pen = canvas.getContext('2d');
  if (!pen) return;
  pen.scale(ratio,ratio);
  const compact = matchMedia('(max-width: 720px), (max-aspect-ratio: 4/5)').matches;
  const fade = pen.createLinearGradient(0,0,width,0);
  fade.addColorStop(0, 'rgba(104,150,186,.15)');
  fade.addColorStop(.21, 'rgba(104,150,186,.02)');
  fade.addColorStop(.43, 'rgba(104,150,186,.06)');
  fade.addColorStop(1, 'rgba(104,150,186,.34)');
  const count = compact ? 40 : 68;
  for (let i=0; i<count; i++) {
    const f = i / (count - 1);
    pen.beginPath();
    if (compact) {
      pen.moveTo(0,height*(.32+f*.18));
      pen.bezierCurveTo(width*.4,height*(.51+f*.21),width*.75,height*(.59-f*.14),width,height*(.38-f*.1));
    } else {
      pen.moveTo(0,height*(.79+f*.13));
      pen.bezierCurveTo(width*.35,height*(.98-f*.42),width*.49,height*(.39+f*.54),width*.7,height*(.56+f*.12));
      pen.bezierCurveTo(width*.86,height*(.69-f*.27),width*.94,height*(.79-f*.56),width,height*(.35-f*.3));
    }
    pen.lineWidth = .8;
    pen.strokeStyle = fade;
    pen.stroke();
  }
}

function measure() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  const header = document.querySelector('.top').offsetHeight;
  const width = stage.offsetWidth;
  const height = stage.offsetHeight;
  pinned = !motion.matches && height + header <= window.innerHeight + 2;
  track.classList.toggle('pinned', pinned);
  start = track.getBoundingClientRect().top + scrollY - header;
  interval = Math.max(1,(track.offsetHeight - height - 1) / 4.32);
  const restored = pinned ? Math.min(last,Math.max(0,(scrollY - start) / interval)) : Math.max(0,current);
  clearTimeout(settle);
  target = Math.round(restored);
  pose = poseFor(target);
  current = -1;
  render(pose);
  drawField(width,height);
}

track.classList.add('enhanced');
measure();
new ResizeObserver(measure).observe(stage);
motion.addEventListener('change', measure);
window.addEventListener('scroll',readScroll,{passive:true});
window.addEventListener('pageshow',measure);
