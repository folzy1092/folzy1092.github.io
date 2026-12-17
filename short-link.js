(() => {
  const aliases = new Set(['1', 'hi', '228', 'z', 'github', '7', 'rus']);
  const code = location.pathname.split('/').filter(Boolean)[0] || '';

  if (!aliases.has(code)) {
    document.title = '404';
    document.body.textContent = 'Not found';
    return;
  }

  const visit = {
    domain: location.hostname,
    language: navigator.language || '',
    screen: typeof screen !== 'undefined' ? screen.width + 'x' + screen.height : '',
    referrer: document.referrer || '',
  };

  // Analytics must not block a short link. keepalive lets the request finish
  // after navigation, and a failed/unavailable Worker does not strand visitors.
  try {
    fetch('https://folzy-visit-notify.denisvasilev817.workers.dev/' + encodeURIComponent(code), {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(visit),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {
    // Navigation still works if the browser makes fetch unavailable.
  }
  location.replace('/');
})();
