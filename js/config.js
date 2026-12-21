// Rellena estos datos. Se aplican en toda la web.
window.AD = {
  whatsapp: "34689873735",   // con prefijo y sin espacios, p. ej. "34600111222"
  telefono: "+34 689 873 735",   // p. ej. "+34 600 111 222"
  email: "ademasdomos@gmail.com",      // p. ej. "hola@ademas.es"
  instagram: "https://www.instagram.com/ademas_domos/",  // URL completa
  youtube: "https://www.youtube.com/@ademasdomos",     // URL completa
  // Boletín (Brevo): formularios "Web ademas.es - Guía rápida" (español) y "Quick guide (EN)" (inglés)
  brevoForm: "https://747c43c1.sibforms.com/serve/MUIFAOMJSRhXvnO3oNvIuwvXeEyGnDs3qmAZb-C1qr-xRkB4jEk4byzY9RijFQnN98bY8k8LqC0PbmVQyV-NSWEplIIzGbonSprt7rF_-98mGE1VcQ2qXbffTSIdzbN8t-naylS5Uu4NxcSugr_iHA9iuX6DimKJ7cqmRaK5q0tj-_vLMAtbD6XmPNZwAA9HEnwyn8fTG3RvCiJLhQ==",
  brevoFormEn: "https://747c43c1.sibforms.com/serve/MUIFAEqRi9Oj_IDA30ONtFmN0Vlh-uaU8mfbz0Cs3yNk_GhoxT4m7sNOjIm7K-S29AGVm4zc-xkHPa8UVIiN5Rm5wvp2spaQrGwZlDQtMaFAR1eueH8D29RrqV1vpkNcRMUkSU8raLg101j7olNXVJTcTJq_AL0wauDQeQ9yZxbd524FvdOAdw4soyFCSTEvjmtNM5qaWXxkS3vn2A==",
  // Listas de espera (Brevo): cursos (presenciales y online) y planos
  brevoCursos: "https://747c43c1.sibforms.com/serve/MUIFAGQuwf2ac8X5qTTWK7ois_OqSgqsWUYkDL1A1E3YaQYSsTYEKB-k_w7k-SCGuVbIL-iEf-IEPcfGevqH5dhLL2axnDer6PAj7AP01vFLEgZ0oEzVXWc9H97A4Qoug32fKjCY0LNLkUT3kx1dN9STGCY537AfeYM2GYd1_pjJ7f0ou3Xia2JVNsZCmhWkdyjx9X0pt85CElGsIw==",
  brevoPlanos: "https://747c43c1.sibforms.com/serve/MUIFAMzcOLVpy9tfQFpBICNUfrTi4h1INe6KsJKds1C1ctvBaMElouUT2LuKowWPw3GUXiW4_N-2TEGATMLxpNADRv7HAsj_W1J4loezcvydJIjMppGszRY1_SGcFHu3ems3Kw3fMY23aZli6kM5_zyqFrGkruxaQ-oGwzbLO0ZXVJlz3Xhg5ke9fkFAG34lLWbYd43dw_Fj5a840g==",
  // Datos legales del titular. Se rellenan solos en aviso legal, privacidad y condiciones de venta.
  titular: { nombre: "", nif: "", domicilio: "" },
  // PAGOS: pega aquí los enlaces de pago de Stripe (https://buy.stripe.com/...).
  // Mientras un enlace esté vacío, el botón lleva a la lista de espera o a WhatsApp.
  // NUNCA pegues aquí claves de Stripe (sk_..., rk_...): este archivo es público.
  pagos: {
    // Un curso por línea, por ejemplo:
    // { fecha: "Del 5 al 7 de marzo de 2027", lugar: "Andalucía", enlace: "https://buy.stripe.com/..." },
    cursos: [],
    cursoOnline: "",
    // Conectores: precio con IVA, tal como lo verá el cliente. El botón solo aparece con precio Y enlace.
    conectores: [
      { nombre: "Kit 1V", precio: "", enlace: "" },   // p. ej. precio: "120 €"
      { nombre: "Kit 2V", precio: "", enlace: "" }
    ],
    planos: { 5: "", 6: "", 7: "", 8: "" },
    senalAnfitrion: ""
  }
};
