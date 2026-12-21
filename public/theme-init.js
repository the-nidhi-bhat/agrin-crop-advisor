(function () {
  try {
    var stored = localStorage.getItem('agrin_theme');
    var dark =
      stored === 'dark' ||
      (stored !== 'light' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      document.querySelector('meta[name="theme-color"]').setAttribute('content', '#0d120e');
    }
  } catch {
    // Theme preference is optional when browser storage is unavailable.
  }
})();
