import type { RichLessonContent } from './richLessonTypes'

export const LESSON_21: RichLessonContent = {
  id: '2.1',
  hook: {
    title: 'El dólar que «casi no se movió»',
    text: 'Trabajas en una importadora de Monterrey y necesitas comprar dólares. Al final del día un colega te dice: «Tranquilo, abrió en $19.50 y cerró en $19.60, casi ni se movió». Pero a las 10 de la mañana salió un dato económico inesperado, el dólar saltó a $20.40, luego se desplomó hasta $19.10 al mediodía y apenas antes del cierre regresó a $19.60.',
    question: {
      prompt: 'Si solo miras la apertura y el cierre, ¿qué te pierdes?',
      options: [
        'Nada importante: lo que cuenta es dónde terminó',
        'Los extremos del día: el salto a $20.40 y la caída a $19.10',
        'Solo el volumen, porque el precio sí queda completo',
        'El nombre de la moneda',
      ],
      answer: 1,
      explanation:
        'Hubo euforia, pánico y una pelea fuerte entre compradores y vendedores que el cierre por sí solo esconde. En esta lección aprenderás a leer toda esa historia en una sola figura: la [[vela japonesa|vela]].',
    },
  },
  chapters: [
    {
      id: 'ohlc',
      kicker: 'CAPÍTULO 1',
      title: 'Los cuatro precios de cada sesión',
      icon: 'fa-solid fa-chart-column',
      blocks: [
        { type: 'step', title: 'OHLC: el resumen de una sesión' },
        {
          type: 'simple',
          text: 'Un gráfico financiero es como el electrocardiograma del mercado: resume, periodo por periodo, quién ganó la pelea entre compradores y vendedores.',
          example: 'En lugar de dibujar miles de operaciones de un día, se guardan solo cuatro precios: con cuál empezó, el más alto, el más bajo y con cuál terminó.',
        },
        {
          type: 'text',
          paragraphs: [
            'Esos cuatro precios se conocen como [[OHLC|ohlc]], por sus siglas en inglés: Open (apertura), High (máximo), Low (mínimo) y Close (cierre). Sirven para cualquier periodo: un minuto, una hora, un día o una semana.',
            'La forma más popular de dibujarlos es la [[vela japonesa|vela]]. Sus raíces se asocian al comercio de arroz en Japón en el siglo XVIII, con el comerciante Munehisa Homma, y Steve Nison la difundió en Occidente a finales del siglo XX.',
          ],
        },
        {
          type: 'match',
          prompt: 'Une cada letra de OHLC con lo que significa.',
          pairs: [
            { left: 'Open', right: 'El primer precio negociado en el periodo' },
            { left: 'High', right: 'El precio más alto que se alcanzó' },
            { left: 'Low', right: 'El precio más bajo que se alcanzó' },
            { left: 'Close', right: 'El último precio al terminar el periodo' },
          ],
        },
        { type: 'step', title: 'Cuerpo y mechas' },
        {
          type: 'text',
          paragraphs: [
            'Una vela tiene dos partes. El [[cuerpo]] es el rectángulo que va de la apertura al cierre. Si cerró arriba de donde abrió, es verde (alcista): ganaron los compradores. Si cerró abajo, es roja (bajista): ganaron los vendedores.',
            'Las [[mechas|mecha]] son las líneas delgadas que llegan hasta el máximo y el mínimo. Muestran precios que el mercado visitó pero rechazó antes del cierre.',
            'Un detalle que confunde a muchos: en una vela verde el cierre está arriba del cuerpo y la apertura abajo. En una vela roja es al revés: la apertura arriba y el cierre abajo.',
          ],
        },
        { type: 'widget', widget: 'candle-lab' },
        {
          type: 'warning',
          title: 'Trampa frecuente: juzgar la vela solo por su color',
          text: 'El color solo compara la apertura con el cierre. Ejemplo: una vela abre en $100, baja hasta $85 y cierra en $99. Es roja, pero su mecha inferior mide $14 de un rango de $15 (93%): los compradores defendieron con fuerza los precios bajos.',
        },
        { type: 'step', title: 'Encuéntralo en la gráfica' },
        {
          type: 'chart',
          prompt: 'En esta gráfica diaria hay una vela roja que, en realidad, muestra un fuerte rechazo comprador. Tócala.',
          chart: {
            candles: [
              { o: 104, h: 104.26, l: 102.15, c: 102.5 },
              { o: 102.5, h: 103.6, l: 102.25, c: 103.4 },
              { o: 103.4, h: 103.9, l: 100.91, c: 101.2 },
              { o: 101.2, h: 101.38, l: 99.39, c: 99.8 },
              { o: 99.8, h: 100.77, l: 99.64, c: 100.6 },
              { o: 100.6, h: 101.07, l: 98.78, c: 99.1 },
              { o: 99.2, h: 99.35, l: 94.6, c: 99.0 },
              { o: 98.7, h: 100.57, l: 98.47, c: 100.2 },
              { o: 100.2, h: 101.83, l: 99.81, c: 101.5 },
              { o: 101.5, h: 103.1, l: 101.14, c: 102.8 },
            ],
          },
          answer: [6],
          hint: 'Busca la vela con un cuerpo muy pequeño y una mecha inferior muy larga.',
          explanation: 'Su cuerpo es diminuto, pero su mecha inferior bajó hasta $94.60 y el precio regresó casi a la apertura. Después de esa vela el precio empezó a subir.',
        },
        {
          type: 'calc',
          prompt: 'Una acción mexicana registra apertura $62, máximo $70, mínimo $60 y cierre $68. ¿Cuánto mide su mecha superior?',
          data: ['Apertura: $62', 'Máximo: $70', 'Mínimo: $60', 'Cierre: $68'],
          answer: 2,
          tolerance: 0.01,
          prefix: '$',
          hint: 'Primero decide el color: el cierre quedó arriba de la apertura. En una vela verde, la mecha superior va del cierre al máximo.',
          solution: ['Cierre $68 > apertura $62, así que es verde', 'Cuerpo = $68 − $62 = $6', 'Mecha superior = $70 − $68 = $2', 'Mecha inferior = $62 − $60 = $2'],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Una vela abre en $200, sube a $220, no baja de $200 y cierra en $202. ¿Qué cuenta su larga mecha superior?',
              options: [
                'Que los compradores dominaron sin oposición',
                'Que hubo un fuerte rechazo vendedor en la parte alta, aunque cerró verde',
                'Que no hubo operaciones arriba de $202',
                'Que la vela es roja',
              ],
              answer: 1,
              explanation: 'La mecha superior mide $18 de un rango de $20: el 90%. Los vendedores rechazaron con fuerza los precios altos.',
            },
            {
              prompt: 'En una vela roja, ¿qué precio está en la parte de arriba del cuerpo?',
              options: ['El cierre', 'La apertura', 'El máximo', 'El mínimo'],
              answer: 1,
              explanation: 'En una vela roja el precio bajó: empezó arriba (apertura) y terminó abajo (cierre).',
            },
          ],
        },
      ],
    },
    {
      id: 'tipos',
      kicker: 'CAPÍTULO 2',
      title: 'Cinco formas de ver el mismo mercado',
      icon: 'fa-solid fa-layer-group',
      blocks: [
        { type: 'step', title: 'Los cinco tipos de gráfico' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada tarjeta para ver su ventaja y su límite.',
          cards: [
            {
              icon: 'fa-solid fa-chart-line',
              title: 'Líneas',
              front: 'Une solo los precios de cierre de cada periodo.',
              back: 'Ventaja: limpia el ruido y muestra la tendencia general. Límite: esconde los máximos y mínimos de cada sesión.',
            },
            {
              icon: 'fa-solid fa-grip-lines-vertical',
              title: 'Barras (OHLC)',
              front: 'Una línea vertical del mínimo al máximo, con una marca a la izquierda (apertura) y otra a la derecha (cierre).',
              back: 'Ventaja: tiene los mismos cuatro datos que la vela. Límite: cuesta más leer de un vistazo quién ganó.',
            },
            {
              icon: 'fa-solid fa-chart-column',
              title: 'Velas japonesas',
              front: 'Rellena el espacio entre apertura y cierre con color y dibuja las mechas.',
              back: 'Ventaja: es el estándar para leer la pelea entre compradores y vendedores. Límite: en mercados de lado se ven muchos cambios de color.',
            },
            {
              icon: 'fa-solid fa-wave-square',
              title: 'Heikin Ashi',
              front: 'Velas calculadas con promedios. Su nombre significa «barra promedio» en japonés.',
              back: 'Ventaja: suaviza el ruido y deja ver la tendencia. Límite: su apertura y su cierre no son precios reales.',
            },
            {
              icon: 'fa-solid fa-cubes',
              title: 'Renko',
              front: 'Dibuja «ladrillos» solo cuando el precio recorre una distancia mínima. Ignora el tiempo.',
              back: 'Ventaja: elimina los periodos sin movimiento. Límite: oculta cuánto tiempo pasó y sus precios también son construidos.',
            },
          ],
        },
        { type: 'step', title: 'Precios reales y precios calculados' },
        {
          type: 'text',
          paragraphs: [
            'Heikin Ashi calcula cada vela con estas reglas: el cierre es el promedio de los cuatro precios del periodo, y la apertura es el punto medio de la vela anterior. Por eso sus colores cambian menos y la tendencia se ve más limpia.',
            'Renko funciona distinto: si eliges ladrillos de $50, solo dibuja uno nuevo cuando el precio avanza $50 más. Para dibujar un ladrillo en la dirección contraria, el precio necesita recorrer el doble: 2 ladrillos desde el extremo del último.',
          ],
        },
        {
          type: 'formula',
          title: 'Cómo se calcula una vela Heikin Ashi',
          formula: 'Cierre HA = (Apertura + Máximo + Mínimo + Cierre) ÷ 4',
          parts: [
            { symbol: 'Apertura HA', meaning: '(Apertura HA anterior + Cierre HA anterior) ÷ 2' },
            { symbol: 'Máximo HA', meaning: 'el mayor entre el máximo real, la apertura HA y el cierre HA' },
            { symbol: 'Mínimo HA', meaning: 'el menor entre el mínimo real, la apertura HA y el cierre HA' },
          ],
          note: 'Como son promedios, los precios de Heikin Ashi no existen en el libro de órdenes.',
        },
        { type: 'widget', widget: 'heikin-lab' },
        { type: 'step', title: '¿Precio real o calculado?' },
        {
          type: 'sort',
          prompt: '¿Qué gráfico muestra precios reales en los que podrías ejecutar una orden, y cuál muestra precios calculados?',
          bins: [
            { id: 'real', label: 'Precios reales', icon: 'fa-solid fa-circle-check' },
            { id: 'synthetic', label: 'Precios calculados', icon: 'fa-solid fa-calculator' },
          ],
          items: [
            { text: 'Velas japonesas', bin: 'real', why: 'Sus cuatro precios son operaciones que sí ocurrieron.' },
            { text: 'Barras OHLC', bin: 'real', why: 'Tienen exactamente los mismos datos que una vela.' },
            { text: 'Líneas de cierre', bin: 'real', why: 'Cada punto es un cierre real, aunque falten máximos y mínimos.' },
            { text: 'Heikin Ashi', bin: 'synthetic', why: 'Su apertura y su cierre son promedios.' },
            { text: 'Renko', bin: 'synthetic', why: 'Sus ladrillos se construyen con distancias fijas, no con precios del periodo.' },
          ],
        },
        { type: 'step', title: 'Ladrillos Renko' },
        {
          type: 'calc',
          prompt: 'Usas un gráfico Renko con ladrillos de $50 MXN. El último ladrillo alcista cerró en $500 MXN. ¿A qué precio debe bajar para que aparezca el primer ladrillo bajista?',
          data: ['Tamaño del ladrillo: $50 MXN', 'Último ladrillo alcista: cerró en $500 MXN', 'Regla: para cambiar de dirección se necesitan 2 ladrillos'],
          answer: 400,
          tolerance: 0.5,
          prefix: '$',
          hint: 'Para cambiar de dirección, el precio debe recorrer 2 ladrillos desde el extremo del último.',
          solution: ['Distancia para revertir = 2 × $50 = $100', 'Precio necesario = $500 − $100 = $400 MXN'],
        },
        {
          type: 'warning',
          title: 'Nunca pongas órdenes leyendo Heikin Ashi o Renko',
          text: 'Úsalos como filtro para ver la tendencia, pero consulta siempre velas normales antes de colocar una orden límite o un stop-loss. Sus precios no son los del mercado.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué tipo de gráfico ignora por completo el paso del tiempo?',
              options: ['Líneas', 'Heikin Ashi', 'Renko', 'Velas japonesas'],
              answer: 2,
              explanation: 'Renko solo dibuja un ladrillo cuando el precio recorre la distancia mínima, sin importar cuánto tiempo tarde.',
            },
            {
              prompt: 'Un operador pone una orden de venta en $412 porque ese fue el cierre de una vela Heikin Ashi, pero el cierre real fue $398. ¿Qué error cometió?',
              options: ['Usó escala logarítmica', 'Confundió un precio promedio con un precio real del mercado', 'Leyó mal el gráfico de líneas', 'Ninguno: Heikin Ashi muestra precios reales'],
              answer: 1,
              explanation: 'El cierre de Heikin Ashi es un promedio. Para precios de ejecución hay que mirar velas normales.',
            },
          ],
        },
      ],
    },
    {
      id: 'escalas',
      kicker: 'CAPÍTULO 3',
      title: 'La regla con la que mides',
      icon: 'fa-solid fa-ruler-vertical',
      blocks: [
        { type: 'step', title: 'Lineal contra logarítmica' },
        {
          type: 'simple',
          text: 'Compras algo en $10,000 y sube a $20,000: duplicaste tu dinero. Años después vale $1,000,000 y sube a $1,010,000: avanzó apenas 1%. En pesos, los dos saltos valen $10,000, pero no significan lo mismo.',
          example: 'Si dibujas los dos saltos con una regla de centímetros fijos, ocupan la misma altura en la pantalla. Esa es la trampa de la escala lineal.',
        },
        {
          type: 'text',
          paragraphs: [
            'En la [[escala lineal|lineal]], la misma distancia en pantalla vale la misma cantidad de dinero: subir de $1 a $2 (+100%) mide lo mismo que subir de $100 a $101 (+1%). Para gráficas de pocos días funciona bien.',
            'En la [[escala logarítmica|logaritmica]], la misma distancia vale el mismo porcentaje: subir de $1 a $2, de $10 a $20 o de $100 a $200 (todos +100%) mide lo mismo. Es la indicada para históricos de muchos años, como índices bursátiles o Bitcoin.',
          ],
        },
        { type: 'widget', widget: 'scale-lab' },
        {
          type: 'calc',
          prompt: 'En un gráfico de 8 años, el tramo de $500 a $550 MXN mide lo mismo que el tramo de $50 a $100 MXN. ¿Qué porcentaje subió el tramo de $500 a $550?',
          data: ['Tramo A: de $50 a $100 MXN', 'Tramo B: de $500 a $550 MXN'],
          answer: 10,
          tolerance: 0.05,
          suffix: '%',
          hint: 'Divide lo que subió entre el precio inicial y multiplica por 100.',
          solution: [
            'Tramo B: ($550 − $500) ÷ $500 × 100 = 10%',
            'Tramo A: ($100 − $50) ÷ $50 × 100 = 100%',
            'En escala lineal miden igual, aunque uno subió diez veces más en porcentaje. En escala logarítmica, el tramo A se vería mucho más alto.',
          ],
        },
        { type: 'step', title: 'Caso real: las puntocom' },
        {
          type: 'case',
          icon: 'fa-solid fa-landmark',
          title: 'La burbuja de las puntocom (2000–2002)',
          story:
            'El índice NASDAQ Composite cerró en su máximo de 5,048.62 puntos el 10 de marzo de 2000. Cuando estalló la burbuja de las empresas de internet, cayó hasta 1,114.11 puntos el 9 de octubre de 2002: una pérdida cercana al 78%. Muchas empresas desaparecieron y miles de inversionistas perdieron casi todo.',
          flags: [
            'En una gráfica lineal que llegue hasta hoy, esa caída parece una pequeña ondulación porque los precios recientes son mucho más altos.',
            'En escala logarítmica la caída recupera su tamaño real: perder 78% se ve igual de grave en cualquier época.',
            'Leer históricos largos en escala lineal hace creer que el riesgo del pasado fue pequeño.',
          ],
          lesson: 'Para mirar años o décadas, usa escala logarítmica. Para el corto plazo, la lineal funciona bien.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Por qué conviene la escala logarítmica para ver 20 años de Bitcoin?',
              options: [
                'Porque cambia los precios de cierre',
                'Porque mide los movimientos en porcentaje y no deja que los precios altos de hoy aplasten el pasado',
                'Porque elimina las mechas',
                'Porque solo muestra los cierres',
              ],
              answer: 1,
              explanation: 'En escala logarítmica cada distancia vertical equivale al mismo cambio porcentual.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo leer los cuatro precios de una vela y decir de qué color es.',
      'Puedo medir el cuerpo y las mechas, y explicar qué cuenta una mecha larga.',
      'Conozco los cinco tipos de gráfico y sé cuáles muestran precios calculados.',
      'Sé cuándo usar escala lineal y cuándo escala logarítmica.',
    ],
    practice: [
      {
        title: 'Lee tu primera vela real',
        text: 'Abre la gráfica semanal de un índice como el S&P/BMV IPC y anota los cuatro precios OHLC de la última vela cerrada. Calcula su cuerpo y sus mechas.',
      },
      {
        title: 'Cambia la escala',
        text: 'Abre la gráfica de Bitcoin desde 2013 y alterna entre escala lineal y logarítmica. Anota qué caídas «aparecen» al cambiar.',
      },
      {
        title: 'Compara en una fase lateral',
        text: 'Busca un periodo en que el precio se movió de lado y compara cuántas veces cambia de color con velas normales y con Heikin Ashi.',
      },
    ],
    sources: [],
  },
  glossary: {
    ohlc: { term: 'OHLC', definition: 'Open, High, Low, Close: apertura, máximo, mínimo y cierre de un periodo.' },
    vela: { term: 'Vela japonesa', definition: 'Figura que dibuja los cuatro precios de un periodo con un cuerpo de color y dos mechas.' },
    cuerpo: { term: 'Cuerpo', definition: 'El rectángulo de la vela, entre el precio de apertura y el de cierre.' },
    mecha: { term: 'Mecha', definition: 'Línea delgada que va del cuerpo al máximo o al mínimo. Muestra precios que se visitaron y se rechazaron.' },
    lineal: { term: 'Escala lineal', definition: 'La misma distancia vertical equivale a la misma cantidad de dinero.' },
    logaritmica: { term: 'Escala logarítmica', definition: 'La misma distancia vertical equivale al mismo cambio en porcentaje.' },
  },
}
