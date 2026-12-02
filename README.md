# 🎭 Disfraces Pame en Pama

Página web para la venta y arriendo de disfraces en **Combarbalá**.

- **Página pública:** catálogo con fotos, accesorios, tallas y precios de venta y arriendo. Los clientes piden por WhatsApp.
- **Panel de administración** (`admin.html`): la dueña entra desde su celular, toma fotos y sube o edita disfraces.

---

## ✅ Guía de puesta en marcha (una sola vez)

### Paso 1 · Crear la base de datos en Supabase
1. Entra a [supabase.com](https://supabase.com) y haz clic en **Start your project**. Puedes entrar con tu cuenta de GitHub.
2. Haz clic en **New project**:
   - **Name:** `pame-en-pama`
   - **Database Password:** inventa una y guárdala.
   - **Region:** `South America (São Paulo)`
3. Haz clic en **Create new project** y espera unos 2 minutos.

### Paso 2 · Crear las tablas
1. En el menú de la izquierda, entra a **SQL Editor** y luego a **New query**.
2. Copia **todo** el contenido del archivo [`supabase/esquema.sql`](supabase/esquema.sql) y pégalo.
3. En la **última línea**, cambia `correo-de-tu-mama@gmail.com` por el correo real de tu mamá.
4. Haz clic en **Run**. Debe decir *Success*.

### Paso 3 · Crear el usuario de tu mamá
1. Entra a **Authentication** → **Users** → **Add user** → **Create new user**.
2. Escribe el **mismo correo** del paso 2 y una contraseña.
3. Marca **Auto Confirm User** y haz clic en **Create user**.

### Paso 4 · Cerrar el registro a desconocidos (seguridad)
1. Entra a **Authentication** → **Sign In / Providers**.
2. Desactiva **Allow new users to sign up** y guarda.

### Paso 5 · Conectar la página con Supabase
1. Entra a **Project Settings** → **API** (o **Data API** / **API Keys**).
2. Copia el **Project URL** y la clave **anon public**.
3. Pégalos en [`js/config.js`](js/config.js), en `supabaseUrl` y `supabaseAnonKey`.

> ⚠️ La clave **anon public** se puede compartir sin problema. La clave **service_role** es secreta: **nunca** la compartas ni la pegues en la página.

### Paso 6 · Publicar la página con GitHub Pages
1. En GitHub, entra al repositorio → **Settings** → **Pages**.
2. En **Source** elige **Deploy from a branch**, rama **main**, carpeta **/ (root)** y haz clic en **Save**.
3. En 1 o 2 minutos la página estará en:
   **https://eandres87.github.io/proyecto-1/**

---

## 📱 Cómo usa el panel tu mamá

1. En su celular abre **https://eandres87.github.io/proyecto-1/admin.html**
2. Entra con su correo y contraseña.
3. Toca **＋ Agregar disfraz** → **📷 Tomar o elegir fotos** → llena el nombre, el tipo, los accesorios y los precios → **Guardar**.
4. Cuando arriende o venda un disfraz, cambia el **Estado** directamente en la lista.

**Consejo:** en el celular, usa *“Agregar a pantalla de inicio”* para que el panel quede como una app.

## 🔔 ¿Cómo le llegan los pedidos?

Cuando un cliente toca **“Quiero arrendarlo”** o **“Quiero comprarlo”**, se abre WhatsApp con un mensaje ya escrito que le llega directo a su celular.

## 🛠️ Cambiar datos de la tienda

Todo está en [`js/config.js`](js/config.js): número de WhatsApp, nombre, dirección y forma de pago.

## 🗺️ Próximas etapas
- [ ] Pago en línea con Mercado Pago
- [ ] Calendario de arriendos (fechas ocupadas por disfraz)
