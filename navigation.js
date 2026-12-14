const menu = document.querySelector('.mobile');
if (menu) {
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  const language = document.querySelector('.lang');
  if (['#identity', '#about'].includes(location.hash)) language.hash = location.hash;
  window.addEventListener('hashchange', () => {
    language.hash = ['#identity', '#about'].includes(location.hash) ? location.hash : '';
  });
}
