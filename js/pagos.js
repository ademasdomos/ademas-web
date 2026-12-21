// Pinta los botones de comprar.html con los enlaces de Stripe de js/config.js.
(function () {
  var c = window.AD || {}, p = c.pagos || {}, planos = p.planos || {};
  // Solo se aceptan enlaces de pago de Stripe
  function ok(u) { return /^https:\/\/buy\.stripe\.com\//.test(u || ''); }
  function wa(t) { return 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(t); }
  function boton(caja, texto, url, claro, nota) {
    var a = document.createElement('a');
    a.className = 'btn' + (claro ? ' claro' : ''); a.href = url; a.textContent = texto;
    if (nota) { var s = document.createElement('small'); s.textContent = nota; a.appendChild(s); }
    caja.appendChild(a);
  }
  function caja(n) { return document.querySelector('[data-pago="' + n + '"]'); }

  var x = caja('cursos'), cursos = (p.cursos || []).filter(function (k) { return ok(k.enlace); });
  cursos.forEach(function (k) { boton(x, 'Reservar plaza', k.enlace, false, k.fecha + ' · ' + k.lugar); });
  if (!cursos.length) boton(x, 'Avísame de las próximas fechas', 'curso.html', true);

  x = caja('cursoOnline');
  if (ok(p.cursoOnline)) boton(x, 'Comprar curso online', p.cursoOnline);
  else boton(x, 'Avísame cuando salga', 'curso.html', true);

  x = caja('conectores');
  (p.conectores || []).forEach(function (k) { if (k.precio && ok(k.enlace)) boton(x, 'Comprar ' + k.nombre + ' · ' + k.precio, k.enlace); });
  if (!x.children.length) boton(x, 'Avísame por WhatsApp', wa('Hola, me interesan los conectores DOMESTAR. ¿Me avisáis cuando estén disponibles?'), true);

  x = caja('planos');
  [5, 6, 7, 8].forEach(function (m) { if (ok(planos[m])) boton(x, 'Comprar planos ' + m + ' m', planos[m]); });
  if (!x.children.length) boton(x, 'Avísame cuando salgan', 'lista-planos.html', true);

  x = caja('senal');
  if (ok(p.senalAnfitrion)) boton(x, 'Pagar la señal', p.senalAnfitrion);
  else boton(x, 'Escríbenos por WhatsApp', wa('Hola, quiero reservar fecha para un curso en mi terreno.'), true);
})();
