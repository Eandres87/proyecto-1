// Funciones compartidas por la página pública y el panel de administración.

const CATEGORIAS = [
  'Superhéroes',
  'Princesas',
  'Animales',
  'Halloween',
  'Personajes',
  'Fiestas Patrias',
  'Profesiones',
  'Época',
  'Otros',
];

const PUBLICOS = ['Niños', 'Niñas', 'Adultos', 'Bebés', 'Unisex'];

const ESTADOS = {
  disponible: 'Disponible',
  arrendado: 'Arrendado',
  vendido: 'Vendido',
};

function supabaseConfigurado() {
  const c = window.CONFIG;
  return Boolean(c.supabaseUrl && c.supabaseAnonKey && window.supabase);
}

function crearCliente() {
  return window.supabase.createClient(window.CONFIG.supabaseUrl, window.CONFIG.supabaseAnonKey);
}

function formatoPrecio(valor) {
  if (valor === null || valor === undefined || valor === '') return null;
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(valor);
}

function linkWhatsApp(texto) {
  return `https://wa.me/${window.CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`;
}

function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Emoji de respaldo cuando un disfraz aún no tiene foto
function emojiCategoria(categoria) {
  return {
    'Superhéroes': '🦸',
    'Princesas': '👑',
    'Animales': '🦁',
    'Halloween': '🎃',
    'Personajes': '🎭',
    'Fiestas Patrias': '🇨🇱',
    'Profesiones': '👩‍🚒',
    'Época': '🏰',
  }[categoria] || '✨';
}
