import type { RichLessonContent } from './richLessonTypes'

const BREAKOUT = [
  { o: 146, h: 148.3, l: 145.72, c: 148, v: 1.1 },
  { o: 148, h: 149.59, l: 147.74, c: 149.4, v: 1.3 },
  { o: 149.4, h: 149.62, l: 147.32, c: 147.6, v: 1.2 },
  { o: 147.6, h: 147.86, l: 146.01, c: 146.2, v: 1.0 },
  { o: 146.2, h: 148.39, l: 145.9, c: 148.1, v: 1.1 },
  { o: 148.1, h: 149.46, l: 147.91, c: 149.3, v: 1.2 },
  { o: 149.3, h: 149.53, l: 147.79, c: 148.0, v: 1.3 },
  { o: 148.0, h: 149.87, l: 147.78, c: 149.6, v: 1.0 },
  { o: 149.4, h: 151.4, l: 149.0, c: 149.2, v: 0.72 },
  { o: 149.2, h: 149.45, l: 147.34, c: 147.6, v: 1.1 },
  { o: 147.6, h: 147.83, l: 146.2, c: 146.4, v: 1.0 },
  { o: 146.4, h: 148.48, l: 146.12, c: 148.2, v: 1.2 },
  { o: 148.2, h: 149.92, l: 147.95, c: 149.8, v: 1.3 },
  { o: 149.8, h: 153.4, l: 149.5, c: 153.0, v: 3.6 },
  { o: 153.0, h: 154.83, l: 152.73, c: 154.6, v: 1.5 },
  { o: 154.6, h: 155.0, l: 151.57, c: 152.0, v: 0.9 },
  { o: 152.0, h: 152.22, l: 150.18, c: 150.4, v: 0.85 },
  { o: 150.4, h: 152.2, l: 149.8, c: 151.9, v: 1.1 },
]

const RANGE_LEVELS = [
  { price: 150, label: 'Resist.', tone: 'bad' as const },
  { price: 145.5, label: 'Soporte', tone: 'good' as const },
]

export const LESSON_22: RichLessonContent = {
  id: '2.2',
  hook: {
    title: 'La pelota en el edificio de cristal',
    text: 'Imagina una pelota que rebota dentro de un edificio con pisos y techos de vidrio. Cada vez que sube, choca con el techo del tercer piso; cada vez que baja, rebota en el piso del segundo. Un día sube tan fuerte que rompe el techo y se queda arriba. Ahora ese mismo vidrio que la detenía se convierte en su nuevo piso. Pero a veces la pelota solo asoma la punta por el techo, la gente cree que ya lo rompió… y vuelve a caer.',
    question: {
      prompt: 'En el mercado, ¿qué te ayudaría a saber si el «techo» de verdad se rompió?',
      options: [
        'Que el precio lo toque por unos segundos',
        'Que la vela cierre arriba del techo y que mucha gente participe en ese movimiento',
        'Que una persona en redes diga que ya rompió',
        'Que la vela sea verde, sin importar dónde cierre',
      ],
      answer: 1,
      explanation:
        'Una ruptura confiable necesita dos pruebas: un cierre claro fuera de la zona y un [[volumen]] mayor al normal. Sin eso puede ser una [[falsa ruptura|trampa]]. En esta lección aprenderás a reconocer cada caso.',
    },
  },
  chapters: [
    {
      id: 'estructura',
      kicker: 'CAPÍTULO 1',
      title: 'El esqueleto de la tendencia',
      icon: 'fa-solid fa-stairs',
      blocks: [
        { type: 'step', title: 'Máximos y mínimos' },
        {
          type: 'simple',
          text: 'Una vela sola es una palabra. La secuencia de máximos y mínimos es la oración completa: te dice quién controla el mercado.',
          example: 'Si cada subida llega más alto que la anterior y cada bajada se detiene antes que la anterior, el precio sube como por una escalera.',
        },
        {
          type: 'text',
          paragraphs: [
            'Según los principios clásicos de la teoría de Dow, el precio siempre está en uno de tres estados:',
            '[[Tendencia alcista|alcista]]: máximos más altos (HH, Higher Highs) y mínimos más altos (HL, Higher Lows). Cada caída encuentra compradores antes de llegar al mínimo anterior.',
            '[[Tendencia bajista|bajista]]: máximos más bajos (LH, Lower Highs) y mínimos más bajos (LL, Lower Lows). Cada rebote se queda corto y cada caída llega más abajo.',
            '[[Rango lateral|rango]]: el precio va y viene entre un techo y un piso sin marcar una escalera clara hacia ningún lado.',
          ],
        },
        {
          type: 'chart',
          prompt: 'Esta acción está en tendencia alcista. Toca la vela que marcó el último mínimo más alto (HL).',
          chart: {
            candles: [
              { o: 100, h: 103.51, l: 99.46, c: 103 },
              { o: 103, h: 106.56, l: 102.4, c: 106 },
              { o: 106, h: 108.38, l: 105.58, c: 108 },
              { o: 108, h: 108.25, l: 105.67, c: 106 },
              { o: 106, h: 106.39, l: 103.87, c: 104.2 },
              { o: 104.2, h: 107.55, l: 103.85, c: 107 },
              { o: 107, h: 110.47, l: 106.59, c: 110 },
              { o: 110, h: 112.34, l: 109.65, c: 112 },
              { o: 112, h: 112.29, l: 109.16, c: 109.5 },
              { o: 109.5, h: 109.83, l: 106.73, c: 107.2 },
              { o: 107.2, h: 110.52, l: 106.84, c: 110 },
              { o: 110, h: 113.56, l: 109.62, c: 113 },
              { o: 113, h: 116.51, l: 112.63, c: 116 },
            ],
            labels: [
              { index: 2, text: 'HH' },
              { index: 7, text: 'HH' },
              { index: 12, text: 'HH' },
            ],
          },
          answer: [9],
          hint: 'Mira el último retroceso, entre los dos máximos más recientes. ¿Dónde se detuvo la caída?',
          explanation: 'La caída después del máximo de $112.34 se detuvo en $106.73, por encima del mínimo anterior de $103.85. Ese es el último mínimo más alto: la escalera sigue intacta.',
        },
        {
          type: 'sort',
          prompt: 'Clasifica cada secuencia de precios según su estructura.',
          bins: [
            { id: 'up', label: 'Alcista', icon: 'fa-solid fa-arrow-trend-up' },
            { id: 'down', label: 'Bajista', icon: 'fa-solid fa-arrow-trend-down' },
            { id: 'range', label: 'Lateral', icon: 'fa-solid fa-arrows-left-right' },
          ],
          items: [
            { text: 'Máximos en $200, $215 y $230; mínimos en $190, $205 y $220', bin: 'up', why: 'Los máximos y los mínimos suben: HH y HL.' },
            { text: 'Máximos en $120, $110 y $102; mínimos en $105, $96 y $88', bin: 'down', why: 'Los máximos y los mínimos bajan: LH y LL.' },
            { text: 'Rebota una y otra vez entre $70 y $75', bin: 'range', why: 'No rompe ninguna frontera: está en un rango.' },
            { text: 'Máximo en $80, mínimo en $74, nuevo máximo en $85, nuevo mínimo en $78', bin: 'up', why: '$85 supera a $80 y $78 queda arriba de $74.' },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué significan las siglas HL?',
              options: ['Máximos más bajos', 'Mínimos más altos', 'Máximos más altos', 'Mínimos más bajos'],
              answer: 1,
              explanation: 'HL viene de Higher Lows: cada caída se detiene más arriba que la anterior.',
            },
          ],
        },
      ],
    },
    {
      id: 'zonas',
      kicker: 'CAPÍTULO 2',
      title: 'Pisos y techos: soportes y resistencias',
      icon: 'fa-solid fa-border-all',
      blocks: [
        { type: 'step', title: 'Zonas, no líneas' },
        {
          type: 'text',
          paragraphs: [
            'Un [[soporte]] es una zona de precios donde antes apareció suficiente compra para frenar las caídas. Una [[resistencia]] es una zona donde apareció suficiente venta para frenar las subidas.',
            'Son franjas, no líneas al centavo. Las órdenes límite se agrupan en rangos de precios, y una línea exacta te haría salir antes de tiempo por una simple mecha.',
            'Además de las zonas horizontales, una media móvil o una línea de tendencia inclinada pueden funcionar como soportes y resistencias «dinámicos» que acompañan al precio.',
          ],
        },
        { type: 'step', title: 'El cambio de papel' },
        {
          type: 'simple',
          text: 'Cuando el precio rompe con fuerza un techo, ese techo suele convertirse en el nuevo piso. Y un piso roto con fuerza suele convertirse en techo.',
          example: 'Quienes vendieron en la resistencia quedan perdiendo y quieren recomprar; quienes se quedaron fuera esperan un regreso para entrar. Esa demanda aparece justo en la zona rota.',
        },
        {
          type: 'text',
          paragraphs: ['A esto se le llama [[cambio de polaridad|flip]] o Flip S/R (de Support/Resistance). Se confirma cuando el precio regresa a la zona rota y rebota.'],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Una acción rompe con mucho volumen una resistencia de $240 MXN y sube a $265. Semanas después regresa a $241 y rebota. ¿Qué principio explica el rebote?',
              options: ['Divergencia de volumen', 'Cambio de polaridad: la resistencia rota se volvió soporte', 'Escala logarítmica', 'Falsa ruptura bajista'],
              answer: 1,
              explanation: 'La antigua resistencia de $240 ahora funciona como soporte.',
            },
          ],
        },
      ],
    },
    {
      id: 'volumen',
      kicker: 'CAPÍTULO 3',
      title: 'El detector de mentiras: el volumen',
      icon: 'fa-solid fa-chart-simple',
      blocks: [
        { type: 'step', title: 'Ruptura válida = cierre + volumen' },
        {
          type: 'text',
          paragraphs: [
            'El [[volumen]] mide cuántas acciones, contratos o monedas se negociaron en cada periodo. Para saber si una ruptura es real, revisa dos cosas a la vez:',
            '1. El cuerpo de la vela cierra claramente fuera de la zona, no solo una mecha.',
            '2. El volumen es claramente mayor que su promedio de 20 periodos (la [[SMA 20 de volumen|sma20]]).',
            'Cuando el precio asoma por encima de una resistencia con poco volumen, deja una mecha y cierra de vuelta dentro del rango, se llama [[Bull Trap|trampa]]. Si pasa lo mismo hacia abajo en un soporte, es una Bear Trap.',
          ],
        },
        {
          type: 'figure',
          chart: { candles: BREAKOUT, levels: RANGE_LEVELS, showVolume: true, volumeAverage: 1.2 },
          caption: 'Una acción que lleva 40 sesiones en rango entre $145 y $150. Abajo, el volumen de cada día (en millones) y su promedio de 20 días: 1.2 millones.',
        },
        { type: 'step', title: 'Encuentra la trampa' },
        {
          type: 'chart',
          prompt: 'En esta gráfica hubo un intento falso de romper la resistencia. Toca la vela de la trampa alcista.',
          chart: { candles: BREAKOUT, levels: RANGE_LEVELS, showVolume: true, volumeAverage: 1.2 },
          answer: [8],
          hint: 'Busca una vela cuya mecha pasó arriba de $150 pero cuyo cierre quedó abajo, con volumen bajo.',
          explanation: 'Subió hasta $151.40 pero cerró en $149.20, con solo 720,000 acciones (0.6 veces el promedio). No cerró arriba de $150 y casi nadie participó: fue una trampa.',
        },
        { type: 'step', title: 'La ruptura de verdad' },
        {
          type: 'chart',
          prompt: 'Ahora toca la vela de la ruptura válida.',
          chart: { candles: BREAKOUT, levels: RANGE_LEVELS, showVolume: true, volumeAverage: 1.2 },
          answer: [13],
          hint: 'Busca un cuerpo grande que cierre claramente arriba de $150 con una barra de volumen muy alta.',
          explanation: 'Cerró en $153 con 3.6 millones de acciones, tres veces el promedio. Días después el precio regresó a $150, rebotó y la antigua resistencia quedó como soporte.',
        },
        {
          type: 'calc',
          prompt: 'La vela de ruptura negoció 3,600,000 acciones y el promedio de 20 días es 1,200,000. ¿Cuántas veces el promedio fue su volumen?',
          data: ['Volumen de la ruptura: 3,600,000', 'SMA 20 de volumen: 1,200,000'],
          answer: 3,
          tolerance: 0.01,
          suffix: ' veces',
          hint: 'Divide el volumen de la vela entre el promedio.',
          solution: ['3,600,000 ÷ 1,200,000 = 3', 'El volumen fue 3 veces el promedio: 200% más de lo normal', 'Junto con el cierre en $153, arriba de $150, la ruptura es válida'],
        },
        { type: 'step', title: 'Antes de confiar en una ruptura' },
        {
          type: 'order',
          prompt: 'Ordena lo que debes revisar antes de confiar en una ruptura.',
          steps: [
            'Marcar la zona de resistencia como franja',
            'Esperar a que la vela cierre',
            'Confirmar que el cuerpo cerró fuera de la zona',
            'Comparar el volumen con su promedio de 20 periodos',
            'Vigilar si el precio regresa a la zona y rebota',
          ],
        },
        { type: 'step', title: 'Tres escenarios para reconocer' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada tarjeta para ver qué hace el volumen.',
          cards: [
            {
              icon: 'fa-solid fa-heart-pulse',
              title: 'Tendencia sana',
              front: 'HH y HL claros, con retrocesos ordenados.',
              back: 'El volumen crece en las subidas y baja en los retrocesos. La tendencia tiene respaldo real.',
            },
            {
              icon: 'fa-solid fa-battery-quarter',
              title: 'Tendencia agotada',
              front: 'Le cuesta marcar nuevos máximos o los avances son cada vez más cortos.',
              back: 'El precio sube con volumen cada vez menor: una divergencia. Aumenta el riesgo de corrección.',
            },
            {
              icon: 'fa-solid fa-mask',
              title: 'Falsa ruptura',
              front: 'Perfora la zona con una mecha larga y cierra de regreso dentro del rango.',
              back: 'El volumen es débil o aparece venta fuerte de inmediato. Suele ir hacia el otro extremo del rango.',
            },
          ],
        },
        {
          type: 'more',
          title: 'Ojo: el volumen no se mide igual en todos los mercados',
          paragraphs: [
            'En acciones y futuros regulados (BMV, NYSE, CME) el volumen es centralizado y exacto.',
            'En criptomonedas el volumen está repartido entre muchos exchanges, y en Forex al contado muchas plataformas muestran «tick volume»: cuántas veces cambió el precio, no cuánto dinero se movió.',
            'Por eso úsalo siempre como medida relativa, comparando dentro de la misma fuente.',
          ],
        },
        { type: 'step', title: 'Caso real' },
        {
          type: 'case',
          icon: 'fa-brands fa-bitcoin',
          title: 'Bitcoin pierde los $30,000 (mayo de 2022)',
          story:
            'Entre el 7 y el 12 de mayo de 2022, la moneda estable TerraUSD (UST) perdió su paridad con el dólar y su token hermano LUNA se desplomó de más de $100 a fracciones de centavo. Para defender a UST, la Luna Foundation Guard vendió alrededor de 80,000 BTC de sus reservas. Bitcoin perforó con velas amplias y volumen récord la zona de $30,000, que lo había sostenido desde mediados de 2021, y se desataron liquidaciones en cascada de posiciones apalancadas.',
          flags: [
            'La ruptura tuvo cierres claros debajo de la zona, no solo mechas.',
            'El volumen fue muy superior a su promedio: había participación real.',
            'En los rebotes de mediados de mayo, la antigua zona de $30,000 funcionó como resistencia: el cambio de polaridad en acción.',
          ],
          lesson: 'Cierre más volumen confirmaron la ruptura, y el soporte roto se convirtió en techo.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Una cripto lleva 3 semanas debajo de $60. Una vela llega a $61.50, pero cierra en $59.40 con volumen 35% menor a su promedio. ¿Qué es?',
              options: ['Ruptura alcista confirmada', 'Falsa ruptura alcista (Bull Trap)', 'Inicio de tendencia sana', 'Cambio de polaridad'],
              answer: 1,
              explanation: 'No cerró arriba de $60 y el volumen fue débil: ninguna de las dos pruebas se cumplió.',
            },
            {
              prompt: 'Un índice marca tres máximos cada vez más altos, pero cada subida tiene menos volumen que la anterior. ¿Qué advierte?',
              options: ['Que la tendencia se acelera', 'Agotamiento: los compradores participan cada vez menos', 'Una caída garantizada de 50%', 'Nada, el volumen no importa'],
              answer: 1,
              explanation: 'Precio que sube con volumen que baja es una divergencia: la demanda se está debilitando.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo decir si un mercado está en tendencia alcista, bajista o lateral mirando sus máximos y mínimos.',
      'Trazo soportes y resistencias como zonas, no como líneas exactas.',
      'Sé explicar el cambio de polaridad.',
      'Solo confío en una ruptura con cierre fuera de la zona y volumen mayor a su promedio.',
    ],
    practice: [
      {
        title: 'Marca la estructura',
        text: 'En una gráfica de 4 horas, marca los últimos cuatro puntos importantes (máximos y mínimos) y decide si son HH/HL, LH/LL o un rango.',
      },
      {
        title: 'Encuentra un cambio de polaridad',
        text: 'Busca en la historia de una acción una resistencia rota que después haya funcionado como soporte.',
      },
      {
        title: 'Audita una falsa ruptura',
        text: 'En una gráfica diaria, encuentra una vela que haya asomado por una zona y cerrado de vuelta. Compara su volumen con el promedio de 20 días.',
      },
    ],
    sources: [],
  },
  glossary: {
    alcista: { term: 'Tendencia alcista', definition: 'Secuencia de máximos más altos (HH) y mínimos más altos (HL).' },
    bajista: { term: 'Tendencia bajista', definition: 'Secuencia de máximos más bajos (LH) y mínimos más bajos (LL).' },
    rango: { term: 'Rango lateral', definition: 'El precio oscila entre un techo y un piso sin una dirección clara. También se llama consolidación.' },
    soporte: { term: 'Soporte', definition: 'Zona de precios donde antes apareció suficiente compra para frenar las caídas.' },
    resistencia: { term: 'Resistencia', definition: 'Zona de precios donde antes apareció suficiente venta para frenar las subidas.' },
    flip: { term: 'Cambio de polaridad', definition: 'Cuando una resistencia rota pasa a funcionar como soporte, o un soporte roto como resistencia.' },
    volumen: { term: 'Volumen', definition: 'Cantidad de acciones, contratos o monedas negociadas en un periodo.' },
    sma20: { term: 'SMA 20 de volumen', definition: 'El promedio del volumen de los últimos 20 periodos. Sirve para saber si el volumen de hoy es alto o bajo.' },
    trampa: { term: 'Falsa ruptura', definition: 'El precio asoma fuera de una zona pero cierra de vuelta dentro. Arriba se llama Bull Trap y abajo Bear Trap.' },
  },
}
