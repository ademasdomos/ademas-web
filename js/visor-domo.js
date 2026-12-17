/* Visor 3D del domo + descarga del modelo (.dae para SketchUp, .obj) */
var EN = document.documentElement.lang === 'en'; // textos en inglés en en/calculator.html
(function () {
  var visor = document.getElementById('visor'), aviso = document.getElementById('visor-aviso');
  var PROF = 0.068, GRUESO = 0.032; // listón: ancho hacia dentro del domo × grosor (se cambian desde el formulario)
  var ALTO_PERSONA = 1.75;

  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
  var mul = function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var unit = function (a) { var n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };

  // ---------- Geometría ----------
  // 3V: Kruschke, 7/12 de esfera, base alineada (105 triángulos, los mismos que la lista de corte).
  // 4V: icosaedro subdividido, media esfera (160 triángulos).
  function icosaedro() {
    var s5 = Math.sqrt(5), base = [[0, 0, 1]];
    for (var i = 0; i < 5; i++) { var a = i * 2 * Math.PI / 5; base.push([2 / s5 * Math.cos(a), 2 / s5 * Math.sin(a), 1 / s5]); }
    for (i = 0; i < 5; i++) { a = i * 2 * Math.PI / 5 + Math.PI / 5; base.push([2 / s5 * Math.cos(a), 2 / s5 * Math.sin(a), -1 / s5]); }
    base.push([0, 0, -1]);
    var U = function (i) { return 1 + (i % 5); }, L = function (i) { return 6 + (i % 5); }, F = [];
    for (i = 0; i < 5; i++) { F.push([0, U(i), U(i + 1)]); F.push([U(i), L(i), U(i + 1)]); F.push([U(i + 1), L(i), L(i + 1)]); F.push([11, L(i + 1), L(i)]); }
    return { base: base, F: F };
  }
  function normal1(p) { var n = Math.hypot(p[0], p[1], p[2]); return [p[0] / n, p[1] / n, p[2] / n]; }
  function malla() {
    var verts = [], mapa = {};
    return {
      verts: verts,
      vid: function (p) {
        var q = normal1(p), k = q.map(function (x) { return x.toFixed(5); }).join(',');
        if (!(k in mapa)) { mapa[k] = verts.length; verts.push(q); }
        return mapa[k];
      }
    };
  }
  function domoUnitario(v) {
    var ico = icosaedro(), base = ico.base, m = malla(), tris = [];
    ico.F.forEach(function (f) {
      var A = base[f[0]], B = base[f[1]], C = base[f[2]], P = [];
      for (var i = 0; i <= v; i++) { P[i] = []; for (var j = 0; j <= v - i; j++) P[i][j] = m.vid([0, 1, 2].map(function (d) { return A[d] + (B[d] - A[d]) * i / v + (C[d] - A[d]) * j / v; })); }
      for (i = 0; i < v; i++) for (j = 0; j < v - i; j++) { tris.push([P[i][j], P[i + 1][j], P[i][j + 1]]); if (j < v - i - 1) tris.push([P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]); }
    });
    var verts = m.verts, dentro = verts.map(function (p) { return p[2] >= -1e-3; });
    tris = tris.filter(function (t) { return dentro[t[0]] && dentro[t[1]] && dentro[t[2]]; });
    return { verts: verts, tris: tris, zBase: 0 };
  }
  // Kruschke 3V: los nudos de cada arista del icosaedro se colocan a la cuerda D (0,329706 del radio) de
  // cada vértice; el centro de cada cara va a su centroide. Así salen las cuerdas de Acidome y la base plana.
  var CUERDAS_3V = { a: 0.441056346, b: 0.421488788, c: 0.382290193, d: 0.32970647 };
  function domoKruschke3V() {
    var ico = icosaedro(), base = ico.base, m = malla(), tris = [];
    var fi = 2 * Math.asin(CUERDAS_3V.d / 2);
    function slerp(a, b, t) {
      var om = Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]), s = Math.sin(om);
      return [0, 1, 2].map(function (d) { return Math.sin(om - t) / s * a[d] + Math.sin(t) / s * b[d]; });
    }
    ico.F.forEach(function (f) {
      var A = base[f[0]], B = base[f[1]], C = base[f[2]], P = {};
      P['300'] = m.vid(A); P['030'] = m.vid(B); P['003'] = m.vid(C);
      P['210'] = m.vid(slerp(A, B, fi)); P['120'] = m.vid(slerp(B, A, fi));
      P['021'] = m.vid(slerp(B, C, fi)); P['012'] = m.vid(slerp(C, B, fi));
      P['102'] = m.vid(slerp(C, A, fi)); P['201'] = m.vid(slerp(A, C, fi));
      P['111'] = m.vid([A[0] + B[0] + C[0], A[1] + B[1] + C[1], A[2] + B[2] + C[2]]);
      var k = function (i, j, l) { return P['' + i + j + l]; };
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3 - i; j++) {
        var l = 2 - i - j;
        tris.push([k(i + 1, j, l), k(i, j + 1, l), k(i, j, l + 1)]);
        if (l > 0) tris.push([k(i + 1, j + 1, l - 1), k(i, j + 1, l), k(i + 1, j, l)]);
      }
    });
    var verts = m.verts, dentro = verts.map(function (p) { return p[2] >= -0.2; });
    tris = tris.filter(function (t) { return dentro[t[0]] && dentro[t[1]] && dentro[t[2]]; });
    var zc = Math.min.apply(null, tris.map(function (t) { return Math.min(verts[t[0]][2], verts[t[1]][2], verts[t[2]][2]); }));
    // Letra de cada listón, como en la lista de corte. Cada triángulo, visto desde fuera y en sentido horario
    // desde su base: base, primer lado, segundo lado.
    var clase = function (L) { var mejor = 'a', e = 9; for (var c in CUERDAS_3V) { var x = Math.abs(CUERDAS_3V[c] - L); if (x < e) { e = x; mejor = c; } } return mejor; };
    var LETRAS = { c_d: ['G', 'I', 'H'], c_b: ['F', 'D', 'E'], a_b: ['A', 'C', 'B'] };
    var letras = tris.map(function (t) {
      var p = t.map(function (i) { return verts[i]; });
      var n = cross(sub(p[1], p[0]), sub(p[2], p[0])), cen = add(add(p[0], p[1]), p[2]);
      var cw = dot(n, cen) > 0 ? [t[0], t[2], t[1]] : t.slice(); // sentido horario visto desde fuera
      var cl = [0, 1, 2].map(function (q) { var a = verts[cw[q]], b = verts[cw[(q + 1) % 3]]; return clase(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); });
      var b0 = [0, 1, 2].filter(function (q) { return cl[q] !== cl[(q + 1) % 3] && cl[q] !== cl[(q + 2) % 3]; })[0];
      var nombres = LETRAS[cl[b0] + '_' + cl[(b0 + 1) % 3]], res = {};
      [0, 1, 2].forEach(function (q) {
        var a = cw[(b0 + q) % 3], b = cw[(b0 + q + 1) % 3];
        res[Math.min(a, b) + '-' + Math.max(a, b)] = nombres[q];
      });
      return res;
    });
    return { verts: verts, tris: tris, zBase: zc, letras: letras };
  }
  var DOMOS = { '3V': domoKruschke3V(), '4V': domoUnitario(4) }, FREC = '3V', U1 = DOMOS[FREC];


  // Cada triángulo es un marco de 3 listones en molinete (sistema GoodKarma). La cara lateral de cada listón
  // queda en el plano que pasa por la arista y el centro del domo, así encaja con el triángulo vecino.
  // Devuelve una lista de triángulos; cada uno con 3 listones de 8 vértices (coordenadas Z arriba, metros, suelo en z = 0).
  function construir(R) {
    var V = U1.verts.map(function (p) { return [p[0] * R, p[1] * R, (p[2] - U1.zBase) * R]; });
    var O = [0, 0, -U1.zBase * R]; // centro de la esfera
    return U1.tris.map(function (t0, ti) {
      var P0 = t0.map(function (i) { return V[i]; });
      // Orden horario visto desde fuera (giro de la unión GoodKarma)
      var nT = cross(sub(P0[1], P0[0]), sub(P0[2], P0[0])), cT = mul(add(add(P0[0], P0[1]), P0[2]), 1 / 3);
      var t = dot(nT, sub(cT, O)) > 0 ? [t0[0], t0[2], t0[1]] : t0.slice();
      var P = t.map(function (i) { return V[i]; });
      var planos = [0, 1, 2].map(function (k) { // plano radial de la arista P[k]–P[k+1], normal hacia el interior del triángulo
        var a = P[k], b = P[(k + 1) % 3], c = P[(k + 2) % 3];
        var m = unit(cross(sub(a, O), sub(b, O)));
        if (dot(m, sub(c, a)) < 0) m = mul(m, -1);
        return m;
      });
      return [0, 1, 2].map(function (k) {
        var a = P[k], b = P[(k + 1) % 3], m = planos[k], e = unit(sub(b, a));
        var mid = mul(add(a, b), 0.5), u = unit(cross(m, e));
        if (dot(u, sub(O, mid)) < 0) u = mul(u, -1);
        var offs = [[0, 0, 0], mul(m, GRUESO), add(mul(m, GRUESO), mul(u, PROF)), mul(u, PROF)];
        // Unión GoodKarma en molinete: en el nudo A el listón topa contra la cara interior del listón anterior;
        // en el nudo B sigue de largo hasta el plano exterior del listón siguiente. Mismos largos que la lista de corte.
        var mA = planos[(k + 2) % 3], mB = planos[(k + 1) % 3];
        var pts = [];
        offs.forEach(function (o) { var s0 = (GRUESO - dot(o, mA)) / dot(e, mA); pts.push(add(add(a, o), mul(e, s0))); });
        offs.forEach(function (o) { var s1 = -dot(o, mB) / dot(e, mB); pts.push(add(add(b, o), mul(e, s1))); });
        if (U1.letras) { var ia = t[k], ib = t[(k + 1) % 3]; pts.letra = U1.letras[ti][Math.min(ia, ib) + '-' + Math.max(ia, ib)]; }
        pts.centro = O;
        return pts;
      });
    });
  }
  // Caras de un listón (índices 0–3 extremo A, 4–7 extremo B), orientadas hacia fuera
  var CARAS = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  function carasOrientadas(pts) {
    var c = [0, 0, 0]; pts.forEach(function (p) { c = add(c, mul(p, 1 / 8)); });
    return CARAS.map(function (f) {
      var n = cross(sub(pts[f[1]], pts[f[0]]), sub(pts[f[2]], pts[f[0]]));
      return dot(n, sub(pts[f[0]], c)) < 0 ? f.slice().reverse() : f;
    });
  }

  // ---------- Descargas ----------
  var D = 6, modelo = construir(3);
  function nombre(ext) { return (EN ? 'geodesic-dome-' : 'domo-geodesico-') + FREC.toLowerCase() + '-' + (EN ? String(D) : String(D).replace('.', ',')) + 'm.' + ext; }
  function bajar(texto, archivo, tipo) {
    var url = URL.createObjectURL(new Blob([texto], { type: tipo }));
    var a = document.createElement('a'); a.href = url; a.download = archivo; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }
  var f4 = function (x) { return x.toFixed(4); };
  function obj() {
    var s = ['# Domo geodésico ' + FREC + ' GoodKarma · Ø ' + D + ' m · listón ' + Math.round(PROF * 1000) + ' × ' + Math.round(GRUESO * 1000) + ' mm · Ademas Domos (ademas.es)', '# Unidades: metros. Eje Y hacia arriba.', 'o domo_' + D + 'm'], n = 1;
    modelo.forEach(function (tri, i) {
      s.push('g triangulo_' + String(i + 1).padStart(3, '0'));
      tri.forEach(function (pts) {
        pts.forEach(function (p) { s.push('v ' + f4(p[0]) + ' ' + f4(p[2]) + ' ' + f4(-p[1])); });
        carasOrientadas(pts).forEach(function (f) { s.push('f ' + f.map(function (k) { return n + k; }).join(' ')); });
        n += 8;
      });
    });
    return s.join('\n') + '\n';
  }
  function dae() {
    var geos = [], nodos = [];
    modelo.forEach(function (tri, i) {
      var id = 't' + (i + 1), pos = [], idx = [], vc = [];
      tri.forEach(function (pts, j) {
        pts.forEach(function (p) { pos.push(f4(p[0]), f4(p[1]), f4(p[2])); });
        carasOrientadas(pts).forEach(function (f) { vc.push(4); f.forEach(function (k) { idx.push(j * 8 + k); }); });
      });
      geos.push('<geometry id="' + id + '-g" name="triangulo_' + (i + 1) + '"><mesh><source id="' + id + '-p"><float_array id="' + id + '-a" count="' + pos.length + '">' + pos.join(' ') +
        '</float_array><technique_common><accessor source="#' + id + '-a" count="' + pos.length / 3 + '" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>' +
        '<vertices id="' + id + '-v"><input semantic="POSITION" source="#' + id + '-p"/></vertices><polylist material="madera" count="' + vc.length + '"><input semantic="VERTEX" source="#' + id + '-v" offset="0"/><vcount>' + vc.join(' ') + '</vcount><p>' + idx.join(' ') + '</p></polylist></mesh></geometry>');
      nodos.push('<node id="n' + (i + 1) + '" name="triangulo_' + String(i + 1).padStart(3, '0') + '"><instance_geometry url="#' + id + '-g"><bind_material><technique_common><instance_material symbol="madera" target="#madera-m"/></technique_common></bind_material></instance_geometry></node>');
    });
    return '<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><author>Ademas Domos</author><authoring_tool>ademas.es calculadora</authoring_tool></contributor><created>' + new Date().toISOString() + '</created><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset>' +
      '<library_effects><effect id="madera-e"><profile_COMMON><technique sid="c"><lambert><diffuse><color>0.82 0.66 0.45 1</color></diffuse></lambert></technique></profile_COMMON></effect></library_effects>' +
      '<library_materials><material id="madera-m" name="madera"><instance_effect url="#madera-e"/></material></library_materials>' +
      '<library_geometries>' + geos.join('') + '</library_geometries><library_visual_scenes><visual_scene id="escena" name="domo_' + D + 'm"><node id="domo" name="domo_' + D + 'm">' + nodos.join('') + '</node></visual_scene></library_visual_scenes><scene><instance_visual_scene url="#escena"/></scene></COLLADA>\n';
  }
  document.getElementById('bajar-dae').addEventListener('click', function () { bajar(dae(), nombre('dae'), 'model/vnd.collada+xml'); });
  document.getElementById('bajar-obj').addEventListener('click', function () { bajar(obj(), nombre('obj'), 'text/plain'); });

  // ---------- Visor 3D ----------
  var THREE = window.THREE, renderer;
  if (THREE && THREE.OrbitControls) {
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { renderer = null; }
  }
  if (!renderer) { aviso.hidden = false; aviso.textContent = EN ? 'Your browser cannot show the 3D model, but the download still works.' : 'Tu navegador no puede mostrar el modelo 3D, pero la descarga funciona igual.'; }

  var escena, camara, controles, grupoDomo, persona, H = 3.56;
  if (renderer) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeef0ea);
    visor.insertBefore(renderer.domElement, visor.firstChild);
    escena = new THREE.Scene();
    escena.fog = new THREE.Fog(0xeef0ea, 25, 60);
    camara = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
    controles = new THREE.OrbitControls(camara, renderer.domElement);
    controles.enableDamping = true; controles.dampingFactor = 0.08;
    controles.maxPolarAngle = Math.PI * 0.495; controles.minDistance = 0.4; controles.maxDistance = 40;
    controles.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; controles.autoRotateSpeed = 0.8;
    controles.addEventListener('start', function () { controles.autoRotate = false; });

    escena.add(new THREE.HemisphereLight(0xffffff, 0xb9a98c, 0.75));
    var sol = new THREE.DirectionalLight(0xffffff, 0.75); sol.position.set(6, 12, 8); escena.add(sol);

    var suelo = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshLambertMaterial({ color: 0xe2dac8 }));
    suelo.rotation.x = -Math.PI / 2; suelo.position.y = -0.002; escena.add(suelo);
    var rejilla = new THREE.GridHelper(40, 40, 0xcfc5b0, 0xd7cfbc); rejilla.position.y = 0.001; escena.add(rejilla); // cuadros de 1 m

    // Klaus (1,75 m) con la camiseta amarilla de Ademas Domos, bailando junto al domo
    persona = new THREE.Group();
    var M = function (c) { return new THREE.MeshLambertMaterial({ color: c }); };
    var piel = M(0xd9a47c), amarillo = M(0xf2c230), vaquero = M(0x2f4a6d), zapas = M(0xf4f1ea), suela = M(0x3a3a3a);
    // Logo en el pecho (fondo transparente, va encima de la camiseta)
    var lienzo = document.createElement('canvas'); lienzo.width = 256; lienzo.height = 256;
    var cx = lienzo.getContext('2d');
    cx.strokeStyle = '#17291f'; cx.lineWidth = 7; cx.beginPath(); cx.arc(128, 100, 46, Math.PI, 0); cx.lineTo(82, 100); cx.stroke(); // domo
    cx.beginPath(); cx.moveTo(98, 100); cx.lineTo(113, 62); cx.lineTo(128, 100); cx.lineTo(143, 62); cx.lineTo(158, 100); cx.moveTo(113, 62); cx.lineTo(143, 62); cx.stroke();
    cx.fillStyle = '#17291f'; cx.textAlign = 'center'; cx.font = 'bold 50px sans-serif'; cx.fillText('ADEMAS', 128, 160); cx.font = 'bold 40px sans-serif'; cx.fillText('DOMOS', 128, 202);
    var tex = new THREE.CanvasTexture(lienzo); tex.anisotropy = 4;
    var matLogo = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    function nodo(x, y, z, padre) { var g = new THREE.Group(); g.position.set(x, y, z); padre.add(g); return g; }
    function malla(geo, mat, padre, x, y, z, sx, sy, sz) { var m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (sx) m.scale.set(sx, sy, sz); padre.add(m); return m; }
    function bola(r, mat, padre, x, y, z, sx, sy, sz) { return malla(new THREE.SphereGeometry(r, 20, 14), mat, padre, x, y, z, sx, sy, sz); }
    // Tramo redondeado que cuelga de su articulación: cilindro con un poco de cintura
    function tramo(largo, r1, r2, mat, padre) { return malla(new THREE.CylinderGeometry(r1, r2, largo, 20), mat, padre, 0, -largo / 2, 0); }
    var cuerpo = nodo(0, 0, 0, persona), cadera = nodo(0, 0.94, 0, cuerpo);
    bola(1, vaquero, cadera, 0, -0.01, 0, 0.19, 0.11, 0.12); // pelvis
    var tronco = nodo(0, 0.04, 0, cadera);
    var PROF_TRONCO = 0.6;
    malla(new THREE.CylinderGeometry(0.2, 0.165, 0.5, 28), amarillo, tronco, 0, 0.26, 0, 1, 1, PROF_TRONCO); // camiseta
    bola(1, amarillo, tronco, 0, 0.5, 0, 0.2, 0.07, 0.2 * PROF_TRONCO); // hombros redondeados
    malla(new THREE.CylinderGeometry(0.203, 0.18, 0.3, 20, 1, true, -0.62, 1.24), matLogo, tronco, 0, 0.3, 0, 1, 1, PROF_TRONCO); // logo curvado
    malla(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 16), piel, tronco, 0, 0.56, 0); // cuello
    // Cabeza estilo South Park: la cara recortada de la foto de Klaus, plana y siempre mirando a la cámara
    var cabeza = nodo(0, 0.6, 0, tronco);
    var matCara = new THREE.SpriteMaterial({ color: 0xffffff, transparent: true, alphaTest: 0.1 });
    new THREE.TextureLoader().load(window.CARA_KLAUS || 'img/klaus-cara.png', function (t) { matCara.map = t; matCara.needsUpdate = true; });
    var cara = new THREE.Sprite(matCara); cara.scale.set(0.33, 0.52, 1); cara.position.y = 0.21; cabeza.add(cara);
    var brazos = [-1, 1].map(function (l) {
      var hombro = nodo(0.205 * l, 0.47, 0, tronco);
      bola(0.068, amarillo, hombro);
      tramo(0.15, 0.066, 0.058, amarillo, hombro); // manga corta
      var brazo = nodo(0, -0.13, 0, hombro);
      tramo(0.17, 0.045, 0.039, piel, brazo);
      var codo = nodo(0, -0.17, 0, brazo);
      bola(0.04, piel, codo);
      tramo(0.25, 0.039, 0.031, piel, codo);
      bola(1, piel, codo, 0, -0.29, 0, 0.042, 0.06, 0.03); // mano
      return { hombro: hombro, codo: codo, l: l };
    });
    var piernas = [-1, 1].map(function (l) {
      var muslo = nodo(0.095 * l, 0.94, 0, cuerpo);
      bola(0.085, vaquero, muslo);
      tramo(0.45, 0.085, 0.064, vaquero, muslo);
      var rodilla = nodo(0, -0.45, 0, muslo);
      bola(0.065, vaquero, rodilla);
      tramo(0.42, 0.063, 0.05, vaquero, rodilla);
      var tobillo = nodo(0, -0.42, 0, rodilla);
      bola(1, zapas, tobillo, 0, -0.035, 0.045, 0.062, 0.045, 0.14); // zapatilla
      malla(new THREE.CylinderGeometry(1, 1, 1, 20), suela, tobillo, 0, -0.07, 0.045, 0.064, 0.016, 0.142); // suela
      return { muslo: muslo, rodilla: rodilla, tobillo: tobillo, l: l };
    });
    var bailar = !matchMedia('(prefers-reduced-motion: reduce)').matches, reloj = new THREE.Clock();
    // Pasos tipo "C-walk shuffle": punta y talón que giran hacia dentro y fuera, rebote y brazos sueltos
    window.animarPersona = function () {
      if (!bailar || !persona.visible) return;
      var t = reloj.getElapsedTime() * 2 * Math.PI * 1.1, rebote = Math.abs(Math.sin(t));
      cuerpo.position.y = -0.05 * (1 - rebote);
      cuerpo.position.x = 0.07 * Math.sin(t / 2);
      cadera.rotation.y = 0.25 * Math.sin(t / 2); cadera.rotation.z = 0.06 * Math.sin(t);
      tronco.rotation.x = 0.12; tronco.rotation.y = -0.15 * Math.sin(t / 2);
      cara.position.y = 0.21 + 0.02 * rebote; matCara.rotation = 0.12 * Math.sin(t / 2); // la cara se balancea como un recorte de papel
      piernas.forEach(function (p) {
        var f = Math.sin(t / 2 + (p.l > 0 ? 0 : Math.PI)), alza = Math.max(0, f);
        p.muslo.rotation.x = -0.5 * alza - 0.1;
        p.muslo.rotation.z = 0.12 * p.l * Math.sin(t);
        p.rodilla.rotation.x = 0.9 * alza + 0.25 * (1 - rebote);
        p.tobillo.rotation.x = -0.4 * alza + 0.15;
        p.muslo.rotation.y = 0.55 * Math.sin(t + p.l) * p.l; // punta hacia dentro y hacia fuera
      });
      brazos.forEach(function (b) {
        var f = Math.sin(t / 2 + (b.l > 0 ? Math.PI : 0));
        b.hombro.rotation.x = -0.7 * f - 0.2; b.hombro.rotation.z = (0.35 + 0.15 * rebote) * b.l;
        b.codo.rotation.x = -1.1 - 0.4 * rebote;
      });
    };
    if (!bailar) { brazos.forEach(function (b) { b.hombro.rotation.z = 0.12 * b.l; }); }
    escena.add(persona);

    var matMadera = new THREE.MeshLambertMaterial({ vertexColors: true });
    var matLineas = new THREE.LineBasicMaterial({ color: 0x5a3c20, transparent: true, opacity: 0.55 });
  }

  // Colores de cada listón: los mismos que en la lista de corte (window.COLORES_LISTON, en calculadora.html)
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  function dibujar(R) {
    if (!renderer) return;
    if (grupoDomo) { escena.remove(grupoDomo); grupoDomo.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
    var pos = [], col = [], lin = [];
    modelo.forEach(function (tri, i) {
      var tono = 0.9 + 0.1 * ((i * 37) % 7) / 6; // cada triángulo con un tono un poco distinto
      tri.forEach(function (pts) {
        var Q = pts.map(function (p) { return [p[0], p[2], -p[1]]; });
        var cc = pts.letra && window.COLORES_LISTON && window.COLORES_LISTON[pts.letra] ? rgb(window.COLORES_LISTON[pts.letra]) : [0.84 * tono, 0.66 * tono, 0.44 * tono];
        carasOrientadas(pts).forEach(function (f) {
          [[f[0], f[1], f[2]], [f[0], f[2], f[3]]].forEach(function (t) { t.forEach(function (k) { pos.push(Q[k][0], Q[k][1], Q[k][2]); col.push(cc[0], cc[1], cc[2]); }); });
        });
        [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(function (l) { lin.push(Q[l[0]][0], Q[l[0]][1], Q[l[0]][2], Q[l[1]][0], Q[l[1]][1], Q[l[1]][2]); });
      });
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    var gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lin, 3));
    grupoDomo = new THREE.Group();
    grupoDomo.add(new THREE.Mesh(g, matMadera), new THREE.LineSegments(gl, matLineas));
    escena.add(grupoDomo);
    dibujarLetras(R);
    persona.position.set(R + 1.2, 0, 0.8); persona.rotation.y = 0.5;
  }

  // Letras de los listones (A, B, C…) como en la lista de corte; se encienden y apagan con el botón «Letras»
  var texturas = {}, grupoLetras = null, verLetras = false;
  function textura(L) {
    if (texturas[L]) return texturas[L];
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var x = c.getContext('2d');
    x.beginPath(); x.arc(64, 64, 58, 0, 2 * Math.PI); x.fillStyle = '#fffffff0'; x.fill();
    x.lineWidth = 14; x.strokeStyle = (window.COLORES_LISTON && window.COLORES_LISTON[L]) || '#1f3b2d'; x.stroke();
    x.fillStyle = '#1f3b2d'; x.font = '700 78px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L, 64, 68);
    texturas[L] = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false });
    return texturas[L];
  }
  function dibujarLetras(R) {
    if (grupoLetras) { escena.remove(grupoLetras); grupoLetras = null; }
    var hay = !!U1.letras, b = document.getElementById('ver-letras');
    if (b) b.hidden = !hay;
    if (!hay) return;
    grupoLetras = new THREE.Group();
    var tam = Math.max(0.12, R * 0.045);
    modelo.forEach(function (tri) {
      tri.forEach(function (pts) {
        if (!pts.letra) return;
        var c = [0, 0, 0]; for (var i = 0; i < 8; i++) c = add(c, mul(pts[i], 1 / 8));
        var r = unit(sub(c, pts.centro)), hacia = unit(sub(pts[1], pts[0])); // hacia el interior de su triángulo
        var q = add(add(c, mul(r, PROF / 2 + 0.04)), mul(hacia, tam * 0.55));
        var sp = new THREE.Sprite(textura(pts.letra));
        sp.position.set(q[0], q[2], -q[1]); sp.scale.set(tam, tam, 1);
        grupoLetras.add(sp);
      });
    });
    grupoLetras.visible = verLetras;
    escena.add(grupoLetras);
  }

  function vistaInicial() {
    if (!renderer) return;
    var R = D / 2, dist = Math.max(D * 1.55, 7) * Math.max(1, 1.25 / camara.aspect);
    controles.target.set(R * 0.35, H * 0.38, 0);
    camara.position.set(R * 0.35 + dist * 0.62, H * 0.38 + dist * 0.38, dist * 0.7);
    controles.update();
  }
  function zoom(f) {
    var v = camara.position.clone().sub(controles.target).multiplyScalar(f);
    var l = Math.min(Math.max(v.length(), controles.minDistance), controles.maxDistance);
    camara.position.copy(controles.target).add(v.setLength(l)); controles.autoRotate = false;
  }

  // Lo llama la calculadora cada vez que cambian el modelo, el diámetro o la madera
  window.actualizarDomo = function (frec, diam, ancho, grosor) {
    if (!DOMOS[frec] || !(diam >= 3 && diam <= 12)) return;
    if (ancho > 0) PROF = ancho / 1000;
    if (grosor > 0) GRUESO = grosor / 1000;
    var escala = diam / D; D = diam; FREC = frec; U1 = DOMOS[frec];
    var R = D / 2; H = R * (1 - U1.zBase);
    modelo = construir(R);
    document.getElementById('visor-cifras').textContent = EN ? FREC + ' dome · Ø ' + D.toLocaleString('en-GB') + ' m · height ' + H.toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' m · person 1.75 m' : 'Domo ' + FREC + ' · Ø ' + D.toLocaleString('es-ES') + ' m · altura ' + H.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' m · persona 1,75 m';
    document.getElementById('n-triangulos').textContent = U1.tris.length;
    if (!renderer) return;
    dibujar(R);
    if (!camara.userData.lista) { vistaInicial(); camara.userData.lista = true; }
    else if (escala !== 1) { // mantener el encuadre al cambiar de tamaño
      var t0 = controles.target.clone();
      controles.target.multiplyScalar(escala);
      camara.position.sub(t0).multiplyScalar(escala).add(controles.target);
    }
  };

  if (renderer) {
    document.getElementById('zoom-mas').onclick = function () { zoom(0.75); };
    document.getElementById('zoom-menos').onclick = function () { zoom(1.33); };
    document.getElementById('vista-inicial').onclick = vistaInicial;
    var bPersona = document.getElementById('ver-persona');
    bPersona.onclick = function () { persona.visible = !persona.visible; bPersona.setAttribute('aria-pressed', String(persona.visible)); };
    var bLetras = document.getElementById('ver-letras');
    if (bLetras) bLetras.onclick = function () {
      verLetras = !verLetras; bLetras.setAttribute('aria-pressed', String(verLetras));
      if (grupoLetras) grupoLetras.visible = verLetras;
    };
    var ajustar = function () {
      var w = visor.clientWidth, h = visor.clientHeight;
      renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
    };
    new ResizeObserver(ajustar).observe(visor); ajustar();
    (function bucle() { requestAnimationFrame(bucle); controles.update(); window.animarPersona && window.animarPersona(); renderer.render(escena, camara); })();
  } else {
    ['zoom-mas', 'zoom-menos', 'vista-inicial', 'ver-persona', 'ver-letras'].forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = true; });
  }
  var $ = function (id) { return document.getElementById(id); }, num = function (v) { return parseFloat(String(v).replace(',', '.')); };
  window.actualizarDomo($('modelo').value, num($('diametro').value), num($('ancho').value), num($('grosor').value));
})();
