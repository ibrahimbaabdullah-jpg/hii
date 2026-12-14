const navigation = document.getElementById('navigation');
const toggle = document.querySelector('.menu-toggle');
const language = document.querySelector('.lang');
const compact = matchMedia('(max-width: 1080px)');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => {
  const open = !navigation.classList.contains('open');
  setMenu(open);
  if (open) navigation.querySelector('a').focus({preventScroll: true});
});

document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});

document.addEventListener('focusin', event => {
  if (!navigation.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
});

compact.addEventListener('change', () => setMenu(false));

const story = document.querySelector('.story');
const links = [...navigation.querySelectorAll('a')];
const destinations = links
  .filter(link => link.hash && story)
  .map(link => ({ link, section: document.querySelector(link.hash) }));

function syncLanguageLink() {
  const fragment = location.hash.slice(1);
  language.hash = document.getElementById(fragment) ? fragment : '';
}
syncLanguageLink();
window.addEventListener('hashchange', syncLanguageLink);

if (story) {
  const homeLinks = [links[0], ...document.querySelectorAll('a.brand')];
  homeLinks.forEach(link => link.addEventListener('click', event => {
    if (event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (location.hash) {
      history.pushState(null, '', location.pathname + location.search);
      syncLanguageLink();
    }
    window.scrollTo({top: 0, behavior: 'instant'});
    const main = document.querySelector('main');
    main.tabIndex = -1;
    main.focus({preventScroll:true});
  }));
  let current = links[0];
  const setActive = link => {
    if (current === link) return;
    current.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'location');
    current = link;
  };
  function updateActive() {
    const threshold = innerHeight * .45;
    let link = links[0];
    for (const dest of destinations) {
      if (dest.section.getBoundingClientRect().top <= threshold) link = dest.link;
    }
    if (location.hash === '#about' && link.hash === '#focus' &&
        destinations[0].section.getBoundingClientRect().top > -60) link = destinations[0].link;
    setActive(link);
  }
  const observer = new IntersectionObserver(updateActive, {rootMargin: '0px 0px -55% 0px'});
  window.addEventListener('hashchange', updateActive);
  window.addEventListener('scrollend', updateActive);
  window.addEventListener('pageshow',updateActive);
  destinations.forEach(({section}) => observer.observe(section));
}
