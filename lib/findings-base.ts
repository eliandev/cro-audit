import type { FindingCopy } from "./types";

/**
 * Textos base bilingües por `id` de issue.
 *
 * Sirven de FALLBACK cuando no hay `ANTHROPIC_API_KEY` o la IA devuelve JSON
 * inválido (AGENTS.md Paso 5). Son cualitativos a propósito: el dato numérico
 * real vive en `Issue.evidence`, nunca aquí — así el fallback nunca "inventa"
 * métricas. La IA reescribe estos textos incorporando la evidencia medida.
 */
export const FINDINGS_BASE: Record<string, FindingCopy> = {
  "slow-loading": {
    title: { es: "Tu tienda carga lento en mobile", en: "Your store loads slowly on mobile" },
    summary: { es: "La página tarda en mostrarse y la gente se va.", en: "The page is slow to render and people bounce." },
    problem: {
      es: "El contenido principal tarda demasiado en aparecer en celulares. Cada segundo extra es gente que cierra la pestaña antes de ver tu producto.",
      en: "The main content takes too long to appear on phones. Every extra second is someone closing the tab before seeing your product.",
    },
    why: {
      es: "Cada segundo adicional de carga puede bajar la conversión alrededor de 7%, y más de la mitad de los usuarios abandona si tarda más de 3 segundos.",
      en: "Each extra second of load can cut conversion by around 7%, and over half of users leave if it takes more than 3 seconds.",
    },
    fix: {
      es: "Optimizá la imagen del hero, comprimí y serví en WebP/AVIF, usá lazy-load fuera del pliegue y reducí scripts de terceros que bloquean el render.",
      en: "Optimize the hero image, compress and serve WebP/AVIF, lazy-load below the fold, and cut render-blocking third-party scripts.",
    },
    before: { es: "Carga lenta, contenido tardío en mobile.", en: "Slow load, late content on mobile." },
    after: { es: "Carga rápida, producto visible al instante.", en: "Fast load, product visible instantly." },
  },
  "heavy-images": {
    title: { es: "Imágenes de producto muy pesadas", en: "Heavy product images" },
    summary: { es: "Sin formatos modernos: la página pesa de más.", en: "No modern formats: the page weighs too much." },
    problem: {
      es: "Las imágenes principales no usan formatos modernos ni compresión adecuada, así que pesan mucho más de lo necesario y ralentizan la carga.",
      en: "Hero images don't use modern formats or proper compression, so they weigh far more than needed and slow the page.",
    },
    why: {
      es: "Las imágenes suelen ser el recurso más pesado de una PDP. Servirlas livianas mejora la velocidad, el LCP y directamente la conversión en mobile.",
      en: "Images are usually the heaviest resource on a PDP. Serving them light improves speed, LCP and directly mobile conversion.",
    },
    fix: {
      es: "Convertí a WebP/AVIF, definí tamaños responsive con srcset, agregá lazy-load y priorizá la carga de la imagen del hero.",
      en: "Convert to WebP/AVIF, define responsive sizes with srcset, add lazy-load and prioritize the hero image.",
    },
    before: { es: "Imágenes pesadas, formato antiguo.", en: "Heavy images, legacy format." },
    after: { es: "WebP/AVIF livianas y responsive.", en: "Light, responsive WebP/AVIF." },
  },
  "layout-shift": {
    title: { es: "La página 'salta' mientras carga", en: "The page shifts while loading" },
    summary: { es: "Elementos sin espacio reservado mueven el layout.", en: "Elements without reserved space move the layout." },
    problem: {
      es: "Algunos elementos (imágenes o banners) no tienen dimensiones reservadas, así que el contenido salta mientras carga y el usuario toca donde no quería.",
      en: "Some elements (images or banners) lack reserved dimensions, so content jumps as it loads and users tap where they didn't mean to.",
    },
    why: {
      es: "El salto de layout genera clics equivocados y frustración, sobre todo en mobile, y penaliza tu score de experiencia de página.",
      en: "Layout shift causes mis-taps and frustration, especially on mobile, and hurts your page experience score.",
    },
    fix: {
      es: "Definí width y height (o aspect-ratio) en imágenes y reservá el espacio de banners y anuncios antes de que carguen.",
      en: "Set width and height (or aspect-ratio) on images and reserve space for banners and ads before they load.",
    },
    before: { es: "Contenido que se mueve al cargar.", en: "Content that moves as it loads." },
    after: { es: "Layout estable desde el primer instante.", en: "Stable layout from the first instant." },
  },
  "no-accelerated-checkout": {
    title: { es: "Sin checkout acelerado (Shop Pay)", en: "No accelerated checkout (Shop Pay)" },
    summary: { es: "Falta el pago en un toque para clientes que vuelven.", en: "Missing one-tap pay for returning customers." },
    problem: {
      es: "No detectamos un botón de checkout acelerado en la página de producto. Los compradores tienen que completar todo el formulario cada vez.",
      en: "We didn't detect an accelerated checkout button on the product page. Buyers have to fill the whole form every time.",
    },
    why: {
      es: "El checkout acelerado (Shop Pay, Apple/Google Pay) reduce drásticamente la fricción y el abandono, sobre todo en mobile y con clientes recurrentes.",
      en: "Accelerated checkout (Shop Pay, Apple/Google Pay) drastically cuts friction and abandonment, especially on mobile and with returning customers.",
    },
    fix: {
      es: "Activá Shop Pay y los botones de pago dinámico en Shopify y mostralos de forma visible en la página de producto y el carrito.",
      en: "Enable Shop Pay and dynamic checkout buttons in Shopify and show them prominently on the product page and cart.",
    },
    before: { es: "Solo checkout manual, formulario completo.", en: "Manual checkout only, full form." },
    after: { es: "Shop Pay visible, pago en un toque.", en: "Shop Pay visible, one-tap pay." },
  },
  "no-local-payments": {
    title: { es: "Sin métodos de pago locales", en: "No local payment methods" },
    summary: { es: "Falta contra entrega, transferencia y billeteras locales.", en: "Missing cash-on-delivery, transfer and local wallets." },
    problem: {
      es: "No detectamos métodos de pago locales. En muchos mercados de LatAm, buena parte de los clientes no compra online sin contra entrega o transferencia.",
      en: "We didn't detect local payment methods. In many LatAm markets, a large share of customers won't buy online without cash-on-delivery or transfer.",
    },
    why: {
      es: "Ofrecer el método de pago que tu cliente ya usa y en el que confía elimina la barrera principal de la primera compra.",
      en: "Offering the payment method your customer already uses and trusts removes the main first-purchase barrier.",
    },
    fix: {
      es: "Sumá contra entrega, transferencia y, si aplica, la billetera local más usada de tu mercado. Mostralos claros en checkout y PDP.",
      en: "Add cash-on-delivery, bank transfer and, if relevant, the most-used local wallet in your market. Show them clearly at checkout and on the PDP.",
    },
    before: { es: "Pocos métodos, ninguno local.", en: "Few methods, none local." },
    after: { es: "Contra entrega y locales disponibles.", en: "Cash-on-delivery and local options available." },
  },
  "no-reviews": {
    title: { es: "Falta prueba social en la página de producto", en: "No social proof on the product page" },
    summary: { es: "No hay reseñas ni señales de confianza visibles.", en: "No visible reviews or trust signals." },
    problem: {
      es: "La página de producto no muestra reseñas, calificaciones con estrellas ni fotos de clientes reales.",
      en: "The product page shows no reviews, star ratings or real customer photos.",
    },
    why: {
      es: "La prueba social reduce la incertidumbre de comprar por primera vez; los productos con reseñas visibles convierten notablemente mejor.",
      en: "Social proof reduces the uncertainty of a first purchase; products with visible reviews convert notably better.",
    },
    fix: {
      es: "Instalá una app de reseñas (Judge.me, Loox, Okendo) y mostrá estrellas, texto y fotos de clientes sobre el botón de compra.",
      en: "Install a reviews app (Judge.me, Loox, Okendo) and show stars, text and customer photos above the buy button.",
    },
    before: { es: "0 reseñas visibles.", en: "0 visible reviews." },
    after: { es: "Reseñas y fotos reales sobre el CTA.", en: "Reviews and real photos above the CTA." },
  },
  "weak-cta": {
    title: { es: "CTA de compra poco visible en mobile", en: "Weak buy CTA on mobile" },
    summary: { es: "El botón 'Agregar al carrito' se pierde al hacer scroll.", en: "The 'Add to cart' button gets lost on scroll." },
    problem: {
      es: "En mobile hay que hacer scroll para encontrar el botón de compra y no queda fijo a la vista mientras el usuario recorre la página.",
      en: "On mobile you must scroll to find the buy button and it doesn't stay in view as the user browses the page.",
    },
    why: {
      es: "Si el usuario no tiene la acción principal siempre a mano, la posterga y se va. El CTA debe estar visible sin esfuerzo.",
      en: "If the primary action isn't always at hand, users postpone it and leave. The CTA must be visible effortlessly.",
    },
    fix: {
      es: "Agregá una barra de compra fija (sticky) en mobile con el precio y 'Agregar al carrito' siempre visibles.",
      en: "Add a sticky buy bar on mobile with the price and 'Add to cart' always visible.",
    },
    before: { es: "CTA bajo el pliegue, no fijo.", en: "CTA below the fold, not sticky." },
    after: { es: "Barra de compra fija abajo.", en: "Sticky buy bar at the bottom." },
  },
  "no-trust-signals": {
    title: { es: "Faltan señales de confianza", en: "Missing trust signals" },
    summary: { es: "Sin contacto claro ni políticas visibles.", en: "No clear contact or visible policies." },
    problem: {
      es: "No encontramos una vía de contacto clara ni enlaces a políticas (envíos, devoluciones, privacidad). Eso genera dudas antes de pagar.",
      en: "We couldn't find a clear contact channel or links to policies (shipping, returns, privacy). That creates doubt before paying.",
    },
    why: {
      es: "La confianza es un requisito de la compra: sin contacto ni políticas visibles, el cliente teme que sea una tienda poco seria.",
      en: "Trust is a purchase requirement: without visible contact and policies, customers fear the store isn't legitimate.",
    },
    fix: {
      es: "Sumá una página de contacto y enlaces claros a políticas de envío, devolución y privacidad en el footer. Mostrá redes reales.",
      en: "Add a contact page and clear links to shipping, return and privacy policies in the footer. Show real social profiles.",
    },
    before: { es: "Sin contacto ni políticas visibles.", en: "No visible contact or policies." },
    after: { es: "Contacto, políticas y redes claras.", en: "Clear contact, policies and socials." },
  },
  "seo-basics": {
    title: { es: "Bases de SEO incompletas", en: "Incomplete SEO basics" },
    summary: { es: "Faltan meta description, canonical o un único H1.", en: "Missing meta description, canonical or a single H1." },
    problem: {
      es: "La página tiene huecos en las bases de SEO on-page (meta description, etiqueta canonical o estructura de encabezados), lo que limita el tráfico orgánico calificado.",
      en: "The page has gaps in on-page SEO basics (meta description, canonical tag or heading structure), which limits qualified organic traffic.",
    },
    why: {
      es: "Menos tráfico orgánico calificado = menos ventas 'gratis'. El SEO es conversión a largo plazo y compone con el tiempo.",
      en: "Less qualified organic traffic = fewer 'free' sales. SEO is long-term conversion and compounds over time.",
    },
    fix: {
      es: "Escribí una meta description única por página, agregá la etiqueta canonical correcta y mantené un solo H1 descriptivo.",
      en: "Write a unique meta description per page, add the correct canonical tag and keep a single descriptive H1.",
    },
    before: { es: "Meta/canonical/H1 incompletos.", en: "Incomplete meta/canonical/H1." },
    after: { es: "SEO on-page prolijo y único.", en: "Clean, unique on-page SEO." },
  },
  "mobile-usability": {
    title: { es: "Usabilidad mobile con fricciones", en: "Mobile usability friction" },
    summary: { es: "Viewport o zonas de toque mal configurados.", en: "Viewport or tap targets misconfigured." },
    problem: {
      es: "Detectamos problemas de usabilidad en mobile: el viewport no está bien configurado o los elementos táctiles quedan demasiado juntos o chicos.",
      en: "We detected mobile usability issues: the viewport isn't set correctly or tap targets are too small or too close together.",
    },
    why: {
      es: "La mayoría del tráfico de una tienda es mobile. Si tocar es incómodo, el usuario se equivoca, se frustra y abandona.",
      en: "Most store traffic is mobile. If tapping is awkward, users mis-tap, get frustrated and leave.",
    },
    fix: {
      es: "Configurá el meta viewport responsive y asegurá botones y enlaces de al menos 48px con separación suficiente.",
      en: "Set a responsive meta viewport and ensure buttons and links are at least 48px with enough spacing.",
    },
    before: { es: "Toques imprecisos, zoom raro.", en: "Imprecise taps, odd zoom." },
    after: { es: "Navegación táctil cómoda.", en: "Comfortable touch navigation." },
  },
};

export type KnownFindingId = keyof typeof FINDINGS_BASE;
