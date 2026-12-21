// Escribe los datos legales de js/config.js donde haya data-titular.
document.querySelectorAll('[data-titular]').forEach(function (e) {
  var v = ((window.AD || {}).titular || {})[e.dataset.titular];
  if (v) e.textContent = v;
});
