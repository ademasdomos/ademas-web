/* Visor 3D del domo + descarga del modelo (.dae para SketchUp, .obj) */
(function () {
  var visor = document.getElementById('visor'), aviso = document.getElementById('visor-aviso');
  var PROF = 0.068, GRUESO = 0.032; // listón: ancho hacia dentro del domo × grosor (se cambian desde el formulario)
  var ALTO_PERSONA = 1.75;

  // ---------- Geometría: icosaedro 3V (105 triángulos, base alineada) o 4V (160 triángulos, media esfera) ----------
  function domoUnitario(v) {
    var s5 = Math.sqrt(5), base = [[0, 0, 1]];
    for (var i = 0; i < 5; i++) { var a = i * 2 * Math.PI / 5; base.push([2 / s5 * Math.cos(a), 2 / s5 * Math.sin(a), 1 / s5]); }
    for (i = 0; i < 5; i++) { a = i * 2 * Math.PI / 5 + Math.PI / 5; base.push([2 / s5 * Math.cos(a), 2 / s5 * Math.sin(a), -1 / s5]); }
    base.push([0, 0, -1]);
    var U = function (i) { return 1 + (i % 5); }, L = function (i) { return 6 + (i % 5); }, F = [];
    for (i = 0; i < 5; i++) { F.push([0, U(i), U(i + 1)]); F.push([U(i), L(i), U(i + 1)]); F.push([U(i + 1), L(i), L(i + 1)]); F.push([11, L(i + 1), L(i)]); }
    var verts = [], mapa = {}, tris = [];
    function vid(p) {
      var n = Math.hypot(p[0], p[1], p[2]), q = [p[0] / n, p[1] / n, p[2] / n], k = q.map(function (x) { return x.toFixed(5); }).join(',');
      if (!(k in mapa)) { mapa[k] = verts.length; verts.push(q); }
      return mapa[k];
    }
    F.forEach(function (f) {
      var A = base[f[0]], B = base[f[1]], C = base[f[2]], P = [];
      for (var i = 0; i <= v; i++) { P[i] = []; for (var j = 0; j <= v - i; j++) P[i][j] = vid([0, 1, 2].map(function (d) { return A[d] + (B[d] - A[d]) * i / v + (C[d] - A[d]) * j / v; })); }
      for (i = 0; i < v; i++) for (j = 0; j < v - i; j++) { tris.push([P[i][j], P[i + 1][j], P[i][j + 1]]); if (j < v - i - 1) tris.push([P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]); }
    });
    var zc = v === 3 ? -0.1876 : 0, dentro = verts.map(function (p) { return p[2] >= zc - 1e-3; });
    tris = tris.filter(function (t) { return dentro[t[0]] && dentro[t[1]] && dentro[t[2]]; });
    // Base plana: los nudos de abajo bajan al plano del suelo sin salir de la esfera
    verts = verts.map(function (p) {
      if (v !== 3 || p[2] > -0.15) return p;
      var s = Math.sqrt(1 - zc * zc) / Math.hypot(p[0], p[1]);
      return [p[0] * s, p[1] * s, zc];
    });
    return { verts: verts, tris: tris, zBase: zc };
  }
  var DOMOS = { '3V': domoUnitario(3), '4V': domoUnitario(4) }, FREC = '3V', U1 = DOMOS[FREC];

  var sub = function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; };
  var add = function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; };
  var mul = function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; };
  var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; };
  var cross = function (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; };
  var unit = function (a) { var n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };

  // Cada triángulo es un marco de 3 listones (sistema GoodKarma). La cara lateral de cada listón
  // queda en el plano que pasa por la arista y el centro del domo, así encaja con el triángulo vecino.
  // Devuelve una lista de triángulos; cada uno con 3 listones de 8 vértices (coordenadas Z arriba, metros, suelo en z = 0).
  function construir(R) {
    var V = U1.verts.map(function (p) { return [p[0] * R, p[1] * R, (p[2] - U1.zBase) * R]; });
    var O = [0, 0, -U1.zBase * R]; // centro de la esfera
    return U1.tris.map(function (t) {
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
        var kA = unit(sub(m, planos[(k + 2) % 3])), kB = unit(sub(m, planos[(k + 1) % 3])); // planos de inglete en cada esquina
        var pts = [];
        offs.forEach(function (o) { var t0 = -dot(o, kA) / dot(e, kA); pts.push(add(add(a, o), mul(e, t0))); });
        offs.forEach(function (o) { var t1 = -dot(o, kB) / dot(e, kB); pts.push(add(add(b, o), mul(e, t1))); });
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
  function nombre(ext) { return 'domo-geodesico-' + FREC.toLowerCase() + '-' + String(D).replace('.', ',') + 'm.' + ext; }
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
  if (!renderer) { aviso.hidden = false; aviso.textContent = 'Tu navegador no puede mostrar el modelo 3D, pero la descarga funciona igual.'; }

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

    // Persona de 1,75 m
    persona = new THREE.Group();
    var ropa = new THREE.MeshLambertMaterial({ color: 0x17291f }), piel = new THREE.MeshLambertMaterial({ color: 0xc89b74 });
    function caja(w, h, d, x, y, mat) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, 0); persona.add(m); }
    caja(0.13, 0.86, 0.15, -0.09, 0.43, ropa); caja(0.13, 0.86, 0.15, 0.09, 0.43, ropa);
    caja(0.40, 0.62, 0.22, 0, 1.17, ropa);
    caja(0.09, 0.62, 0.10, -0.26, 1.15, ropa); caja(0.09, 0.62, 0.10, 0.26, 1.15, ropa);
    var cabeza = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 14), piel); cabeza.position.y = ALTO_PERSONA - 0.115; persona.add(cabeza);
    escena.add(persona);

    var matMadera = new THREE.MeshLambertMaterial({ vertexColors: true });
    var matLineas = new THREE.LineBasicMaterial({ color: 0x5a3c20, transparent: true, opacity: 0.55 });
  }

  function dibujar(R) {
    if (!renderer) return;
    if (grupoDomo) { escena.remove(grupoDomo); grupoDomo.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); }
    var pos = [], col = [], lin = [];
    modelo.forEach(function (tri, i) {
      var tono = 0.9 + 0.1 * ((i * 37) % 7) / 6; // cada triángulo con un tono un poco distinto
      tri.forEach(function (pts) {
        var Q = pts.map(function (p) { return [p[0], p[2], -p[1]]; });
        carasOrientadas(pts).forEach(function (f) {
          [[f[0], f[1], f[2]], [f[0], f[2], f[3]]].forEach(function (t) { t.forEach(function (k) { pos.push(Q[k][0], Q[k][1], Q[k][2]); col.push(0.84 * tono, 0.66 * tono, 0.44 * tono); }); });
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
    persona.position.set(R + 1.0, 0, 0.6);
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
    document.getElementById('visor-cifras').textContent = 'Domo ' + FREC + ' · Ø ' + D.toLocaleString('es-ES') + ' m · altura ' + H.toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' m · persona 1,75 m';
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
    var ajustar = function () {
      var w = visor.clientWidth, h = visor.clientHeight;
      renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix();
    };
    new ResizeObserver(ajustar).observe(visor); ajustar();
    (function bucle() { requestAnimationFrame(bucle); controles.update(); renderer.render(escena, camara); })();
  } else {
    ['zoom-mas', 'zoom-menos', 'vista-inicial', 'ver-persona'].forEach(function (id) { document.getElementById(id).hidden = true; });
  }
  var $ = function (id) { return document.getElementById(id); }, num = function (v) { return parseFloat(String(v).replace(',', '.')); };
  window.actualizarDomo($('modelo').value, num($('diametro').value), num($('ancho').value), num($('grosor').value));
})();
