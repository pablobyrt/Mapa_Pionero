// Versión independiente del tablero: reemplaza el entorno de tableros de Claude con lo mínimo
// para que mp-calc.js y mp-ui.js funcionen igual en GitHub Pages.
(function () {
  const DATOS = {denuncias: 'datos/denuncias.json', colegios: 'datos/colegios.json', nacional: 'datos/nacional.json', matricula: 'datos/matricula.json'};
  const DEFECTO = {anio: 2025, operacion: '', comuna: '', estado: '', rbd: ''};
  const datasets = {};
  const calcs = {};
  const draws = {};
  const onDatas = [];
  let params = Object.assign({}, DEFECTO);
  let estado = 'loading';
  let cache = {};
  let pendiente = false;
  let ancho = 0;

  function render() {
    pendiente = false;
    cache = {};
    onDatas.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    document.querySelectorAll('[data-draw]').forEach((el) => {
      if (el.closest('[hidden]')) return;
      (draws[el.getAttribute('data-draw')] || []).forEach((fn) => { try { fn(el); } catch (e) { console.error(e); } });
    });
  }
  function programar() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(render);
  }

  window.dash = {
    colors: ['var(--serie-1)', 'var(--serie-2)', 'var(--serie-3)'],
    params: () => Object.assign({}, params),
    setParams(cambios) { Object.assign(params, cambios); programar(); },
    resetParams() { params = Object.assign({}, DEFECTO); programar(); },
    calc(id, def) { calcs[id] = def; },
    draw(nombre, fn) { (draws[nombre] = draws[nombre] || []).push(fn); },
    onData(fn) { onDatas.push(fn); },
    data(id) {
      const esCalc = Boolean(calcs[id]);
      if (estado !== 'ok') return {status: estado, data: esCalc ? null : []};
      if (datasets[id]) return {status: 'ok', data: datasets[id]};
      if (esCalc) {
        if (!(id in cache)) cache[id] = calcs[id].fn(...calcs[id].inputs.map((i) => window.dash.data(i).data));
        return {status: 'ok', data: cache[id]};
      }
      return {status: 'missing', data: []};
    },
    setLink() {},
    refresh() {},
  };

  Promise.all(Object.keys(DATOS).map((id) => fetch(DATOS[id])
    .then((r) => { if (!r.ok) throw new Error(DATOS[id]); return r.json(); })
    .then((j) => { datasets[id] = Array.isArray(j) ? j : j.rows; })))
    .then(() => { estado = 'ok'; programar(); }, (e) => { console.error(e); estado = 'error'; programar(); });

  new ResizeObserver(() => {
    const w = document.documentElement.clientWidth;
    if (w !== ancho) { ancho = w; programar(); }
  }).observe(document.documentElement);
  programar();
})();
