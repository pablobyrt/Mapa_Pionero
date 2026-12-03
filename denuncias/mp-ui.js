// Controles: año (fijo en la página), filtros con opciones desde los datos, limpiar.
document.querySelectorAll('#f-anio').forEach((s) => {
  s.addEventListener('change', () => dash.setParams({anio: Number(s.value)}));
});
document.querySelectorAll('#f-limpiar').forEach((b) => {
  b.addEventListener('click', () => dash.resetParams());
});

function mpFiltro(name, campo, param, todos) {
  dash.draw(name, (sel) => {
    const c = dash.data('colegios');
    const p = dash.params();
    const base = c.status === 'ok' ? c.data : [];
    const visibles = param === 'comuna' && p.operacion ? base.filter((d) => d.operacion === p.operacion) : base;
    const vals = Array.from(new Set(visibles.map((d) => d[campo]))).sort((a, b) => String(a).localeCompare(String(b), 'es'));
    sel.replaceChildren(new Option(todos, ''), ...vals.map((v) => new Option(v, v)));
    sel.value = vals.includes(p[param]) ? p[param] : '';
    sel.onchange = () => {
      const cambio = {rbd: null};
      cambio[param] = sel.value || null;
      if (param === 'operacion') cambio.comuna = null;
      dash.setParams(cambio);
    };
  });
}
mpFiltro('f-operacion', 'operacion', 'operacion', 'Todas');
mpFiltro('f-comuna', 'comuna', 'comuna', 'Todas');
mpFiltro('f-estado', 'estado_programa', 'estado', 'Todos');

// Lo que muestra u oculta frases enteras según los datos.
dash.onData(() => {
  const p = dash.params();
  document.querySelectorAll('#f-anio').forEach((s) => { if (document.activeElement !== s) s.value = String(p.anio || 2025); });
  const r = MP.first('resumen');
  const ok = r.status === 'ok' && Boolean(r.row);
  const conRef = ok && r.row.ref_anio !== null;
  const vacio = ok && r.row.colegios === 0;
  document.querySelectorAll('.mp-lede-datos').forEach((e) => { e.hidden = vacio; });
  document.querySelectorAll('.mp-lede-vacio').forEach((e) => { e.hidden = !vacio; });
  document.querySelectorAll('.mp-conv').forEach((e) => { e.hidden = ok && r.row.denuncias === 0; });
  document.querySelectorAll('.mp-cmp').forEach((e) => { e.hidden = ok && !conRef; });
  document.querySelectorAll('.mp-sin-cmp').forEach((e) => { e.hidden = !(ok && !conRef); });
  document.querySelectorAll('.mp-cmp-pct').forEach((e) => { e.hidden = ok && r.row.cambio_pct === null; });
  const cambio = r.row ? r.row.cambio : null;
  document.querySelectorAll('.mp-cmp-val').forEach((e) => {
    e.classList.toggle('mp-up', cambio > 0);
    e.classList.toggle('mp-down', cambio < 0);
  });
  const pa = dash.data('por_anio');
  const hayParcial = pa.status === 'ok' && pa.data.some((d) => d.parcial);
  document.querySelectorAll('.mp-parcial').forEach((e) => { e.hidden = pa.status === 'ok' && !hayParcial; });
  const f = MP.first('ficha');
  const sinFicha = f.status === 'ok' && !f.row;
  const sinDen = f.status === 'ok' && Boolean(f.row) && f.row.denuncias === 0;
  document.querySelectorAll('.mp-ficha-vacio').forEach((e) => { e.hidden = !sinDen; });
  document.querySelectorAll('.mp-ficha-con').forEach((e) => { e.hidden = sinDen || sinFicha; });
  document.querySelectorAll('.mp-sw-0').forEach((e) => { e.style.background = dash.colors[0]; });
  document.querySelectorAll('.mp-sw-1').forEach((e) => { e.style.background = dash.colors[1]; });
});

// Textos y cifras sueltas.
function mpTexto(name, id, fmt) {
  dash.draw(name, (el) => {
    const r = MP.first(id);
    if (r.status !== 'loading') el.classList.remove('dash-skeleton');
    const v = r.row ? fmt(r.row) : null;
    el.textContent = v === null || v === undefined || v === '' ? '—' : String(v);
  });
}
const mpNum = (campo, f) => (row) => (row[campo] === null || row[campo] === undefined ? null : f(row[campo]));

mpTexto('anio-texto', 'resumen', (r) => (r.parcial ? r.anio + ' (enero a ' + MP.MESES[r.mes_corte - 1] + ')' : String(r.anio)));
mpTexto('ref-texto', 'resumen', (r) => (r.ref_anio === null ? null : r.parcial ? 'enero a ' + MP.MESES[r.mes_corte - 1] + ' de ' + r.ref_anio : String(r.ref_anio)));
mpTexto('lede-colegios', 'resumen', mpNum('colegios', MP.fInt));
mpTexto('lede-denuncias', 'resumen', mpNum('denuncias', MP.fInt));
mpTexto('lede-tasa', 'resumen', mpNum('tasa', MP.fDec2));
mpTexto('lede-cambio', 'resumen', mpNum('cambio', MP.signed));
mpTexto('lede-cambio-pct', 'resumen', mpNum('cambio_pct', MP.signed));
mpTexto('lede-conv', 'resumen', mpNum('pct_convivencia', MP.fInt));
mpTexto('k-denuncias', 'resumen', mpNum('denuncias', MP.fInt));
mpTexto('k-cambio', 'resumen', mpNum('cambio', MP.signed));
mpTexto('k-cambio-pct', 'resumen', mpNum('cambio_pct', MP.signed));
mpTexto('k-tasa', 'resumen', mpNum('tasa', MP.fDec2));
mpTexto('k-matricula', 'resumen', mpNum('matricula', MP.fInt));
mpTexto('k-mat-fuente', 'resumen', (r) => r.fuente_matricula);
mpTexto('anio-num', 'resumen', (r) => String(r.anio));
mpTexto('k-con', 'resumen', mpNum('colegios_con_denuncias', MP.fInt));
mpTexto('k-colegios', 'resumen', mpNum('colegios', MP.fInt));
mpTexto('k-fis', 'resumen', mpNum('fiscalizacion', MP.fInt));
mpTexto('k-fis-pct', 'resumen', mpNum('pct_fiscalizacion', MP.fInt));
mpTexto('k-tramite', 'resumen', mpNum('en_tramite', MP.fInt));
mpTexto('n-colegios', 'resumen', mpNum('total_colegios', MP.fInt));
mpTexto('ficha-nombre', 'ficha', (r) => r.colegio);
mpTexto('ficha-rbd', 'ficha', (r) => r.rbd);
mpTexto('ficha-mat', 'ficha', mpNum('matricula', MP.fInt));
mpTexto('ficha-comuna', 'ficha', (r) => r.comuna);
mpTexto('ficha-op', 'ficha', (r) => r.operacion);
mpTexto('ficha-estado', 'ficha', (r) => r.estado_programa);
mpTexto('ficha-n', 'ficha', mpNum('denuncias', MP.fInt));
mpTexto('ficha-tasa', 'ficha', mpNum('tasa', MP.fDec2));

dash.draw('anio-parcial', (el) => {
  const r = dash.data('por_anio');
  const d = r.status === 'ok' ? r.data.find((x) => x.parcial) : null;
  el.textContent = d ? String(d.anio) : '—';
});
dash.draw('mes-corte', (el) => {
  const r = dash.data('por_anio');
  const d = r.status === 'ok' ? r.data.find((x) => x.parcial) : null;
  el.textContent = d ? MP.MESES[d.mes_corte - 1] : '—';
});

// Gráfico de denuncias por año.
dash.draw('chart-anios', (el) => {
  const r = dash.data('por_anio');
  if (r.status !== 'loading') el.classList.remove('dash-skeleton');
  if (r.status !== 'ok') {
    el.textContent = r.status === 'error' ? 'No se pudo cargar este gráfico.' : '—';
    return;
  }
  const rows = r.data;
  const sel = Number(dash.params().anio) || 2025;
  const W = Math.max(260, el.clientWidth || 600);
  const H = 230;
  const m = {t: 24, r: 4, b: 30, l: 4};
  const x = d3.scaleBand().domain(rows.map((d) => d.anio)).range([m.l, W - m.r]).paddingInner(0.3).paddingOuter(0.15);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.denuncias) || 1]).range([H - m.b, m.t]);
  const tip = MP.tip(el);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Denuncias por año: ' + rows.map((d) => d.anio + (d.parcial ? ' (parcial)' : '') + ', ' + d.denuncias).join('; '));
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-axis)');
  const bw = Math.min(x.bandwidth(), 72);
  const bx = (d) => x(d.anio) + (x.bandwidth() - bw) / 2;
  svg.append('g').selectAll('path').data(rows).join('path')
    .attr('d', (d) => MP.barUp(bx(d), y(d.denuncias), bw, y(0) - y(d.denuncias), 4))
    .style('fill', (d) => (d.anio === sel ? dash.colors[0] : 'var(--cds-chart-muted)'))
    .style('cursor', 'pointer');
  svg.append('g').selectAll('rect').data(rows).join('rect')
    .attr('x', (d) => x(d.anio)).attr('y', m.t).attr('width', x.bandwidth()).attr('height', H - m.b - m.t)
    .style('fill', 'transparent').style('cursor', 'pointer')
    .on('click', (ev, d) => dash.setParams({anio: d.anio}))
    .on('mousemove', (ev, d) => tip.show(ev, [d.anio + (d.parcial ? ' (enero a ' + MP.MESES[d.mes_corte - 1] + ')' : ''), MP.fInt(d.denuncias) + ' denuncias', MP.fDec2(d.tasa) + ' por cada 100 estudiantes']))
    .on('mouseleave', () => tip.hide());
  svg.append('g').selectAll('text').data(rows).join('text')
    .attr('class', 'mp-val').attr('text-anchor', 'middle')
    .attr('x', (d) => x(d.anio) + x.bandwidth() / 2).attr('y', (d) => y(d.denuncias) - 6)
    .text((d) => MP.fInt(d.denuncias));
  svg.append('g').selectAll('text').data(rows).join('text')
    .attr('class', 'mp-xlab').attr('text-anchor', 'middle')
    .attr('x', (d) => x(d.anio) + x.bandwidth() / 2).attr('y', H - 8)
    .text((d) => d.anio + (d.parcial ? '*' : ''));
  el.replaceChildren(svg.node(), tip.node);
});

// Tabla de colegios.
dash.draw('tabla-ranking', (tb) => {
  const r = dash.data('ranking');
  const f = MP.first('ficha');
  const msg = (t) => {
    const tr = document.createElement('tr');
    tr.className = 'mp-msg';
    const td = document.createElement('td');
    td.colSpan = 7;
    td.textContent = t;
    tr.append(td);
    return tr;
  };
  if (r.status !== 'ok') {
    tb.replaceChildren(msg(r.status === 'error' ? 'No se pudo cargar la tabla.' : '—'));
    return;
  }
  if (!r.data.length) {
    tb.replaceChildren(msg('No hay colegios con estos filtros.'));
    return;
  }
  const sel = Number(dash.params().anio) || 2025;
  const anios = Object.keys(r.data[0]).filter((k) => /^n[0-9]{4}$/.test(k)).sort();
  const max = d3.max(r.data, (d) => d3.max(anios, (a) => d[a])) || 1;
  const elegido = f.row ? f.row.rbd : null;
  const cell = (text, cls) => {
    const td = document.createElement('td');
    if (cls) td.className = cls;
    td.textContent = text;
    return td;
  };
  tb.replaceChildren(...r.data.map((d) => {
    const tr = document.createElement('tr');
    tr.dataset.key = d.rbd;
    tr.tabIndex = 0;
    if (d.denuncias === 0) tr.classList.add('mp-zero');
    const nombre = document.createElement('td');
    const nm = document.createElement('div');
    nm.className = 'mp-name';
    nm.textContent = d.colegio;
    const sub = document.createElement('div');
    sub.className = 'mp-small';
    sub.textContent = d.comuna + ' · ' + d.operacion;
    nombre.append(nm, sub);
    if (d.rbd === elegido) nombre.style.boxShadow = 'inset 3px 0 0 ' + dash.colors[0];
    const spark = document.createElement('td');
    const W = 66;
    const H = 22;
    const bw = W / anios.length - 3;
    const s = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
      .attr('aria-label', anios.map((a) => a.slice(1) + ': ' + d[a]).join(', '));
    s.selectAll('path').data(anios).join('path')
      .attr('d', (a, i) => {
        const h = Math.max((d[a] / max) * (H - 2), d[a] > 0 ? 2 : 0);
        return MP.barUp(i * (bw + 3), H - h, bw, h, 2);
      })
      .style('fill', (a) => (Number(a.slice(1)) === sel ? dash.colors[0] : 'var(--cds-chart-muted)'));
    s.append('line').attr('x1', 0).attr('x2', W).attr('y1', H - 0.5).attr('y2', H - 0.5).style('stroke', 'var(--cds-chart-grid)');
    spark.append(s.node());
    tr.append(
      nombre,
      cell(d.estado_programa),
      cell(MP.fInt(d.matricula), 'mp-num'),
      cell(MP.fInt(d.denuncias), 'mp-num'),
      cell(MP.fDec2(d.tasa), 'mp-num'),
      cell(d.tema_principal || '—'),
      spark,
    );
    const abrir = () => {
      dash.setParams({rbd: d.rbd});
      const destino = document.getElementById('ficha');
      if (destino) destino.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: no-preference)').matches ? 'smooth' : 'auto', block: 'start'});
    };
    tr.onclick = abrir;
    tr.onkeydown = (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        abrir();
      }
    };
    return tr;
  }));
});

// Ficha del colegio.
dash.draw('ficha-select', (sel) => {
  const c = dash.data('colegios');
  const f = MP.first('ficha');
  const p = dash.params();
  const lista = c.status === 'ok' ? c.data.filter(MP.enFiltro(p)).slice().sort((a, b) => a.colegio.localeCompare(b.colegio, 'es')) : [];
  sel.replaceChildren(new Option('El de más denuncias del año', ''), ...lista.map((x) => new Option(x.colegio, x.rbd)));
  sel.value = f.row && f.row.elegido ? f.row.rbd : '';
  sel.onchange = () => dash.setParams({rbd: sel.value || null});
});

dash.draw('ficha-anios', (el) => {
  const r = dash.data('ficha_anios');
  if (r.status !== 'ok' || !r.data.length) {
    el.textContent = r.status === 'error' ? 'No se pudo cargar.' : '—';
    return;
  }
  const rows = r.data;
  const sel = Number(dash.params().anio) || 2025;
  const W = Math.max(140, el.clientWidth || 200);
  const H = 84;
  const m = {t: 16, b: 18};
  const x = d3.scaleBand().domain(rows.map((d) => d.anio)).range([0, W]).paddingInner(0.25);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (d) => d.denuncias) || 1]).range([H - m.b, m.t]);
  const tip = MP.tip(el);
  const svg = d3.create('svg').attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Denuncias por año del colegio: ' + rows.map((d) => d.anio + ', ' + d.denuncias).join('; '));
  svg.append('line').attr('x1', 0).attr('x2', W).attr('y1', y(0)).attr('y2', y(0)).style('stroke', 'var(--cds-chart-axis)');
  svg.append('g').selectAll('path').data(rows).join('path')
    .attr('d', (d) => MP.barUp(x(d.anio), y(d.denuncias), x.bandwidth(), y(0) - y(d.denuncias), 3))
    .style('fill', (d) => (d.anio === sel ? dash.colors[0] : 'var(--cds-chart-muted)'));
  svg.append('g').selectAll('rect').data(rows).join('rect')
    .attr('x', (d) => x(d.anio)).attr('y', 0).attr('width', x.bandwidth()).attr('height', H)
    .style('fill', 'transparent')
    .on('mousemove', (ev, d) => tip.show(ev, [String(d.anio), MP.fInt(d.denuncias) + ' denuncias']))
    .on('mouseleave', () => tip.hide());
  svg.append('g').selectAll('text').data(rows).join('text')
    .attr('class', 'mp-val').attr('text-anchor', 'middle')
    .attr('x', (d) => x(d.anio) + x.bandwidth() / 2).attr('y', (d) => y(d.denuncias) - 4)
    .text((d) => MP.fInt(d.denuncias));
  svg.append('g').selectAll('text').data(rows).join('text')
    .attr('class', 'mp-xlab').attr('text-anchor', 'middle')
    .attr('x', (d) => x(d.anio) + x.bandwidth() / 2).attr('y', H - 4)
    .text((d) => '’' + String(d.anio).slice(2));
  el.replaceChildren(svg.node(), tip.node);
});

dash.draw('ficha-subtemas', (el) => {
  const r = dash.data('ficha_subtemas');
  if (r.status !== 'ok' || !r.data.length) {
    el.textContent = r.status === 'error' ? 'No se pudo cargar.' : '—';
    return;
  }
  const max = d3.max(r.data, (d) => d.denuncias) || 1;
  el.replaceChildren(...r.data.map((d) => {
    const row = document.createElement('div');
    row.className = 'mp-brow';
    const lab = document.createElement('div');
    lab.className = 'mp-blabel';
    lab.textContent = d.subtema;
    const track = document.createElement('div');
    track.className = 'mp-btrack';
    const fill = document.createElement('div');
    fill.className = 'mp-bfill';
    fill.style.width = (d.denuncias / max) * 100 + '%';
    fill.style.background = dash.colors[0];
    track.append(fill);
    const val = document.createElement('div');
    val.className = 'mp-bval';
    val.textContent = MP.fInt(d.denuncias);
    row.append(lab, track, val);
    return row;
  }));
});

dash.draw('ficha-detalle', (tb) => {
  const r = dash.data('ficha_detalle');
  if (r.status !== 'ok') {
    const tr = document.createElement('tr');
    tr.className = 'mp-msg';
    const td = document.createElement('td');
    td.colSpan = 5;
    td.textContent = r.status === 'error' ? 'No se pudo cargar el detalle.' : '—';
    tr.append(td);
    tb.replaceChildren(tr);
    return;
  }
  tb.replaceChildren(...r.data.map((d) => {
    const tr = document.createElement('tr');
    tr.dataset.key = d.id;
    for (const [t, cls] of [[MP.fecha(d.fecha), 'mp-num'], [d.subtema], [d.estado], [d.fiscalizacion], [d.id, 'mp-small']]) {
      const td = document.createElement('td');
      if (cls) td.className = cls;
      td.textContent = t;
      tr.append(td);
    }
    return tr;
  }));
});

// Temas frente al país.
dash.draw('chart-temas', (el) => {
  const r = dash.data('temas');
  if (r.status !== 'loading') el.classList.remove('dash-skeleton');
  if (r.status !== 'ok') {
    el.textContent = r.status === 'error' ? 'No se pudo cargar este gráfico.' : '—';
    return;
  }
  if (!r.data.length) {
    el.textContent = 'No hay denuncias para estos filtros.';
    return;
  }
  const max = d3.max(r.data, (d) => Math.max(d.mp_pct, d.pais_pct)) || 1;
  const tip = MP.tip(el);
  const barra = (pct, color, texto) => {
    const track = document.createElement('div');
    track.className = 'mp-btrack';
    const fill = document.createElement('div');
    fill.className = 'mp-bfill';
    fill.style.width = (pct / max) * 100 + '%';
    fill.style.background = color;
    track.append(fill);
    const val = document.createElement('div');
    val.className = 'mp-bval';
    val.textContent = texto;
    return [track, val];
  };
  const filas = r.data.map((d) => {
    const row = document.createElement('div');
    row.className = 'mp-trow';
    const lab = document.createElement('div');
    lab.className = 'mp-blabel';
    lab.textContent = d.tema;
    row.append(lab, ...barra(d.mp_pct, dash.colors[0], MP.fDec1(d.mp_pct) + '%'), ...barra(d.pais_pct, dash.colors[1], MP.fDec1(d.pais_pct) + '%'));
    row.onmousemove = (ev) => tip.show(ev, [d.tema, 'Colegios seleccionados: ' + MP.fInt(d.mp) + ' (' + MP.fDec1(d.mp_pct) + '%)', 'Todo el país: ' + MP.fInt(d.pais) + ' (' + MP.fDec1(d.pais_pct) + '%)']);
    row.onmouseleave = () => tip.hide();
    return row;
  });
  el.replaceChildren(...filas, tip.node);
});
