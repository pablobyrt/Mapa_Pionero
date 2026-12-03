window.MP = (function () {
  const loc = d3.formatLocale({decimal: ',', thousands: '.', grouping: [3], currency: ['$', '']});
  const fInt = loc.format(',d');
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  return {
    fInt,
    fDec2: loc.format(',.2f'),
    fDec1: loc.format(',.1f'),
    signed: (v) => (v > 0 ? '+' : v < 0 ? '-' : '') + fInt(Math.abs(v)),
    MESES,
    first(id) {
      const r = dash.data(id);
      return {status: r.status, row: r.status === 'ok' && Array.isArray(r.data) && r.data.length ? r.data[0] : null};
    },
    enFiltro(p) {
      return (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    },
    fecha(iso) {
      const [y, m, d] = String(iso || '').split('-');
      return d && m && y ? d + '-' + m + '-' + y : '—';
    },
    tip(el) {
      const t = document.createElement('div');
      t.className = 'mp-tip';
      t.hidden = true;
      return {
        node: t,
        show(ev, lines) {
          t.replaceChildren(...lines.map((s, i) => { const d = document.createElement('div'); if (i > 0) d.className = 'mp-tip-sub'; d.textContent = s; return d; }));
          t.hidden = false;
          const [x, y] = d3.pointer(ev, el);
          const w = t.offsetWidth || 160;
          const W = el.clientWidth || 600;
          t.style.left = Math.max(0, Math.min(x + 12, W - w)) + 'px';
          t.style.top = Math.max(0, y - 10 - (t.offsetHeight || 40)) + 'px';
        },
        hide() { t.hidden = true; },
      };
    },
    barUp(x, y, w, h, r) {
      if (!(h > 0)) return '';
      r = Math.min(r, w / 2, h);
      return 'M' + x + ',' + (y + h) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y + ' ' + (x + w) + ',' + (y + r) + 'V' + (y + h) + 'Z';
    },
  };
})();

// Cálculos: todos parten de los archivos denuncias, colegios y nacional, y de los filtros elegidos.
dash.calc('resumen', {
  inputs: ['denuncias', 'colegios', 'matricula'],
  title: 'Resumen del año elegido',
  description: 'Denuncias del año en los colegios que cumplen los filtros, tasa por cada 100 estudiantes con la matrícula oficial de ese año y cambio frente al período anterior comparable.',
  fn: (denuncias, colegios, matricula) => {
    const p = dash.params();
    const anio = Number(p.anio) || 2025;
    const enFiltro = (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    const sel = colegios.filter(enFiltro);
    const rbds = new Set(sel.map((c) => c.rbd));
    const ultimo = d3.max(denuncias, (d) => +d.anio);
    const mesCorte = d3.max(denuncias, (d) => (+d.anio === anio ? +d.mes : null)) || 12;
    const parcial = anio === ultimo && mesCorte < 12;
    const delAnio = denuncias.filter((d) => +d.anio === anio && rbds.has(d.rbd));
    const hayRef = denuncias.some((d) => +d.anio === anio - 1);
    const ref = denuncias.filter((d) => +d.anio === anio - 1 && rbds.has(d.rbd) && (!parcial || +d.mes <= mesCorte));
    const matIx = new Map(matricula.map((m) => [m.rbd + '|' + m.anio, +m.matricula]));
    const oficiales = sel.filter((c) => matIx.has(c.rbd + '|' + anio)).length;
    const matriculaTotal = d3.sum(sel, (c) => matIx.get(c.rbd + '|' + anio) ?? +c.matricula);
    const n = delAnio.length;
    const cuenta = (f) => delAnio.filter(f).length;
    const pct = (a) => (n ? Math.round((a / n) * 100) : null);
    return [{
      anio,
      parcial,
      mes_corte: mesCorte,
      total_colegios: colegios.length,
      colegios: sel.length,
      colegios_con_denuncias: new Set(delAnio.map((d) => d.rbd)).size,
      matricula: matriculaTotal,
      fuente_matricula: !sel.length ? null : oficiales === sel.length ? 'Mineduc ' + anio : oficiales ? 'Mineduc ' + anio + ' y Mapa SIMCE' : 'Mapa SIMCE',
      denuncias: n,
      tasa: matriculaTotal ? Math.round((n / matriculaTotal) * 10000) / 100 : null,
      pct_convivencia: pct(cuenta((d) => d.ambito === 'Convivencia')),
      fiscalizacion: cuenta((d) => d.fiscalizacion === 'Sí'),
      pct_fiscalizacion: pct(cuenta((d) => d.fiscalizacion === 'Sí')),
      en_tramite: cuenta((d) => d.estado === 'En trámite'),
      ref_anio: hayRef ? anio - 1 : null,
      ref_denuncias: hayRef ? ref.length : null,
      cambio: hayRef ? n - ref.length : null,
      cambio_pct: hayRef && ref.length ? Math.round(((n - ref.length) / ref.length) * 100) : null,
    }];
  },
});

dash.calc('ranking', {
  inputs: ['denuncias', 'colegios', 'matricula'],
  title: 'Colegios según denuncias del año',
  description: 'Una fila por colegio que cumple los filtros: matrícula oficial y denuncias del año, tasa por cada 100 estudiantes, tema más frecuente y denuncias de cada año (n2022, n2023...).',
  fn: (denuncias, colegios, matricula) => {
    const p = dash.params();
    const anio = Number(p.anio) || 2025;
    const enFiltro = (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    const matIx = new Map(matricula.map((m) => [m.rbd + '|' + m.anio, +m.matricula]));
    const anios = Array.from(new Set(denuncias.map((d) => +d.anio))).sort((a, b) => a - b);
    return colegios.filter(enFiltro).map((c) => {
      const mat = matIx.get(c.rbd + '|' + anio) ?? +c.matricula;
      const suyas = denuncias.filter((d) => d.rbd === c.rbd);
      const delAnio = suyas.filter((d) => +d.anio === anio);
      const temas = d3.rollups(delAnio, (v) => v.length, (d) => d.tema).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'));
      const top = temas.filter((t) => temas.length && t[1] === temas[0][1]).map((t) => t[0]);
      const fila = {
        rbd: c.rbd,
        colegio: c.colegio,
        comuna: c.comuna,
        operacion: c.operacion,
        estado_programa: c.estado_programa,
        matricula: mat,
        denuncias: delAnio.length,
        tasa: Math.round((delAnio.length / mat) * 10000) / 100,
        tema_principal: top.length > 2 ? 'Varios temas empatados' : top.join(' / '),
      };
      for (const a of anios) fila['n' + a] = suyas.filter((d) => +d.anio === a).length;
      return fila;
    }).sort((a, b) => b.denuncias - a.denuncias || b.tasa - a.tasa || a.colegio.localeCompare(b.colegio, 'es'));
  },
});

dash.calc('por_anio', {
  inputs: ['denuncias', 'colegios', 'matricula'],
  title: 'Denuncias por año',
  description: 'Denuncias de cada año en los colegios que cumplen los filtros, con su tasa por cada 100 estudiantes según la matrícula oficial de ese año. El último año puede estar incompleto.',
  fn: (denuncias, colegios, matricula) => {
    const p = dash.params();
    const enFiltro = (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    const sel = colegios.filter(enFiltro);
    const rbds = new Set(sel.map((c) => c.rbd));
    const matIx = new Map(matricula.map((m) => [m.rbd + '|' + m.anio, +m.matricula]));
    const ultimo = d3.max(denuncias, (d) => +d.anio);
    const mesCorte = d3.max(denuncias, (d) => (+d.anio === ultimo ? +d.mes : null));
    const anios = Array.from(new Set(denuncias.map((d) => +d.anio))).sort((a, b) => a - b);
    return anios.map((a) => {
      const n = denuncias.filter((d) => +d.anio === a && rbds.has(d.rbd)).length;
      const mat = d3.sum(sel, (c) => matIx.get(c.rbd + '|' + a) ?? +c.matricula);
      return {anio: a, denuncias: n, matricula: mat, tasa: mat ? Math.round((n / mat) * 10000) / 100 : null, parcial: a === ultimo && mesCorte < 12, mes_corte: a === ultimo ? mesCorte : 12};
    });
  },
});

dash.calc('ficha', {
  inputs: ['denuncias', 'colegios', 'matricula'],
  title: 'Colegio de la ficha',
  description: 'El colegio elegido o, si no hay uno elegido entre los filtrados, el de más denuncias en el año; con su matrícula oficial, sus denuncias del año y su tasa por cada 100 estudiantes.',
  fn: (denuncias, colegios, matricula) => {
    const p = dash.params();
    const anio = Number(p.anio) || 2025;
    const enFiltro = (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    const sel = colegios.filter(enFiltro);
    if (!sel.length) return [];
    const matIx = new Map(matricula.map((m) => [m.rbd + '|' + m.anio, +m.matricula]));
    const mat = (x) => matIx.get(x.rbd + '|' + anio) ?? +x.matricula;
    const cuenta = (rbd) => denuncias.filter((d) => d.rbd === rbd && +d.anio === anio).length;
    const elegido = sel.find((c) => c.rbd === String(p.rbd || ''));
    const c = elegido || sel.slice().sort((a, b) => cuenta(b.rbd) - cuenta(a.rbd) || cuenta(b.rbd) / mat(b) - cuenta(a.rbd) / mat(a) || a.colegio.localeCompare(b.colegio, 'es'))[0];
    const delAnio = denuncias.filter((d) => d.rbd === c.rbd && +d.anio === anio);
    return [{
      rbd: c.rbd,
      colegio: c.colegio,
      comuna: c.comuna,
      operacion: c.operacion,
      estado_programa: c.estado_programa,
      matricula: mat(c),
      elegido: Boolean(elegido),
      denuncias: delAnio.length,
      tasa: Math.round((delAnio.length / mat(c)) * 10000) / 100,
    }];
  },
});

dash.calc('ficha_subtemas', {
  inputs: ['denuncias', 'ficha'],
  title: 'Subtemas del colegio de la ficha',
  description: 'Denuncias del año del colegio de la ficha, contadas por subtema.',
  fn: (denuncias, ficha) => {
    const anio = Number(dash.params().anio) || 2025;
    const f = ficha && ficha[0];
    if (!f) return [];
    return d3.rollups(denuncias.filter((d) => d.rbd === f.rbd && +d.anio === anio), (v) => v.length, (d) => d.subtema)
      .map(([subtema, n]) => ({subtema, denuncias: n}))
      .sort((a, b) => b.denuncias - a.denuncias || a.subtema.localeCompare(b.subtema, 'es'));
  },
});

dash.calc('ficha_anios', {
  inputs: ['denuncias', 'ficha'],
  title: 'Denuncias por año del colegio de la ficha',
  description: 'Denuncias de cada año del colegio de la ficha.',
  fn: (denuncias, ficha) => {
    const f = ficha && ficha[0];
    if (!f) return [];
    const anios = Array.from(new Set(denuncias.map((d) => +d.anio))).sort((a, b) => a - b);
    return anios.map((a) => ({anio: a, denuncias: denuncias.filter((d) => d.rbd === f.rbd && +d.anio === a).length}));
  },
});

dash.calc('ficha_detalle', {
  inputs: ['denuncias', 'ficha'],
  title: 'Denuncias del colegio de la ficha',
  description: 'Cada denuncia del año del colegio de la ficha, de la más reciente a la más antigua.',
  fn: (denuncias, ficha) => {
    const anio = Number(dash.params().anio) || 2025;
    const f = ficha && ficha[0];
    if (!f) return [];
    return denuncias.filter((d) => d.rbd === f.rbd && +d.anio === anio)
      .map((d) => ({id: d.id, fecha: d.fecha, subtema: d.subtema, tema: d.tema, estado: d.estado, fiscalizacion: d.fiscalizacion}))
      .sort((a, b) => b.fecha.localeCompare(a.fecha) || a.id.localeCompare(b.id));
  },
});

dash.calc('temas', {
  inputs: ['denuncias', 'colegios', 'nacional'],
  title: 'Temas: colegios seleccionados frente al país',
  description: 'Porcentaje de las denuncias del año que cae en cada tema, en los colegios que cumplen los filtros y en todo el país.',
  fn: (denuncias, colegios, nacional) => {
    const p = dash.params();
    const anio = Number(p.anio) || 2025;
    const enFiltro = (c) => (!p.operacion || c.operacion === p.operacion) && (!p.comuna || c.comuna === p.comuna) && (!p.estado || c.estado_programa === p.estado);
    const rbds = new Set(colegios.filter(enFiltro).map((c) => c.rbd));
    const mp = denuncias.filter((d) => +d.anio === anio && rbds.has(d.rbd));
    const pais = nacional.filter((r) => +r.anio === anio);
    const totalPais = d3.sum(pais, (r) => +r.denuncias);
    const porTema = d3.rollup(mp, (v) => v.length, (d) => d.tema);
    const temas = new Set([...porTema.keys(), ...pais.map((r) => r.tema)]);
    return [...temas].map((tema) => {
      const r = pais.find((x) => x.tema === tema);
      const nMp = porTema.get(tema) || 0;
      const nPais = r ? +r.denuncias : 0;
      return {
        tema,
        mp: nMp,
        mp_pct: mp.length ? Math.round((nMp / mp.length) * 1000) / 10 : 0,
        pais: nPais,
        pais_pct: totalPais ? Math.round((nPais / totalPais) * 1000) / 10 : 0,
      };
    }).filter((t) => t.mp > 0 || t.pais_pct >= 4).sort((a, b) => b.mp - a.mp || b.pais - a.pais);
  },
});
