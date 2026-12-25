const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), c = window.AD;
const EN = document.documentElement.lang === 'en', t = (es, en) => EN ? en : es;
const menu = $('.menu'), nav = $('#nav');
const abrir = v => { menu.setAttribute('aria-expanded', v); nav.classList.toggle('abierto', v); };
menu.onclick = () => abrir(menu.getAttribute('aria-expanded') !== 'true');
nav.onclick = e => { if (e.target.closest('a')) { abrir(false); sub.setAttribute('aria-expanded', false); desp.classList.remove('abierto'); } };
const sub = $('.sub'), desp = $('.desplegable'), barra = $('.barra');
sub.onclick = () => { const v = sub.getAttribute('aria-expanded') !== 'true'; sub.setAttribute('aria-expanded', v); desp.classList.toggle('abierto', v); };
const fondo = () => barra.classList.toggle('solida', scrollY > 40 || nav.classList.contains('abierto'));
addEventListener('scroll', fondo, { passive: true }); menu.addEventListener('click', fondo); fondo();
$$('[data-modelo]').forEach(a => a.addEventListener('click', () => $('[name=Modelo], [name=Model]').value = a.dataset.modelo));
$$('[data-tipo]').forEach(a => a.addEventListener('click', () => $('[name=Tipo], [name=Type]').value = a.dataset.tipo));
$$('[data-dato]').forEach(e => { if (c[e.dataset.dato]) e.textContent = c[e.dataset.dato]; else e.closest('p').hidden = true; });
$$('[data-red]').forEach(a => { const u = c[a.dataset.red]; if (u) { a.href = u; if (a.textContent.includes('[TODO]')) a.textContent = a.textContent.replace(' [TODO]', ''); } else a.hidden = true; });
if (c.whatsapp) $('.wa').href = 'https://wa.me/' + c.whatsapp + '?text=' + encodeURIComponent(t('Hola, vengo de vuestra web ademas.es 😊', 'Hi, I found you on your website ademas.es 😊'));
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const texto = t('Hola, quiero un presupuesto.', 'Hi, I would like a quote.') + '\n' + [...new FormData(e.target)].map(([k, v]) => k + ': ' + v).join('\n');
  const wa = !e.submitter || e.submitter.value === 'wa';
  const destino = wa ? c.whatsapp : c.email;
  if (!destino) { $('#estado').textContent = t('El envío aún no está activado.', 'Sending is not set up yet.'); return; }
  const url = wa ? 'https://wa.me/' + destino + '?text=' + encodeURIComponent(texto)
    : 'mailto:' + destino + '?subject=' + encodeURIComponent(t('Presupuesto de domo', 'Dome quote')) + '&body=' + encodeURIComponent(texto);
  $('#estado').textContent = wa ? t('Abriendo WhatsApp. Pulsa enviar allí para que nos llegue.', 'Opening WhatsApp. Press send there so we receive it.') : t('Abriendo tu correo. Pulsa enviar allí para que nos llegue.', 'Opening your email. Press send there so we receive it.');
  location.href = url;
});
if ($('#ver-planos')) $('#ver-planos').onclick = () => $('#aviso-planos').textContent = t('Viene próximamente. Estamos preparando los planos.', 'Coming soon. We are preparing the plans.');
$$('#form-guia').forEach(fg => fg.addEventListener('submit', async e => {
  e.preventDefault();
  const est = fg.querySelector('[role=status]'), btn = fg.querySelector('button'), d = new FormData(fg);
  const en = d.get('idioma') === 'en', url = en ? c.brevoFormEn : c.brevoForm;
  if (!url) { est.textContent = t('La suscripción aún no está activada.', 'Sign-up is not active yet.'); return; }
  const datos = new FormData();
  datos.append('FIRSTNAME', d.get('nombre')); datos.append('EMAIL', d.get('email'));
  datos.append('email_address_check', ''); datos.append('locale', en ? 'en' : 'es'); datos.append('html_type', 'simple');
  btn.disabled = true; est.textContent = en ? 'Sending…' : 'Enviando…';
  try {
    let ok = false;
    try {
      const r = await fetch(url + '?isAjax=1', { method: 'POST', body: datos });
      const j = await r.json().catch(() => ({}));
      ok = r.ok && j.success !== false;
    } catch (_) {
      await fetch(url, { method: 'POST', body: datos, mode: 'no-cors' });
      ok = true;
    }
    if (!ok) throw new Error('brevo');
    fg.reset(); est.textContent = en ? 'Done! Check your inbox: we have just sent you the guide.' : '¡Listo! Revisa tu correo: te acabamos de enviar la guía.';
  } catch (err) { est.textContent = en ? 'Something went wrong. Please try again or message us on WhatsApp.' : 'No se ha podido enviar. Inténtalo de nuevo o escríbenos por WhatsApp.'; }
  btn.disabled = false;
}));
// Boletín de la portada: cada casilla marcada se envía a su lista de Brevo (data-lista = clave de config.js)
$$('[data-boletin]').forEach(fb => {
  const est = fb.querySelector('[role=status]'), btn = fb.querySelector('button'), nombre = fb.nombre, guia = fb.querySelector('[value=guia]');
  fb.querySelectorAll('[data-lista]').forEach(x => x.closest('label').hidden = !c[x.dataset.lista]);
  // El nombre solo lo usa el formulario de la guía
  const verNombre = () => nombre.hidden = !guia.checked;
  guia.addEventListener('change', verNombre); verNombre();
  const enviar = async (url, conNombre) => {
    const d = new FormData();
    if (conNombre) d.append('FIRSTNAME', nombre.value.trim());
    d.append('EMAIL', fb.email.value.trim()); d.append('email_address_check', ''); d.append('locale', t('es', 'en')); d.append('html_type', 'simple');
    let r;
    try { r = await fetch(url + '?isAjax=1', { method: 'POST', body: d }); }
    catch (_) { await fetch(url, { method: 'POST', body: d, mode: 'no-cors' }); return; }
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) throw new Error('brevo');
  };
  fb.addEventListener('submit', async e => {
    e.preventDefault();
    const marcadas = [...fb.querySelectorAll('[data-lista]:checked')], falta = (campo, msg) => { est.textContent = msg; campo.focus(); };
    if (!marcadas.length) return falta(fb.querySelector('[data-lista]'), t('Marca al menos una opción.', 'Tick at least one option.'));
    if (guia.checked && !nombre.value.trim()) return falta(nombre, t('Escribe tu nombre.', 'Enter your name.'));
    if (!fb.email.value.trim() || !fb.email.checkValidity()) return falta(fb.email, t('Escribe un correo válido.', 'Enter a valid email.'));
    if (!fb.acepto.checked) return falta(fb.acepto, t('Acepta la política de privacidad para continuar.', 'Accept the privacy policy to continue.'));
    const conGuia = guia.checked;
    btn.disabled = true; est.textContent = t('Enviando…', 'Sending…');
    try {
      await Promise.all(marcadas.map(x => enviar(c[x.dataset.lista], x === guia)));
      fb.reset(); verNombre();
      est.textContent = conGuia ? t('¡Listo! Revisa tu correo: te acabamos de enviar la guía.', 'Done! Check your inbox: we have just sent you the guide.') : t('¡Listo! Ya estás en la lista.', 'Done! You are on the list.');
    } catch (_) { est.textContent = t('No se ha podido enviar. Inténtalo de nuevo o escríbenos por WhatsApp.', 'Something went wrong. Please try again or message us on WhatsApp.'); }
    btn.disabled = false;
  });
});
