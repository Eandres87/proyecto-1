// Panel de administración: iniciar sesión, subir fotos y editar disfraces.

(async function () {
  const $ = (id) => document.getElementById(id);

  if (!supabaseConfigurado()) {
    $('sin-config').hidden = false;
    return;
  }

  const sb = crearCliente();
  const BUCKET = 'fotos';

  // Estado del formulario
  let editandoId = null;
  let fotosGuardadas = []; // URLs que ya estaban subidas
  let fotosQuitadas = []; // URLs a borrar al guardar
  let fotosNuevas = []; // { blob, vista }
  let disfraces = [];

  // Opciones de las listas
  CATEGORIAS.forEach((c) => $('f-categoria').add(new Option(c, c)));
  PUBLICOS.forEach((p) => $('f-para').add(new Option(p, p)));
  Object.entries(ESTADOS).forEach(([valor, texto]) => $('f-estado').add(new Option(texto, valor)));

  // ---------- Sesión ----------
  async function mostrarSegunSesion() {
    const { data } = await sb.auth.getSession();
    const conectada = Boolean(data.session);
    $('login').hidden = conectada;
    $('salir').hidden = !conectada;
    $('panel').hidden = !conectada;
    $('editor').hidden = true;
    if (conectada) cargarLista();
  }

  $('form-login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = e.submitter;
    boton.disabled = true;
    $('login-error').hidden = true;
    const { error } = await sb.auth.signInWithPassword({
      email: $('login-email').value.trim(),
      password: $('login-clave').value,
    });
    boton.disabled = false;
    if (error) {
      $('login-error').textContent = 'Correo o contraseña incorrectos.';
      $('login-error').hidden = false;
      return;
    }
    mostrarSegunSesion();
  });

  $('salir').addEventListener('click', async () => {
    await sb.auth.signOut();
    mostrarSegunSesion();
  });

  // ---------- Lista ----------
  async function cargarLista() {
    const { data, error } = await sb.from('disfraces').select('*').order('creado_en', { ascending: false });
    if (error) return avisar('mensaje-panel', traducirError(error), true);
    disfraces = data;
    $('lista-vacia').hidden = disfraces.length > 0;
    $('lista').innerHTML = disfraces.map(filaLista).join('');

    $('lista').querySelectorAll('[data-editar]').forEach((b) =>
      b.addEventListener('click', () => abrirEditor(disfraces.find((d) => d.id === b.dataset.editar)))
    );
    $('lista').querySelectorAll('[data-borrar]').forEach((b) =>
      b.addEventListener('click', () => borrar(disfraces.find((d) => d.id === b.dataset.borrar)))
    );
    $('lista').querySelectorAll('[data-estado]').forEach((s) =>
      s.addEventListener('change', async () => {
        const { error: err } = await sb.from('disfraces').update({ estado: s.value }).eq('id', s.dataset.estado);
        if (err) return avisar('mensaje-panel', traducirError(err), true);
        avisar('mensaje-panel', `Estado cambiado a “${ESTADOS[s.value]}”.`);
      })
    );
  }

  function filaLista(d) {
    const foto = d.fotos && d.fotos.length
      ? `<img src="${escapar(d.fotos[0])}" alt="">`
      : `<div class="sin-foto">${emojiCategoria(d.categoria)}</div>`;
    const precios = [
      d.precio_arriendo != null ? `Arriendo ${formatoPrecio(d.precio_arriendo)}` : '',
      d.precio_venta != null ? `Venta ${formatoPrecio(d.precio_venta)}` : '',
    ].filter(Boolean).join(' · ');
    const opciones = Object.entries(ESTADOS)
      .map(([v, t]) => `<option value="${v}"${v === d.estado ? ' selected' : ''}>${t}</option>`)
      .join('');
    return `
      <article class="fila-admin">
        <div class="fila-admin__foto">${foto}</div>
        <div class="fila-admin__info">
          <h3>${escapar(d.nombre)}</h3>
          <p>${escapar(d.categoria)} · ${escapar(d.para)}${d.tallas ? ` · ${escapar(d.tallas)}` : ''}</p>
          <p>${precios || 'Sin precio'}</p>
          <select data-estado="${d.id}" aria-label="Estado de ${escapar(d.nombre)}">${opciones}</select>
        </div>
        <div class="fila-admin__acciones">
          <button class="boton boton--chico boton--borde" type="button" data-editar="${d.id}">Editar</button>
          <button class="boton boton--chico boton--peligro" type="button" data-borrar="${d.id}">Borrar</button>
        </div>
      </article>`;
  }

  async function borrar(d) {
    if (!d || !confirm(`¿Seguro que quieres borrar “${d.nombre}”? No se puede deshacer.`)) return;
    const { error } = await sb.from('disfraces').delete().eq('id', d.id);
    if (error) return avisar('mensaje-panel', traducirError(error), true);
    await borrarFotos(d.fotos || []);
    avisar('mensaje-panel', `“${d.nombre}” fue borrado.`);
    cargarLista();
  }

  // ---------- Editor ----------
  $('nuevo').addEventListener('click', () => abrirEditor(null));
  $('cancelar').addEventListener('click', cerrarEditor);

  function abrirEditor(d) {
    editandoId = d ? d.id : null;
    fotosGuardadas = d ? [...(d.fotos || [])] : [];
    fotosQuitadas = [];
    limpiarFotosNuevas();

    $('editor-titulo').textContent = d ? 'Editar disfraz' : 'Nuevo disfraz';
    $('f-nombre').value = d?.nombre || '';
    $('f-categoria').value = d?.categoria || CATEGORIAS[0];
    $('f-para').value = d?.para || PUBLICOS[0];
    $('f-tallas').value = d?.tallas || '';
    $('f-accesorios').value = (d?.accesorios || []).join('\n');
    $('f-arriendo').value = d?.precio_arriendo ?? '';
    $('f-venta').value = d?.precio_venta ?? '';
    $('f-estado').value = d?.estado || 'disponible';
    $('f-descripcion').value = d?.descripcion || '';
    $('mensaje-editor').hidden = true;

    dibujarFotos();
    $('panel').hidden = true;
    $('editor').hidden = false;
    window.scrollTo(0, 0);
  }

  function cerrarEditor() {
    limpiarFotosNuevas();
    $('editor').hidden = true;
    $('panel').hidden = false;
    window.scrollTo(0, 0);
  }

  function limpiarFotosNuevas() {
    fotosNuevas.forEach((f) => URL.revokeObjectURL(f.vista));
    fotosNuevas = [];
    $('fotos-input').value = '';
  }

  $('fotos-input').addEventListener('change', async (e) => {
    const archivos = [...e.target.files];
    e.target.value = '';
    avisar('mensaje-editor', 'Preparando fotos…');
    for (const archivo of archivos) {
      try {
        const blob = await comprimir(archivo);
        fotosNuevas.push({ blob, vista: URL.createObjectURL(blob) });
      } catch (err) {
        console.error(err);
        avisar('mensaje-editor', `No se pudo leer la foto “${archivo.name}”.`, true);
        dibujarFotos();
        return;
      }
    }
    $('mensaje-editor').hidden = true;
    dibujarFotos();
  });

  function dibujarFotos() {
    const guardadas = fotosGuardadas.map((url, i) =>
      `<div class="foto-item"><img src="${escapar(url)}" alt=""><button type="button" data-quitar-guardada="${i}" aria-label="Quitar foto">×</button></div>`
    );
    const nuevas = fotosNuevas.map((f, i) =>
      `<div class="foto-item foto-item--nueva"><img src="${f.vista}" alt=""><button type="button" data-quitar-nueva="${i}" aria-label="Quitar foto">×</button></div>`
    );
    $('fotos-vista').innerHTML = [...guardadas, ...nuevas].join('');

    $('fotos-vista').querySelectorAll('[data-quitar-guardada]').forEach((b) =>
      b.addEventListener('click', () => {
        fotosQuitadas.push(...fotosGuardadas.splice(Number(b.dataset.quitarGuardada), 1));
        dibujarFotos();
      })
    );
    $('fotos-vista').querySelectorAll('[data-quitar-nueva]').forEach((b) =>
      b.addEventListener('click', () => {
        const [f] = fotosNuevas.splice(Number(b.dataset.quitarNueva), 1);
        URL.revokeObjectURL(f.vista);
        dibujarFotos();
      })
    );
  }

  $('form-disfraz').addEventListener('submit', async (e) => {
    e.preventDefault();
    const boton = $('guardar');
    boton.disabled = true;

    try {
      // 1. Subir fotos nuevas
      const urlsNuevas = [];
      for (let i = 0; i < fotosNuevas.length; i++) {
        avisar('mensaje-editor', `Subiendo foto ${i + 1} de ${fotosNuevas.length}…`);
        const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await sb.storage.from(BUCKET).upload(ruta, fotosNuevas[i].blob, {
          contentType: 'image/jpeg',
          cacheControl: '31536000',
        });
        if (error) throw error;
        urlsNuevas.push(sb.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl);
      }

      // 2. Guardar los datos
      avisar('mensaje-editor', 'Guardando…');
      const registro = {
        nombre: $('f-nombre').value.trim(),
        categoria: $('f-categoria').value,
        para: $('f-para').value,
        tallas: $('f-tallas').value.trim() || null,
        accesorios: $('f-accesorios').value.split('\n').map((a) => a.trim()).filter(Boolean),
        precio_arriendo: numeroONulo($('f-arriendo').value),
        precio_venta: numeroONulo($('f-venta').value),
        estado: $('f-estado').value,
        descripcion: $('f-descripcion').value.trim() || null,
        fotos: [...fotosGuardadas, ...urlsNuevas],
      };

      const { error } = editandoId
        ? await sb.from('disfraces').update(registro).eq('id', editandoId)
        : await sb.from('disfraces').insert(registro);
      if (error) {
        await borrarFotos(urlsNuevas);
        throw error;
      }

      // 3. Borrar del almacenamiento las fotos que se quitaron
      await borrarFotos(fotosQuitadas);

      cerrarEditor();
      avisar('mensaje-panel', `✅ “${registro.nombre}” quedó guardado y ya se ve en la página.`);
      cargarLista();
    } catch (err) {
      console.error(err);
      avisar('mensaje-editor', traducirError(err), true);
    } finally {
      boton.disabled = false;
    }
  });

  // ---------- Utilidades ----------
  function numeroONulo(valor) {
    return valor === '' ? null : Math.max(0, Math.round(Number(valor)));
  }

  async function borrarFotos(urls) {
    const rutas = urls
      .map((u) => {
        const i = u.indexOf(`/${BUCKET}/`);
        return i === -1 ? null : decodeURIComponent(u.slice(i + BUCKET.length + 2));
      })
      .filter(Boolean);
    if (rutas.length) await sb.storage.from(BUCKET).remove(rutas);
  }

  // Achica la foto antes de subirla (más rápido y ocupa menos espacio)
  async function comprimir(archivo, ladoMax = 1400, calidad = 0.82) {
    const url = URL.createObjectURL(archivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const escala = Math.min(1, ladoMax / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * escala);
      canvas.height = Math.round(img.naturalHeight * escala);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise((ok, mal) =>
        canvas.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo procesar la foto'))), 'image/jpeg', calidad)
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function traducirError(err) {
    const texto = `${err?.message || ''} ${err?.code || ''}`.toLowerCase();
    if (texto.includes('permission denied')) {
      return `La base de datos no da acceso a la tabla. Revisa que se hayan ejecutado las líneas "grant" del paso 2 de la guía. (${err.message})`;
    }
    if (texto.includes('row-level security') || texto.includes('unauthorized')) {
      return 'Tu correo no tiene permiso para modificar la tienda. Revisa que esté en la lista de administradores (paso 2 de la guía).';
    }
    if (texto.includes('failed to fetch') || texto.includes('network')) {
      return 'Parece que no hay internet. Revisa tu conexión e inténtalo de nuevo.';
    }
    return `Ocurrió un error: ${err?.message || 'desconocido'}`;
  }

  function avisar(id, texto, esError = false) {
    const el = $(id);
    el.textContent = texto;
    el.classList.toggle('mensaje--error', esError);
    el.hidden = false;
  }

  mostrarSegunSesion();
})();
