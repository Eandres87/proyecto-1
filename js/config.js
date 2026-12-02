// =============================================================
//  CONFIGURACIÓN DE LA TIENDA
//  Este es el único archivo que hay que editar para cambiar
//  los datos de contacto o conectar la base de datos.
// =============================================================
window.CONFIG = {
  // Nombre de la tienda
  tienda: 'Disfraces Pame en Pama',

  // Número de WhatsApp SOLO con números, con 56 adelante y sin el signo +
  // Ejemplo: +56 9 1234 5678  ->  '56912345678'
  whatsapp: '56956910707',

  // Ubicación
  lugar: 'Casa Pamela',
  ciudad: 'Combarbalá',
  busquedaMaps: 'Casa Pamela, Combarbalá',

  // Forma de pago
  formaDePago: 'Efectivo',

  // Datos de Supabase (la base de datos donde se guardan disfraces y fotos).
  // Mientras estén vacíos, la página muestra disfraces de ejemplo.
  // Se obtienen en Supabase: Project Settings -> API.
  supabaseUrl: 'https://vyduaxgnqvstxlktykic.supabase.co',
  supabaseAnonKey: 'sb_publishable_Ip1Oo7vx85Rj-9Ye8z3SIg_7rWzicbI',
};
