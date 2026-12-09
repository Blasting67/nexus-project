import type { RichLessonContent } from './richLessonTypes'

export const LESSON_13: RichLessonContent = {
  id: '1.3',
  hook: {
    title: '¿Se puede ganar cuando algo baja?',
    text: 'Ana cree que la acción de una empresa va a caer porque sus números se ven mal. Su amigo le dice: «Si no tienes la acción, no puedes ganar nada con eso». ¿Tiene razón? En los mercados no solo se compran cosas: también se firman contratos sobre lo que valdrán en el futuro. En esta lección vas a conocer el mapa completo.',
    question: {
      prompt: '¿Cómo podría Ana buscar una ganancia si el precio de la acción baja?',
      options: [
        'No hay manera: solo se gana cuando algo sube',
        'Con una venta en corto o con un contrato derivado',
        'Comprando más acciones de esa empresa',
        'Esperando a que la empresa le pague por su opinión',
      ],
      answer: 1,
      explanation: 'Con una [[venta en corto|short]] o con [[derivados]] se puede buscar ganancia en una caída. Son herramientas con más riesgo, y aquí verás cómo funcionan.',
    },
  },
  chapters: [
    {
      id: 'mapa',
      kicker: 'CAPÍTULO 1',
      title: 'El mapa de los mercados',
      icon: 'fa-solid fa-map',
      blocks: [
        { type: 'step', title: 'Qué se negocia en los mercados' },
        {
          type: 'simple',
          text: 'Cada mercado negocia algo distinto: partes de empresas, préstamos, monedas, materias primas o contratos sobre todo lo anterior.',
          example: 'Es como un gran tianguis con pasillos: en uno venden acciones, en otro dólares, en otro barriles de petróleo. Saber en qué pasillo estás te dice qué riesgos corres.',
        },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada tarjeta para ver un ejemplo.',
          cards: [
            {
              icon: 'fa-solid fa-building',
              title: 'Renta variable',
              tag: 'Acciones',
              front: 'Compras un pedacito de una empresa.',
              back: 'Si la empresa crece, tu parte puede valer más; si le va mal, puede valer menos. Ejemplo: una acción de Apple.',
            },
            {
              icon: 'fa-solid fa-file-invoice-dollar',
              title: 'Renta fija',
              tag: 'Bonos y CETES',
              front: 'Le prestas dinero a un gobierno o empresa y te paga intereses.',
              back: 'Sabes de antemano cuánto te van a pagar y cuándo. Ejemplo: CETES a 28, 91, 182 o 364 días.',
            },
            {
              icon: 'fa-solid fa-basket-shopping',
              title: 'ETFs',
              front: 'Un fondo que junta muchos activos y cotiza como una sola acción.',
              back: 'Con una compra tienes un poquito de muchas empresas. Ejemplo: un ETF que sigue a las 100 tecnológicas más grandes.',
            },
            {
              icon: 'fa-solid fa-dollar-sign',
              title: 'Forex',
              tag: 'Divisas',
              front: 'Se intercambian monedas, como pesos por dólares.',
              back: 'Es el mercado más grande del mundo y funciona las 24 horas entre semana, pasando por Sídney, Tokio, Londres y Nueva York.',
            },
            {
              icon: 'fa-solid fa-oil-well',
              title: 'Commodities',
              tag: 'Materias primas',
              front: 'Productos básicos como petróleo, oro, maíz o café.',
              back: 'Su precio depende mucho de la oferta, el clima, la guerra o la economía. Ejemplo: el barril de crudo WTI.',
            },
          ],
        },
        { type: 'step', title: 'Clasifica cada instrumento' },
        {
          type: 'sort',
          prompt: '¿A qué categoría pertenece cada uno?',
          bins: [
            { id: 'variable', label: 'Renta variable', icon: 'fa-solid fa-building' },
            { id: 'fija', label: 'Renta fija', icon: 'fa-solid fa-file-invoice-dollar' },
            { id: 'commodity', label: 'Commodity', icon: 'fa-solid fa-oil-well' },
            { id: 'derivado', label: 'Derivado', icon: 'fa-solid fa-file-signature' },
          ],
          items: [
            { text: 'Una acción de Apple', bin: 'variable', why: 'Es una parte del capital de una empresa.' },
            { text: 'CETES a 28 días', bin: 'fija', why: 'Es un préstamo al gobierno mexicano con rendimiento conocido.' },
            { text: 'Un barril de crudo WTI', bin: 'commodity', why: 'Es una materia prima estandarizada.' },
            { text: 'Un bono del Tesoro de EE. UU. a 10 años', bin: 'fija', why: 'Es deuda del gobierno estadounidense que paga intereses.' },
            { text: 'Un contrato de futuros de maíz', bin: 'derivado', why: 'No es el maíz: es un contrato cuyo valor depende del precio del maíz.' },
          ],
        },
        {
          type: 'more',
          title: 'Para saber más: ¿a qué hora abre cada mercado? (hora del centro de México)',
          paragraphs: ['Como Estados Unidos cambia de horario en verano y México ya no, los horarios de las bolsas de EE. UU. se mueven una hora durante el año.'],
          table: {
            header: ['Mercado', 'Horario habitual'],
            rows: [
              ['Acciones de EE. UU. (NYSE y NASDAQ)', 'Lunes a viernes, 8:30 a 15:00 en invierno; 7:30 a 14:00 cuando EE. UU. está en horario de verano'],
              ['Divisas (Forex)', 'Continuo de domingo por la tarde a viernes por la tarde'],
              ['Criptoactivos', 'Las 24 horas, los 365 días'],
            ],
          },
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué compras cuando compras una acción?',
              options: ['Un préstamo al gobierno', 'Una parte de una empresa', 'Un barril de petróleo', 'Un contrato que vence'],
              answer: 1,
              explanation: 'Las acciones son renta variable: representan una parte del capital de la empresa.',
            },
            {
              prompt: '¿Qué tipo de instrumento son los CETES?',
              options: ['Renta variable', 'Renta fija', 'Commodity', 'Criptoactivo'],
              answer: 1,
              explanation: 'Son deuda del gobierno: le prestas dinero y te paga un rendimiento conocido.',
            },
          ],
        },
      ],
    },
    {
      id: 'spot-corto',
      kicker: 'CAPÍTULO 2',
      title: 'Comprar al contado y vender en corto',
      icon: 'fa-solid fa-arrows-up-down',
      blocks: [
        { type: 'step', title: 'Spot: compras y es tuyo' },
        {
          type: 'simple',
          text: 'En el mercado [[spot]] compras el activo y pasa a ser tuyo. Solo ganas si su precio sube.',
          example: 'Si compras una acción a $180 y baja a $170, pierdes $10 en papel, pero la acción sigue siendo tuya y puede recuperarse.',
        },
        {
          type: 'text',
          paragraphs: ['A comprar esperando que suba se le llama ir [[largo|long]]. En el mercado spot, esa es la única dirección posible.'],
        },
        { type: 'step', title: 'Venta en corto: vender lo que no tienes' },
        {
          type: 'simple',
          text: 'En una [[venta en corto|short]] pides prestado un activo, lo vendes hoy y esperas recomprarlo más barato para devolverlo.',
          example: 'Te prestan una consola que hoy vale $10,000 y la vendes. Si la semana que viene cuesta $8,000, compras otra, la devuelves y te quedan $2,000. Si sube a $13,000, pierdes $3,000.',
        },
        {
          type: 'calc',
          prompt: 'Tomas prestadas 100 acciones, las vendes a $50 cada una y después las recompras a $42. ¿Cuál es tu ganancia bruta?',
          data: ['Acciones: 100', 'Precio de venta: $50', 'Precio de recompra: $42'],
          answer: 800,
          tolerance: 0.5,
          prefix: '$',
          hint: 'En corto ganas la diferencia entre el precio al que vendiste y el precio al que recompraste, por cada acción.',
          solution: ['Ganancia por acción = $50 − $42 = $8', 'Ganancia total = 100 × $8 = $800', 'Antes de comisiones y del costo del préstamo'],
        },
        {
          type: 'warning',
          title: 'El riesgo del corto no tiene techo',
          text: 'Si compras, lo más que puedes perder es lo que pagaste. Si vendes en corto y el precio sube sin parar, tu pérdida puede seguir creciendo. Además, pedir prestado tiene un costo.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Vendiste en corto a $50. ¿Qué te conviene que pase con el precio?',
              options: ['Que suba', 'Que baje', 'Que no se mueva nunca', 'Da igual'],
              answer: 1,
              explanation: 'Ganas si puedes recomprar más barato de lo que vendiste.',
            },
            {
              prompt: 'En el mercado spot puedes…',
              options: ['Solo ganar si el precio sube', 'Ganar si el precio baja', 'Pedir prestado sin límite', 'Operar sin tener el activo'],
              answer: 0,
              explanation: 'En spot compras el activo real, así que solo ganas si sube (posición larga).',
            },
          ],
        },
      ],
    },
    {
      id: 'derivados',
      kicker: 'CAPÍTULO 3',
      title: 'Los derivados',
      icon: 'fa-solid fa-file-signature',
      blocks: [
        { type: 'step', title: 'Contratos sobre otro activo' },
        {
          type: 'simple',
          text: 'Un [[derivado|derivados]] es un contrato cuyo valor depende del precio de otra cosa, llamada [[subyacente]].',
          example: 'Un agricultor acuerda hoy vender su maíz en seis meses a un precio fijo. Ese acuerdo vale más o menos según lo que pase con el precio del maíz.',
        },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada tarjeta.',
          cards: [
            {
              icon: 'fa-solid fa-calendar-check',
              title: 'Futuros',
              front: 'Contrato estandarizado para comprar o vender en una fecha futura.',
              back: 'Se negocia en bolsa y las dos partes están obligadas a cumplir al vencimiento.',
            },
            {
              icon: 'fa-solid fa-handshake',
              title: 'Forwards',
              front: 'Parecido a un futuro, pero es un acuerdo privado entre dos partes.',
              back: 'Se negocia fuera de bolsa ([[OTC|otc]]), con condiciones a la medida y más riesgo de que la otra parte no cumpla.',
            },
            {
              icon: 'fa-solid fa-right-left',
              title: 'Swaps',
              front: 'Intercambio de flujos de dinero futuros.',
              back: 'Por ejemplo, cambiar pagos de una tasa de interés variable por una fija, o pagos en una moneda por otra.',
            },
            {
              icon: 'fa-solid fa-ticket',
              title: 'Opciones',
              front: 'Pagas una [[prima]] por un derecho, no una obligación.',
              back: 'Una Call te da derecho a comprar a un precio fijado; una Put, derecho a vender. Si no te conviene, no la usas y solo pierdes la prima.',
            },
            {
              icon: 'fa-solid fa-clone',
              title: 'CFDs',
              front: 'Contrato por diferencia que copia el precio de un activo.',
              back: 'Ganas o pierdes la diferencia de precio sin ser dueño del activo. Suelen usar apalancamiento, lo que multiplica las pérdidas.',
            },
          ],
        },
        { type: 'step', title: 'Une cada derivado' },
        {
          type: 'match',
          prompt: 'Une cada contrato con su característica principal.',
          pairs: [
            { left: 'Futuro', right: 'Obligación para ambas partes, negociado en bolsa' },
            { left: 'Forward', right: 'Acuerdo privado fuera de bolsa (OTC)' },
            { left: 'Swap', right: 'Intercambio de pagos futuros, como tasas o divisas' },
            { left: 'Opción', right: 'Derecho sin obligación a cambio de una prima' },
            { left: 'CFD', right: 'Copia el precio sin darte la propiedad del activo' },
          ],
        },
        { type: 'step', title: 'Laboratorio: spot, corto y opción' },
        { type: 'widget', widget: 'option-lab' },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cuál es la diferencia esencial entre un futuro y una opción?',
              options: [
                'En el futuro ambas partes están obligadas; en la opción el comprador tiene un derecho, no una obligación',
                'El futuro siempre gana dinero',
                'La opción no tiene costo',
                'No hay diferencia',
              ],
              answer: 0,
              explanation: 'Por eso en la opción pagas una prima: compras un derecho que puedes no usar.',
            },
            {
              prompt: 'Compraste una Call con prima de $5. Al vencer, el precio quedó debajo del precio de ejercicio. ¿Cuánto pierdes?',
              options: ['Nada', 'Solo la prima de $5', 'Todo lo que bajó la acción', 'Una cantidad ilimitada'],
              answer: 1,
              explanation: 'No ejerces tu derecho y tu pérdida máxima es la prima que pagaste.',
            },
          ],
        },
      ],
    },
    {
      id: 'caso',
      kicker: 'CAPÍTULO 4',
      title: 'Lo que enseña la historia',
      icon: 'fa-solid fa-landmark',
      blocks: [
        { type: 'step', title: 'Aprende de un caso real' },
        {
          type: 'case',
          icon: 'fa-solid fa-building-circle-xmark',
          title: 'Enron (2001)',
          story:
            'Enron era una de las empresas de energía más grandes de Estados Unidos. Escondía deudas enormes con contabilidad engañosa y con contratos y empresas fuera de su balance. El inversionista Jim Chanos revisó sus números, sospechó y vendió en corto sus acciones antes de que la empresa quebrara a finales de 2001.',
          flags: [
            'Sus ganancias en papel crecían, pero el efectivo real que generaba no acompañaba.',
            'Usaba contratos y empresas complejas fuera de su balance que casi nadie entendía.',
            'Valuaba contratos a largo plazo con ganancias futuras supuestas, no con dinero ya cobrado.',
          ],
          lesson: 'La venta en corto también sirve para detectar fraudes. Y los derivados son herramientas útiles, pero si nadie entiende un contrato, es una señal de alerta.',
        },
        {
          type: 'warning',
          title: 'Aviso de riesgo',
          text: 'Los derivados y la venta en corto pueden generar pérdidas mayores a lo que invertiste, sobre todo con apalancamiento. Este contenido es educativo y no es asesoría financiera. Antes de usarlos, practica en simulador y entiende el contrato completo.',
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo distinguir entre renta variable, renta fija, ETFs, Forex y commodities.',
      'Entiendo la diferencia entre comprar en spot y vender en corto.',
      'Sé calcular la ganancia o pérdida de una venta en corto.',
      'Puedo explicar qué es un futuro, un forward, un swap, una opción y un CFD.',
      'Sé por qué en una opción mi pérdida máxima es la prima.',
    ],
    practice: [
      {
        title: 'Compara instrumentos reales',
        text: 'Busca en la página de CETES Directo cuánto pagan hoy los CETES a 28 días y compáralo con lo que subió o bajó un ETF en el último año.',
        url: 'https://www.cetesdirecto.com',
        urlLabel: 'Ir a CETES Directo',
      },
    ],
    sources: [{ label: 'CETES Directo (Gobierno de México)', url: 'https://www.cetesdirecto.com' }],
  },
  glossary: {
    short: { term: 'Venta en corto', definition: 'Vender un activo prestado esperando recomprarlo más barato para devolverlo y quedarte con la diferencia.' },
    derivados: { term: 'Derivado', definition: 'Contrato cuyo valor depende del precio de otro activo, llamado subyacente.' },
    subyacente: { term: 'Subyacente', definition: 'El activo del que depende el valor de un derivado: una acción, una moneda, el maíz, etc.' },
    spot: { term: 'Mercado spot', definition: 'Mercado al contado: compras el activo y pasa a ser tuyo en ese momento.' },
    long: { term: 'Posición larga (long)', definition: 'Comprar esperando que el precio suba.' },
    otc: { term: 'OTC', definition: 'Over the counter: operaciones privadas fuera de una bolsa organizada.' },
    prima: { term: 'Prima', definition: 'Lo que pagas por comprar una opción. Es tu pérdida máxima si decides no usarla.' },
  },
}
