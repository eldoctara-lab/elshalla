/* الاسم في مكان واحد بس — غيّره هنا (أو شغّل rename.sh) */
window.APP_NAME = 'ناولني';
(function () {
  function apply() {
    document.title = window.APP_NAME;
    var h = document.getElementById('appName');
    if (h) h.textContent = window.APP_NAME;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply);
  else apply();
})();
