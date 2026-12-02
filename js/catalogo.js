// Página pública: muestra el catálogo de disfraces.

// Disfraces de ejemplo (se usan solo mientras no esté conectada la base de datos)
const DISFRACES_EJEMPLO = [
  {
    id: 'ej1', nombre: 'Hombre Araña', categoria: 'Superhéroes', para: 'Niños', tallas: '4, 6 y 8 años',
    accesorios: ['Traje completo', 'Máscara', 'Guantes'], descripcion: 'Traje con relleno muscular.',
    precio_venta: 18000, precio_arriendo: 6000, estado: 'disponible', fotos: [],
  },
  {
    id: 'ej2', nombre: 'Princesa de las Nieves', categoria: 'Princesas', para: 'Niñas', tallas: '6 y 8 años',
    accesorios: ['Vestido', 'Capa', 'Corona', 'Varita'], descripcion: '',
    precio_venta: 20000, precio_arriendo: 7000, estado: 'disponible', fotos: [],
  },
  {
    id: 'ej3', nombre: 'Huaso chileno', categoria: 'Fiestas Patrias', para: 'Niños', tallas: '4 a 10 años',
    accesorios: ['Chaqueta', 'Faja', 'Manta', 'Sombrero'], descripcion: 'Ideal para actos del colegio.',
    precio_venta: null, precio_arriendo: 8000, estado: 'arrendado', fotos: [],
  },
  {
    id: 'ej4', nombre: 'Bruja elegante', categoria: 'Halloween', para: 'Adultos', tallas: 'M y L',
    accesorios: ['Vestido', 'Sombrero', 'Escoba'], descripcion: '',
    precio_venta: 25000, precio_arriendo: 9000, estado: 'disponible', fotos: [],
  },
];

(async function () {
  const C = window.CONFIG;
  const grilla = document.getElementById('grilla');
  const estadoCarga = document.getElementById('estado-carga');
  const buscar = document.getElementById('buscar');
  const filtroPara = document.getElementById('filtro-para');
  const soloDisponibles = document.getElementById('solo-disponibles');
  const chips = document.getElementById('categorias');
  const dialogo = document.getElementById('detalle');
  const contenidoDetalle = document.getElementById('detalle-contenido');

  let disfraces = [];
  let categoriaActiva = '';

  // ---- Datos de la tienda en la página ----
  document.querySelectorAll('[data-ciudad]').forEach((el) => (el.textContent = C.ciudad));
  document.querySelectorAll('[data-lugar]').forEach((el) => (el.textContent = C.lugar));
  document.querySelectorAll('[data-pago]').forEach((el) => (el.textContent = C.formaDePago.toLowerCase()));
  document.querySelectorAll('[data-whatsapp]').forEach((a) => {
    a.href = linkWhatsApp(a.dataset.whatsapp);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const consulta = encodeURIComponent(C.busquedaMaps);
  document.getElementById('abrir-maps').href = `https://www.google.com/maps/search/?api=1&query=${consulta}`;
  document.getElementById('mapa').src = `https://www.google.com/maps?q=${consulta}&output=embed`;

  PUBLICOS.forEach((p) => filtroPara.add(new Option(p, p)));

  // ---- Cargar disfraces ----
  try {
    if (supabaseConfigurado()) {
      const sb = crearCliente();
      const { data, error } = await sb.from('disfraces').select('*').order('creado_en', { ascending: false });
      if (error) throw error;
      disfraces = data;
    } else {
      disfraces = DISFRACES_EJEMPLO;
      document.getElementById('aviso-demo').hidden = false;
    }
  } catch (err) {
    console.error(err);
    estadoCarga.textContent = 'No pudimos cargar los disfraces. Intenta de nuevo en un momento.';
    return;
  }

  // Disponibles primero, vendidos al final
  const orden = { disponible: 0, arrendado: 1, vendido: 2 };
  disfraces.sort((a, b) => orden[a.estado] - orden[b.estado]);

  dibujarCategorias();
  dibujar();

  buscar.addEventListener('input', dibujar);
  filtroPara.addEventListener('change', dibujar);
  soloDisponibles.addEventListener('change', dibujar);

  // ---- Filtros por categoría ----
  function dibujarCategorias() {
    const presentes = CATEGORIAS.filter((c) => disfraces.some((d) => d.categoria === c));
    chips.innerHTML = ['', ...presentes]
      .map((c) => `<button type="button" class="chip${c === categoriaActiva ? ' chip--activo' : ''}" data-cat="${escapar(c)}">${c ? `${emojiCategoria(c)} ${escapar(c)}` : 'Todos'}</button>`)
      .join('');
    chips.querySelectorAll('.chip').forEach((b) =>
      b.addEventListener('click', () => {
        categoriaActiva = b.dataset.cat;
        dibujarCategorias();
        dibujar();
      })
    );
  }

  // ---- Grilla de tarjetas ----
  function dibujar() {
    const texto = buscar.value.trim().toLowerCase();
    const lista = disfraces.filter((d) => {
      if (categoriaActiva && d.categoria !== categoriaActiva) return false;
      if (filtroPara.value && d.para !== filtroPara.value) return false;
      if (soloDisponibles.checked && d.estado !== 'disponible') return false;
      if (texto) {
        const enTexto = [d.nombre, d.categoria, d.descripcion, ...(d.accesorios || [])].join(' ').toLowerCase();
        if (!enTexto.includes(texto)) return false;
      }
      return true;
    });

    estadoCarga.hidden = lista.length > 0;
    estadoCarga.textContent = disfraces.length === 0
      ? 'Pronto subiremos nuestros disfraces. ¡Escríbenos por WhatsApp!'
      : 'No encontramos disfraces con esos filtros.';

    grilla.innerHTML = lista.map(tarjeta).join('');
    grilla.querySelectorAll('.tarjeta').forEach((el) =>
      el.addEventListener('click', () => abrirDetalle(disfraces.find((d) => String(d.id) === el.dataset.id)))
    );
  }

  function imagen(d, clase) {
    if (d.fotos && d.fotos.length) {
      return `<img class="${clase}" src="${escapar(d.fotos[0])}" alt="${escapar(d.nombre)}" loading="lazy">`;
    }
    return `<div class="${clase} sin-foto" aria-hidden="true">${emojiCategoria(d.categoria)}</div>`;
  }

  function precios(d) {
    const filas = [];
    if (d.precio_arriendo != null) filas.push(`<div><span>Arriendo</span><strong>${formatoPrecio(d.precio_arriendo)}</strong></div>`);
    if (d.precio_venta != null) filas.push(`<div><span>Venta</span><strong>${formatoPrecio(d.precio_venta)}</strong></div>`);
    return filas.length ? `<div class="precios">${filas.join('')}</div>` : '<p class="precios__consultar">Precio a consultar</p>';
  }

  function tarjeta(d) {
    return `
      <button type="button" class="tarjeta${d.estado === 'vendido' ? ' tarjeta--vendido' : ''}" data-id="${escapar(d.id)}">
        <div class="tarjeta__foto">
          ${imagen(d, 'tarjeta__img')}
          <span class="insignia insignia--${escapar(d.estado)}">${ESTADOS[d.estado] || ''}</span>
          ${d.fotos && d.fotos.length > 1 ? `<span class="tarjeta__nfotos">📷 ${d.fotos.length}</span>` : ''}
        </div>
        <div class="tarjeta__cuerpo">
          <h3>${escapar(d.nombre)}</h3>
          <p class="tarjeta__meta">${escapar(d.categoria)} · ${escapar(d.para)}${d.tallas ? ` · ${escapar(d.tallas)}` : ''}</p>
          ${precios(d)}
        </div>
      </button>`;
  }

  // ---- Detalle de un disfraz ----
  function abrirDetalle(d) {
    if (!d) return;
    const fotos = d.fotos || [];
    const accesorios = d.accesorios || [];
    const talla = d.tallas ? ` talla ${d.tallas}` : '';

    const botones = [];
    if (d.estado === 'disponible') {
      if (d.precio_arriendo != null) {
        botones.push(`<a class="boton boton--whatsapp" target="_blank" rel="noopener" href="${linkWhatsApp(`¡Hola! Vi en la página el disfraz "${d.nombre}"${talla} y quiero ARRENDARLO (${formatoPrecio(d.precio_arriendo)}). ¿Está disponible?`)}">Quiero arrendarlo</a>`);
      }
      if (d.precio_venta != null) {
        botones.push(`<a class="boton boton--primario" target="_blank" rel="noopener" href="${linkWhatsApp(`¡Hola! Vi en la página el disfraz "${d.nombre}"${talla} y quiero COMPRARLO (${formatoPrecio(d.precio_venta)}). ¿Está disponible?`)}">Quiero comprarlo</a>`);
      }
      if (!botones.length) {
        botones.push(`<a class="boton boton--whatsapp" target="_blank" rel="noopener" href="${linkWhatsApp(`¡Hola! Quiero consultar por el disfraz "${d.nombre}"${talla}.`)}">Consultar por WhatsApp</a>`);
      }
    } else if (d.estado === 'arrendado') {
      botones.push(`<a class="boton boton--whatsapp" target="_blank" rel="noopener" href="${linkWhatsApp(`¡Hola! ¿Cuándo vuelve a estar disponible el disfraz "${d.nombre}"${talla}?`)}">Preguntar cuándo vuelve</a>`);
    }

    contenidoDetalle.innerHTML = `
      <div class="detalle__galeria">
        ${fotos.length
          ? `<img id="foto-principal" class="detalle__foto" src="${escapar(fotos[0])}" alt="${escapar(d.nombre)}">`
          : `<div class="detalle__foto sin-foto" aria-hidden="true">${emojiCategoria(d.categoria)}</div>`}
        ${fotos.length > 1
          ? `<div class="miniaturas">${fotos.map((f, i) => `<button type="button" class="miniatura${i === 0 ? ' miniatura--activa' : ''}" data-src="${escapar(f)}"><img src="${escapar(f)}" alt="Foto ${i + 1}"></button>`).join('')}</div>`
          : ''}
      </div>
      <div class="detalle__info">
        <span class="insignia insignia--${escapar(d.estado)}">${ESTADOS[d.estado] || ''}</span>
        <h2>${escapar(d.nombre)}</h2>
        <p class="tarjeta__meta">${escapar(d.categoria)} · ${escapar(d.para)}</p>
        ${d.tallas ? `<p><strong>Tallas:</strong> ${escapar(d.tallas)}</p>` : ''}
        ${d.descripcion ? `<p>${escapar(d.descripcion)}</p>` : ''}
        ${accesorios.length ? `<h3>Incluye</h3><ul class="accesorios">${accesorios.map((a) => `<li>${escapar(a)}</li>`).join('')}</ul>` : ''}
        ${precios(d)}
        <p class="detalle__pago">💵 Pago en ${escapar(C.formaDePago.toLowerCase())} al retirar en ${escapar(C.lugar)}, ${escapar(C.ciudad)}.</p>
        <div class="detalle__botones">${botones.join('')}</div>
      </div>`;

    contenidoDetalle.querySelectorAll('.miniatura').forEach((b) =>
      b.addEventListener('click', () => {
        document.getElementById('foto-principal').src = b.dataset.src;
        contenidoDetalle.querySelectorAll('.miniatura').forEach((m) => m.classList.toggle('miniatura--activa', m === b));
      })
    );

    dialogo.showModal();
  }

  dialogo.querySelector('.detalle__cerrar').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close();
  });
})();
