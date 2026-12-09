import type { RichLessonContent } from './richLessonTypes'

export const LESSON_12: RichLessonContent = {
  id: '1.2',
  hook: {
    title: 'Lo que le pasó a Carlos',
    text: 'Carlos abre una app regulada para comprar Bitcoin. En pantalla ve $1,200,000 MXN por BTC y pulsa «Comprar ahora». Al revisar su comprobante descubre que su compra se cerró a $1,209,600 MXN por BTC y que la comisión fue más alta de lo que esperaba. No fue un error de la app ni un cobro oculto: así funciona por dentro un mercado.',
    question: {
      prompt: '¿Por qué crees que Carlos pagó más que el precio que veía en pantalla?',
      options: [
        'La app le cobró un impuesto escondido',
        'Al pedir compra inmediata, su orden tomó las ofertas de venta disponibles, que eran más caras',
        'El precio de pantalla siempre es falso',
        'Bitcoin cambia de precio solo cuando alguien compra con app',
      ],
      answer: 1,
      explanation:
        'Al comprar «ya», su orden se llenó con las ofertas de venta que había en el [[libro de órdenes|order-book]], pagando el [[spread]] y un poco de [[deslizamiento|slippage]]. En esta lección vas a ver exactamente cómo pasa.',
    },
  },
  chapters: [
    {
      id: 'precio',
      kicker: 'CAPÍTULO 1',
      title: 'Cómo nace un precio',
      icon: 'fa-solid fa-scale-balanced',
      blocks: [
        { type: 'step', title: 'Una subasta que nunca se detiene' },
        {
          type: 'simple',
          text: 'El precio no lo pone el exchange: sale de una subasta continua entre gente que quiere comprar y gente que quiere vender.',
          example:
            'Es como un mercado de abastos: de un lado los compradores gritan cuánto ofrecen por kilo y del otro los vendedores dicen en cuánto lo dejan. Cuando los dos lados coinciden, hay venta.',
        },
        {
          type: 'text',
          paragraphs: [
            'Las ofertas de compra se llaman [[Bid|bid]] y las de venta se llaman [[Ask|ask]]. Todas las que todavía no se cierran se anotan en una pizarra pública: el [[libro de órdenes|order-book]].',
            'Por ejemplo, en el par BTC/MXN alguien ofrece pagar $1,199,500 por BTC y otro $1,199,000 (Bid, en verde). Del otro lado, un vendedor pide $1,200,500 y otro $1,201,000 (Ask, en rojo). Mientras nadie acepte el precio del otro, las órdenes se quedan esperando.',
            'Un programa llamado [[motor de emparejamiento|matching]] cruza las órdenes en cuanto coinciden. Así se forma, segundo a segundo, el precio que ves en la gráfica.',
          ],
        },
        { type: 'step', title: 'Las piezas del libro' },
        {
          type: 'match',
          prompt: 'Une cada pieza del mercado con lo que hace.',
          pairs: [
            { left: 'Bid (verde)', right: 'La oferta de compra más alta en ese momento' },
            { left: 'Ask (rojo)', right: 'La oferta de venta más baja en ese momento' },
            { left: 'Libro de órdenes', right: 'La lista de órdenes que esperan cerrarse' },
            { left: 'Gráfico de profundidad', right: 'Dibuja cuánto volumen hay en cada escalón de precio' },
            { left: 'Motor de emparejamiento', right: 'Cruza automáticamente compras y ventas que coinciden' },
          ],
        },
        {
          type: 'myths',
          items: [
            {
              myth: 'El libro de órdenes muestra las compras y ventas que ya se hicieron.',
              truth: 'Muestra órdenes pendientes, que todavía esperan a alguien del otro lado. Las operaciones ya hechas se ven en el historial.',
            },
            {
              myth: 'Si el último precio fue $60,000, puedo comprar cualquier cantidad a $60,000.',
              truth: 'Solo puedes comprar a ese precio la cantidad que haya disponible en ese escalón. Lo demás sale más caro.',
            },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'En un libro, el mejor Bid es $1,199,500 y el mejor Ask es $1,200,500. Si quieres comprar ya mismo, ¿a qué precio compras?',
              options: ['$1,199,500', '$1,200,500', 'Al promedio, $1,200,000', 'Al precio que tú decidas'],
              answer: 1,
              explanation: 'Para comprar de inmediato aceptas el precio del vendedor más barato: el mejor Ask.',
            },
            {
              prompt: '¿Qué muestra el libro de órdenes?',
              options: ['Operaciones ya realizadas', 'Órdenes pendientes de compra y de venta', 'Las noticias del día', 'Las comisiones del exchange'],
              answer: 1,
              explanation: 'Es la pizarra de órdenes que esperan cerrarse, ordenadas por precio.',
            },
          ],
        },
      ],
    },
    {
      id: 'spread',
      kicker: 'CAPÍTULO 2',
      title: 'El spread: el costo de tener prisa',
      icon: 'fa-solid fa-arrows-left-right',
      blocks: [
        { type: 'step', title: 'Qué es el spread' },
        {
          type: 'simple',
          text: 'El [[spread]] es la distancia entre lo más que ofrece un comprador y lo menos que pide un vendedor.',
          example: 'En la casa de cambio del aeropuerto te compran el dólar a $19.50 y te lo venden a $20.50. Esa diferencia de $1.00 es lo que pagas por cambiar al instante.',
        },
        {
          type: 'formula',
          title: 'Spread',
          formula: 'Spread % = (Ask − Bid) ÷ Ask × 100',
          parts: [
            { symbol: 'Ask', meaning: 'El precio de venta más bajo del libro' },
            { symbol: 'Bid', meaning: 'El precio de compra más alto del libro' },
            { symbol: 'Ask − Bid', meaning: 'El spread en dinero (spread nominal)' },
          ],
          note: 'Mide siempre el spread en porcentaje: $20 en Bitcoin puede ser mucho más barato que $0.10 en una moneda pequeña.',
        },
        { type: 'step', title: 'Práctica: calcula el spread' },
        {
          type: 'calc',
          prompt: 'Una criptomoneda poco negociada tiene estos precios. ¿Cuál es su spread porcentual? (redondea a dos decimales)',
          data: ['Mejor Bid: $100.00 USD', 'Mejor Ask: $100.10 USD'],
          answer: 0.1,
          tolerance: 0.006,
          suffix: '%',
          hint: 'Primero resta Ask − Bid. Luego divide ese resultado entre el Ask y multiplica por 100.',
          solution: ['Spread nominal = $100.10 − $100.00 = $0.10', 'Spread % = $0.10 ÷ $100.10 × 100 ≈ 0.10%', 'En Bitcoin ($20 sobre $60,010) es apenas 0.033%: tres veces más barato en porcentaje.'],
        },
        {
          type: 'warning',
          title: 'Ojo con los activos poco negociados',
          text: 'Si compras un token cuyo Bid es $950 y su Ask es $1,000, y lo vendes en ese mismo instante, pierdes 5% sin que el precio se haya movido. Antes de operar, revisa el spread en porcentaje.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Bid $59,990 y Ask $60,010. ¿Cuál es el spread nominal?',
              options: ['$10', '$20', '$60,000', '$120,000'],
              answer: 1,
              explanation: '$60,010 − $59,990 = $20.',
            },
            {
              prompt: '¿Qué indica un spread muy amplio?',
              options: ['Que hay mucha liquidez', 'Que hay poca liquidez y operar al instante sale caro', 'Que el precio va a subir', 'Que no hay comisiones'],
              answer: 1,
              explanation: 'Entre más participantes y profundidad tiene el libro, más estrecho es el spread.',
            },
          ],
        },
      ],
    },
    {
      id: 'ordenes',
      kicker: 'CAPÍTULO 3',
      title: 'Orden Limit u orden Market',
      icon: 'fa-solid fa-sliders',
      blocks: [
        { type: 'step', title: 'Dos formas de comprar' },
        {
          type: 'simple',
          text: 'Con una orden [[Limit|limit]] tú pones el precio y esperas. Con una orden [[Market|market]] aceptas el precio que haya en ese momento.',
          example: 'Es como comprar boletos para un concierto: puedes publicar «pago $1,500» y esperar a que alguien te venda, o ir a la taquilla y pagar lo que cueste ahora.',
        },
        {
          type: 'text',
          paragraphs: [
            'Quien pone una orden Limit deja su orden esperando en el libro y aporta liquidez: se le llama [[Maker|maker]] y suele pagar menos comisión. Quien manda una orden Market se lleva órdenes del libro: se le llama [[Taker|taker]] y paga más.',
            'Ejemplo: quieres comprar $20,000 MXN en ETH y el mejor Ask está en $50,000. Con una Limit en $49,500 tu orden espera; si se llena, pagas una comisión Maker de, por ejemplo, 0.10% ($20). Con una Market compras ya a $50,000 y pagas una comisión Taker de, por ejemplo, 0.25% ($50), además del spread.',
          ],
        },
        {
          type: 'more',
          title: 'Para saber más: comparación completa',
          paragraphs: ['Las comisiones Maker y Taker cambian según cada plataforma y tu volumen. Consulta siempre las tarifas oficiales vigentes.'],
          table: {
            header: ['Criterio', 'Orden Limit (Maker)', 'Orden Market (Taker)'],
            rows: [
              ['Prioridad', 'Controlar el precio exacto', 'Ejecutar de inmediato'],
              ['Efecto en el libro', 'Agrega liquidez y espera', 'Consume liquidez existente'],
              ['Comisión habitual', 'Más baja', 'Más alta'],
              ['Riesgo principal', 'Que nunca se ejecute', 'Pagar spread y sufrir deslizamiento'],
            ],
          },
        },
        { type: 'step', title: 'Semáforo de ejecución' },
        {
          type: 'sort',
          prompt: '¿Qué tipo de orden conviene en cada situación?',
          bins: [
            { id: 'limit', label: 'Orden Limit', icon: 'fa-solid fa-hourglass-half' },
            { id: 'market', label: 'Orden Market', icon: 'fa-solid fa-bolt' },
          ],
          items: [
            {
              text: 'Quieres comprar ETH en un soporte 1.5% abajo del precio actual y no tienes prisa.',
              bin: 'limit',
              why: 'Fijas tu precio de entrada, aportas liquidez y pagas la comisión más baja.',
            },
            {
              text: 'Necesitas cerrar de emergencia una posición porque el precio se desploma.',
              bin: 'market',
              why: 'Cuando salir ya importa más que el precio, pagas la comisión Taker a cambio de ejecución inmediata.',
            },
            {
              text: 'Quieres comprar mucho de un token recién listado con un libro casi vacío.',
              bin: 'limit',
              why: 'Una Market grande en un libro poco profundo se comería niveles muy caros. Conviene dividir la compra en órdenes Limit pequeñas.',
            },
            { text: 'Quieres vender en cuanto el precio llegue a tu objetivo de ganancia.', bin: 'limit', why: 'Programas tu precio de salida de antemano y no tienes que estar viendo la pantalla.' },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cuál es el riesgo principal de una orden Limit?',
              options: ['Pagar mucho spread', 'Que no se ejecute si el precio no llega', 'Sufrir deslizamiento', 'Pagar la comisión más alta'],
              answer: 1,
              explanation: 'Controlas el precio, pero si el mercado no llega a él, tu orden se queda esperando.',
            },
            {
              prompt: 'Un Taker es quien…',
              options: ['Pone órdenes que esperan en el libro', 'Toma liquidez del libro con órdenes a mercado', 'Administra el exchange', 'Solo vende, nunca compra'],
              answer: 1,
              explanation: 'El Taker se lleva las órdenes que ya estaban en el libro; por eso paga más comisión.',
            },
          ],
        },
      ],
    },
    {
      id: 'slippage',
      kicker: 'CAPÍTULO 4',
      title: 'El deslizamiento',
      icon: 'fa-solid fa-person-skiing',
      blocks: [
        { type: 'step', title: 'Qué es el slippage' },
        {
          type: 'simple',
          text: 'El [[deslizamiento|slippage]] pasa cuando tu orden es más grande que lo que hay en el mejor precio: el resto se llena con precios cada vez peores.',
          example: 'Vas por 10 bolillos: los primeros 3 cuestan $2, los siguientes 4 cuestan $3 y los últimos 3 cuestan $4. El letrero decía $2, pero tu precio promedio fue $3 por pieza.',
        },
        {
          type: 'text',
          paragraphs: ['Para anticiparlo, revisa el [[gráfico de profundidad|depth]]: te muestra cuánto volumen hay en cada escalón y cuánto dinero haría falta para mover el precio.'],
        },
        { type: 'step', title: 'Laboratorio: libro de órdenes' },
        { type: 'widget', widget: 'orderbook-lab' },
        { type: 'step', title: 'Práctica: tu precio promedio' },
        {
          type: 'calc',
          prompt: 'Mandas una orden Market para comprar 10 ETH. ¿Cuál es tu precio promedio por ETH?',
          data: ['Nivel 1: 3 ETH a $3,000', 'Nivel 2: 4 ETH a $3,020', 'Nivel 3: 5 ETH a $3,050'],
          answer: 3023,
          tolerance: 0.5,
          prefix: '$',
          hint: 'Llena los 10 ETH nivel por nivel: 3 del primero, 4 del segundo y los 3 que faltan del tercero. Suma lo que pagaste y divide entre 10.',
          solution: ['3 × $3,000 = $9,000', '4 × $3,020 = $12,080', '3 × $3,050 = $9,150', 'Total = $30,230', 'Promedio = $30,230 ÷ 10 = $3,023', 'Slippage = $23 por ETH, $230 en total'],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cuándo aparece el deslizamiento?',
              options: ['Cuando tu orden es más grande que lo disponible en el mejor precio', 'Cuando usas una orden Limit', 'Solo en fines de semana', 'Cuando el exchange se equivoca'],
              answer: 0,
              explanation: 'Al acabarse el primer escalón, el motor sigue llenando tu orden con los siguientes, que son más caros.',
            },
            {
              prompt: '¿Cuál es una buena forma de reducir el slippage en una compra grande?',
              options: ['Usar una sola orden Market enorme', 'Dividir la compra en órdenes Limit', 'Comprar en el horario de menos volumen', 'Ignorar el gráfico de profundidad'],
              answer: 1,
              explanation: 'Con órdenes Limit fraccionadas no barres el libro y controlas tu precio.',
            },
          ],
        },
      ],
    },
    {
      id: 'caso',
      kicker: 'CAPÍTULO 5',
      title: 'Cuando la liquidez desaparece',
      icon: 'fa-solid fa-bolt-lightning',
      blocks: [
        { type: 'step', title: 'Aprende de un caso real' },
        {
          type: 'case',
          icon: 'fa-solid fa-chart-line',
          title: 'El Flash Crash del 6 de mayo de 2010',
          story:
            'En pocos minutos, el índice Dow Jones cayó casi 1,000 puntos (cerca de 9%) y se borró temporalmente cerca de un billón de dólares de valor. Algunas acciones de empresas sólidas llegaron a negociarse a centavos. Minutos después, casi todo se recuperó.',
          flags: [
            'Un fondo vendió 75,000 contratos de futuros con un algoritmo que no tenía un precio mínimo de protección.',
            'Ante tantas ventas, los creadores de mercado retiraron sus órdenes de compra: el libro se quedó casi vacío.',
            'Sin compradores que frenaran la caída, las ventas se llenaron a precios cada vez más bajos: un deslizamiento histórico.',
          ],
          lesson:
            'El precio de pantalla solo vale mientras haya órdenes reales que lo respalden. No mandes órdenes grandes a mercado sin límite de precio, sobre todo en momentos de pánico o noticias.',
        },
        { type: 'step', title: 'Antes de operar de verdad' },
        {
          type: 'warning',
          title: 'Aviso de riesgo',
          text: 'Este contenido es educativo y no es asesoría financiera. La liquidez importa tanto como el precio. Nunca operes con dinero que necesitas para vivir (renta, comida, deudas o fondo de emergencia) y practica primero en un simulador o cuenta demo.',
        },
        {
          type: 'order',
          prompt: 'Ordena los pasos que conviene seguir antes de comprar un activo.',
          steps: [
            'Revisar el spread en porcentaje',
            'Mirar la profundidad del libro para el tamaño que quieres comprar',
            'Decidir el precio que estás dispuesto a pagar',
            'Mandar una orden Limit con ese precio',
            'Revisar en el comprobante el precio promedio y la comisión',
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo explicar qué son el Bid, el Ask y el libro de órdenes.',
      'Sé calcular el spread en dinero y en porcentaje.',
      'Sé cuándo conviene una orden Limit y cuándo una Market.',
      'Puedo calcular el precio promedio de una orden que barre varios niveles.',
      'Entiendo por qué una orden grande a mercado puede salir muy cara.',
    ],
    practice: [
      {
        title: 'Observa un libro de órdenes real',
        text: 'Abre el libro de un par muy negociado y el de uno poco negociado en una plataforma regulada. Compara su spread en porcentaje sin comprar nada.',
      },
    ],
    sources: [{ label: 'CFTC y SEC: informe sobre los eventos del 6 de mayo de 2010', url: 'https://www.sec.gov/files/marketevents-report.pdf' }],
  },
  glossary: {
    bid: { term: 'Bid', definition: 'Oferta de compra: lo máximo que alguien está dispuesto a pagar en ese momento.' },
    ask: { term: 'Ask', definition: 'Oferta de venta: lo mínimo que alguien pide para vender en ese momento.' },
    'order-book': { term: 'Libro de órdenes', definition: 'Lista pública de órdenes de compra y de venta que esperan cerrarse, ordenadas por precio.' },
    spread: { term: 'Spread', definition: 'Diferencia entre el mejor precio de venta (Ask) y el mejor precio de compra (Bid).' },
    slippage: { term: 'Deslizamiento (slippage)', definition: 'Diferencia entre el precio que esperabas y el precio promedio real al que se llenó tu orden.' },
    matching: { term: 'Motor de emparejamiento', definition: 'Programa del exchange que cruza automáticamente las órdenes de compra y venta que coinciden.' },
    limit: { term: 'Orden Limit', definition: 'Orden con un precio fijo que tú eliges; solo se ejecuta si el mercado llega a ese precio.' },
    market: { term: 'Orden Market', definition: 'Orden que se ejecuta de inmediato al mejor precio disponible en el libro.' },
    maker: { term: 'Maker', definition: 'Quien deja órdenes esperando en el libro y así aporta liquidez. Suele pagar menos comisión.' },
    taker: { term: 'Taker', definition: 'Quien toma órdenes que ya estaban en el libro con una orden a mercado. Suele pagar más comisión.' },
    depth: { term: 'Gráfico de profundidad', definition: 'Gráfica del volumen disponible en cada escalón de precio del libro de órdenes.' },
  },
}
