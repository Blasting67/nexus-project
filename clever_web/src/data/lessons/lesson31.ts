import type { RichLessonContent } from './richLessonTypes'

export const LESSON_31: RichLessonContent = {
  id: '3.1',
  hook: {
    title: 'El semáforo en la carretera vacía',
    text: 'Un semáforo en una esquina con mucho tráfico te salva de un choque. Ese mismo semáforo, puesto a la mitad de una carretera vacía, no organiza nada: nadie necesita detenerse ahí. Con las velas pasa algo parecido. La misma figura puede significar mucho o casi nada, según dónde aparezca.',
    question: {
      prompt: 'Un Martillo (una vela con mecha inferior larga) aparece a la mitad de una caída, lejos de cualquier soporte. ¿Qué tanto vale?',
      options: [
        'Mucho: un Martillo siempre anuncia que el precio va a subir',
        'Poco: sin un soporte que lo respalde, pierde fuerza',
        'Nada, porque los Martillos solo existen en criptomonedas',
        'Depende únicamente de su color',
      ],
      answer: 1,
      explanation:
        'Un patrón de velas es una pista, no una orden. Gana valor cuando aparece en una zona importante, como un [[soporte]] o una [[resistencia]], y cuando el [[volumen]] lo respalda. En esta lección conocerás los patrones más usados y aprenderás a leerlos con contexto.',
    },
  },
  chapters: [
    {
      id: 'contexto',
      kicker: 'CAPÍTULO 1',
      title: 'Primero el contexto, después la vela',
      icon: 'fa-solid fa-map-location-dot',
      blocks: [
        { type: 'step', title: 'La regla de oro' },
        {
          type: 'text',
          paragraphs: [
            'Antes de juzgar cualquier patrón, revisa cuatro cosas: dónde está (cerca de un soporte o de una resistencia), cuánto [[volumen]] lo acompaña, en qué [[marco temporal|timeframe]] lo ves y cuántas velas lo forman.',
            'Los marcos temporales grandes, como el diario o el semanal, filtran mejor el ruido que una gráfica de 5 minutos. Y, en general, los patrones de 3 velas son más confiables que los de 1, porque muestran un cambio de ánimo a lo largo de más tiempo.',
          ],
        },
        {
          type: 'simple',
          text: 'Busca giros hacia arriba después de una caída, cerca de un soporte. Busca giros hacia abajo después de una subida, cerca de una resistencia.',
          example: 'Nunca uses una vela para olvidar dónde están los soportes, las resistencias o la dirección general del precio.',
        },
        {
          type: 'chart',
          prompt: 'En esta caída hay dos velas con forma de Martillo. Toca la que sí tiene contexto para ser una señal de giro.',
          chart: {
            candles: [
              { o: 62, h: 62.1, l: 60.71, c: 61 },
              { o: 61, h: 61.36, l: 59.32, c: 59.5 },
              { o: 59.5, h: 59.74, l: 57.98, c: 58.2 },
              { o: 58.2, h: 58.4, l: 57.17, c: 57.4 },
              { o: 57.4, h: 57.6, l: 54.2, c: 57.0 },
              { o: 57.0, h: 57.41, l: 55.19, c: 55.6 },
              { o: 55.6, h: 55.71, l: 53.98, c: 54.1 },
              { o: 54.1, h: 54.49, l: 52.25, c: 52.6 },
              { o: 52.6, h: 52.91, l: 51.01, c: 51.2 },
              { o: 51.2, h: 51.35, l: 48.4, c: 51.0 },
              { o: 51.0, h: 52.79, l: 50.7, c: 52.6 },
              { o: 52.6, h: 54.21, l: 52.31, c: 54.0 },
              { o: 54.0, h: 56.17, l: 53.87, c: 55.8 },
              { o: 55.8, h: 57.18, l: 55.45, c: 57.1 },
            ],
            levels: [{ price: 49, label: 'Soporte', tone: 'good' }],
          },
          answer: [9],
          hint: 'Las dos tienen mecha inferior larga. Fíjate cuál está pegada a la línea de soporte.',
          explanation:
            'El Martillo de la izquierda apareció a la mitad de la caída, sin piso cerca, y el precio siguió bajando. El de la derecha tocó el soporte y cerró arriba: ahí el rechazo de los precios bajos sí tenía respaldo.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Por qué un patrón de 3 velas suele ser más confiable que uno de 1 vela?',
              options: ['Porque tiene más colores', 'Porque muestra un cambio de ánimo a lo largo de más periodos', 'Porque siempre tiene más volumen', 'Porque solo aparece en gráficas diarias'],
              answer: 1,
              explanation: 'Una sola vela es la reacción de un momento. Tres velas muestran que el cambio se sostuvo.',
            },
          ],
        },
      ],
    },
    {
      id: 'alcistas',
      kicker: 'CAPÍTULO 2',
      title: 'Giros hacia arriba en los soportes',
      icon: 'fa-solid fa-arrow-trend-up',
      blocks: [
        { type: 'step', title: 'Seis patrones de reversión alcista' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada tarjeta para ver qué cuenta el patrón.',
          cards: [
            {
              icon: 'fa-solid fa-hammer',
              title: 'Martillo · 1 vela',
              front: 'Cuerpo pequeño arriba y mecha inferior al menos del doble del cuerpo. Casi sin mecha superior.',
              back: 'Los vendedores empujaron el precio abajo, pero los compradores lo regresaron cerca del máximo. En un soporte, es rechazo de la baja.',
            },
            {
              icon: 'fa-solid fa-hammer fa-rotate-180',
              title: 'Martillo Invertido · 1 vela',
              front: 'Cuerpo pequeño abajo y mecha superior larga, después de una caída.',
              back: 'Los compradores intentaron subir, pero los vendedores todavía presionaron. Necesita una vela alcista siguiente que lo confirme.',
            },
            {
              icon: 'fa-solid fa-clone',
              title: 'Envolvente Alcista · 2 velas',
              front: 'Una vela verde cuyo cuerpo cubre por completo el cuerpo de la vela roja anterior.',
              back: 'Un empujón comprador que se tragó toda la caída previa. Ojo: cubre el cuerpo, no solo la mecha.',
            },
            {
              icon: 'fa-solid fa-arrow-up-from-bracket',
              title: 'Pauta Penetrante · 2 velas',
              front: 'Tras una vela roja, la siguiente abre con un hueco hacia abajo y cierra arriba de la mitad del cuerpo rojo.',
              back: 'No necesita cubrir todo el cuerpo anterior: basta con superar su mitad.',
            },
            {
              icon: 'fa-solid fa-sun',
              title: 'Estrella de la Mañana · 3 velas',
              front: '(1) Vela roja amplia, (2) vela pequeña de duda, (3) vela verde amplia que cierra arriba de la mitad de la primera.',
              back: 'Un giro en tres pasos: venta fuerte, freno y reacción compradora.',
            },
            {
              icon: 'fa-solid fa-person-military-rifle',
              title: 'Tres Soldados Blancos · 3 velas',
              front: 'Tres velas verdes seguidas, de cuerpos parecidos y mechas cortas, cada una cerrando más arriba.',
              back: 'Compras constantes y limpias. En un piso, apuntan a inicio o continuación alcista.',
            },
          ],
        },
        { type: 'step', title: 'La Estrella de la Mañana en números' },
        {
          type: 'figure',
          chart: {
            candles: [
              { o: 108, h: 108.48, l: 105.51, c: 106 },
              { o: 106, h: 106.26, l: 104.32, c: 104.5 },
              { o: 104.5, h: 104.63, l: 101.73, c: 102.2 },
              { o: 102.2, h: 102.56, l: 99.5, c: 100 },
              { o: 100, h: 100.4, l: 89.6, c: 90 },
              { o: 89.6, h: 90.2, l: 88.9, c: 89.5 },
              { o: 89.7, h: 97.4, l: 89.5, c: 97 },
              { o: 97, h: 98.6, l: 96.86, c: 98.4 },
              { o: 98.4, h: 99.87, l: 98.3, c: 99.6 },
            ],
            levels: [
              { price: 95, label: 'Mitad', tone: 'ink' },
              { price: 89, label: 'Soporte', tone: 'good' },
            ],
            labels: [
              { index: 4, text: '1' },
              { index: 5, text: '2' },
              { index: 6, text: '3' },
            ],
          },
          caption:
            'Una acción mexicana: (1) cae de $100 a $90 MXN, (2) forma una vela de duda cerca de $89.50 con poco volumen y (3) sube con fuerza hasta $97, arriba de la mitad de la primera vela ($95).',
        },
        {
          type: 'calc',
          prompt:
            'Un activo cae de $50 a $40 en una vela roja. En la sesión siguiente abre en $38 y cierra en $46. ¿Cuál es la mitad del cuerpo de la vela roja que debía superar para ser una Pauta Penetrante?',
          data: ['Vela roja: abre $50, cierra $40', 'Vela siguiente: abre $38, cierra $46'],
          answer: 45,
          tolerance: 0.01,
          prefix: '$',
          hint: 'La mitad del cuerpo es el promedio entre la apertura y el cierre de la vela roja.',
          solution: ['Mitad = ($50 + $40) ÷ 2 = $45', 'La segunda vela cerró en $46, arriba de $45: es una Pauta Penetrante', 'No llegó a $50, así que no es una Envolvente Alcista'],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué diferencia a una Pauta Penetrante de una Envolvente Alcista?',
              options: [
                'La Pauta Penetrante solo necesita cerrar arriba de la mitad del cuerpo rojo; la Envolvente lo cubre todo',
                'La Envolvente es de 3 velas',
                'La Pauta Penetrante es bajista',
                'No hay ninguna diferencia',
              ],
              answer: 0,
              explanation: 'La Envolvente cubre el 100% del cuerpo previo. A la Pauta Penetrante le basta superar el 50%.',
            },
          ],
        },
      ],
    },
    {
      id: 'bajistas',
      kicker: 'CAPÍTULO 3',
      title: 'Giros hacia abajo en las resistencias',
      icon: 'fa-solid fa-arrow-trend-down',
      blocks: [
        { type: 'step', title: 'Seis patrones de reversión bajista' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Son los espejos de los alcistas. Toca cada tarjeta.',
          cards: [
            {
              icon: 'fa-solid fa-user-slash',
              title: 'Hombre Colgado · 1 vela',
              front: 'Misma forma que el Martillo (mecha inferior larga), pero después de una subida, cerca de una resistencia.',
              back: 'Los vendedores lograron hundir el precio durante la sesión: la subida pierde firmeza. Espera confirmación bajista.',
            },
            {
              icon: 'fa-solid fa-meteor',
              title: 'Estrella Fugaz · 1 vela',
              front: 'Cuerpo pequeño abajo y mecha superior larga, después de una subida.',
              back: 'Los compradores intentaron llegar más alto y los vendedores devolvieron el precio antes del cierre.',
            },
            {
              icon: 'fa-solid fa-clone',
              title: 'Envolvente Bajista · 2 velas',
              front: 'Una vela roja cuyo cuerpo cubre por completo el cuerpo de la vela verde anterior.',
              back: 'Cambio rápido de manos a favor de quienes venden.',
            },
            {
              icon: 'fa-solid fa-cloud',
              title: 'Cubierta de Nube Oscura · 2 velas',
              front: 'Tras una vela verde, la siguiente abre con hueco hacia arriba y cierra abajo de la mitad del cuerpo verde.',
              back: 'El espejo bajista de la Pauta Penetrante: rechazo vendedor en máximos.',
            },
            {
              icon: 'fa-solid fa-moon',
              title: 'Estrella del Atardecer · 3 velas',
              front: '(1) Vela verde amplia, (2) vela pequeña de duda en la cima, (3) vela roja amplia que cierra abajo de la mitad de la primera.',
              back: 'La fuerza compradora se agotó en tres pasos.',
            },
            {
              icon: 'fa-solid fa-crow',
              title: 'Tres Cuervos Negros · 3 velas',
              front: 'Tres velas rojas seguidas con cuerpos amplios y mechas inferiores pequeñas.',
              back: 'Presión vendedora sostenida durante tres periodos.',
            },
          ],
        },
        {
          type: 'warning',
          title: 'Trampa frecuente: Martillo contra Hombre Colgado',
          text: 'Tienen exactamente la misma forma. Lo único que cambia es el lugar: el Martillo aparece abajo, tras una caída; el Hombre Colgado aparece arriba, tras una subida. Por eso el contexto lo es todo.',
        },
        { type: 'step', title: 'Encuéntralo en la gráfica' },
        {
          type: 'chart',
          prompt: 'El precio sube hasta una resistencia en $150. Toca la vela que forma una Envolvente Bajista.',
          chart: {
            candles: [
              { o: 138, h: 140.44, l: 137.82, c: 140.2 },
              { o: 140.2, h: 142.84, l: 139.99, c: 142.5 },
              { o: 142.5, h: 144.54, l: 142.21, c: 144.4 },
              { o: 144.4, h: 147.43, l: 143.83, c: 146.8 },
              { o: 146.8, h: 149.03, l: 146.6, c: 148.6 },
              { o: 148.6, h: 150.1, l: 148.2, c: 149.6 },
              { o: 150.3, h: 150.6, l: 146.9, c: 147.4 },
              { o: 147.4, h: 147.84, l: 144.7, c: 145.2 },
              { o: 145.2, h: 145.53, l: 143.52, c: 143.9 },
              { o: 143.9, h: 144.41, l: 140.99, c: 141.6 },
            ],
            levels: [{ price: 150, label: 'Resist.', tone: 'bad' }],
          },
          answer: [6],
          hint: 'Busca una vela roja cuyo cuerpo cubra por completo el cuerpo de la vela verde de antes.',
          explanation: 'Abrió en $150.30 y cerró en $147.40: su cuerpo cubre todo el cuerpo verde anterior ($148.60 a $149.60), justo en la resistencia. Después el precio bajó.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Después de una subida larga, en una resistencia, aparece una vela con mecha inferior larga y cuerpo pequeño arriba. ¿Qué es?',
              options: ['Un Martillo: señal de compra', 'Un Hombre Colgado: pista de cansancio comprador', 'Un Marubozu', 'Tres Soldados Blancos'],
              answer: 1,
              explanation: 'Misma forma que el Martillo, pero en el contexto contrario: arriba, tras una subida.',
            },
          ],
        },
      ],
    },
    {
      id: 'indecision',
      kicker: 'CAPÍTULO 4',
      title: 'Pausa o dominio total',
      icon: 'fa-solid fa-scale-balanced',
      blocks: [
        { type: 'step', title: 'Doji, Trompo y Marubozu' },
        {
          type: 'text',
          paragraphs: [
            'Un [[Doji|doji]] se forma cuando la apertura y el cierre son prácticamente iguales: el cuerpo casi no existe. Es un empate momentáneo. El Doji Libélula tiene una mecha inferior larga (en un soporte, los compradores absorbieron la caída); el Doji Lápida tiene una mecha superior larga (en una resistencia, rechazo de precios altos).',
            'Los Trompos tienen cuerpo pequeño y mechas parecidas arriba y abajo: equilibrio y respiro. Un solo Trompo en una tendencia sana no es motivo para salir corriendo.',
            'El [[Marubozu|marubozu]] es lo contrario: cuerpo amplio sin mechas. Un bando mandó de principio a fin. Si es alcista, apoya que la subida continúe; si es bajista y rompe un soporte importante, respalda la ruptura.',
          ],
        },
        {
          type: 'sort',
          prompt: '¿Qué te dice cada vela?',
          bins: [
            { id: 'pause', label: 'Pausa o duda', icon: 'fa-solid fa-pause' },
            { id: 'control', label: 'Dominio de un bando', icon: 'fa-solid fa-bolt' },
          ],
          items: [
            { text: 'Doji', bin: 'pause', why: 'Apertura y cierre casi iguales: empate.' },
            { text: 'Trompo', bin: 'pause', why: 'Cuerpo pequeño y mechas parecidas: equilibrio.' },
            { text: 'Marubozu alcista', bin: 'control', why: 'Los compradores mandaron de la apertura al cierre.' },
            { text: 'Marubozu bajista', bin: 'control', why: 'Los vendedores mandaron sin oposición.' },
            { text: 'Tres Soldados Blancos', bin: 'control', why: 'Tres sesiones seguidas de compra limpia.' },
          ],
        },
        {
          type: 'match',
          prompt: 'Une cada patrón con el número de velas que lo forman.',
          pairs: [
            { left: 'Martillo', right: '1 vela' },
            { left: 'Envolvente Bajista', right: '2 velas: la segunda cubre todo el cuerpo anterior' },
            { left: 'Estrella del Atardecer', right: '3 velas' },
            { left: 'Cubierta de Nube Oscura', right: '2 velas: la segunda abre con hueco y pasa la mitad' },
          ],
        },
        { type: 'step', title: 'Caso real' },
        {
          type: 'case',
          icon: 'fa-solid fa-building-columns',
          title: 'Wirecard (junio de 2020)',
          story:
            'Wirecard era una empresa alemana de pagos que llegó a valer más de €24,000 millones y entró al índice DAX. El 18 de junio de 2020 informó que sus auditores no encontraban €1,900 millones en efectivo. Ese día la acción se desplomó más de 60% con una vela roja enorme que rompió todos los soportes, y una semana después la empresa se declaró en insolvencia: la caída total superó el 95%.',
          flags: [
            'Una vela roja de cuerpo enorme y casi sin mecha inferior muestra dominio vendedor total, como un Marubozu bajista.',
            'Esa vela rompió soportes importantes con muchísimo volumen: la ruptura tenía respaldo.',
            'Ningún patrón adivina un fraude, pero la vela sí mostró en tiempo real que los compradores habían perdido el control.',
          ],
          lesson: 'Las velas no predicen noticias; muestran cómo reacciona el mercado. Una ruptura con dominio total de un bando no se debe ignorar.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué indica un Marubozu alcista?',
              options: ['Indecisión entre compradores y vendedores', 'Dominio claro de los compradores de la apertura al cierre', 'Rechazo de precios altos', 'Que el volumen fue cero'],
              answer: 1,
              explanation: 'Sin mechas: los compradores controlaron todo el periodo, lo que apoya la continuidad, siempre evaluada en contexto.',
            },
            {
              prompt: 'En una tendencia alcista sana aparece un solo Trompo. ¿Qué haces?',
              options: ['Vendo todo de inmediato', 'Lo tomo como una pausa y espero confirmación', 'Compro el doble', 'Ignoro la tendencia'],
              answer: 1,
              explanation: 'Un Trompo aislado suele ser solo un respiro antes de seguir.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Reviso soporte, resistencia, volumen y marco temporal antes de juzgar una vela.',
      'Reconozco los patrones alcistas y bajistas de 1, 2 y 3 velas.',
      'Distingo un Martillo de un Hombre Colgado por su contexto.',
      'Sé qué significan el Doji, el Trompo y el Marubozu.',
    ],
    practice: [
      { title: 'Envolvente Bajista en 4 horas', text: 'Busca una vela roja que cubra todo el cuerpo verde anterior y revisa si ocurrió cerca de una resistencia.' },
      { title: 'Un patrón sin contexto', text: 'Ubica un Martillo a la mitad de una caída, sin soporte cerca, y anota qué hizo el precio en las velas siguientes.' },
      { title: 'Volumen en una Estrella del Atardecer', text: 'Compara el volumen de la vela central con el de la tercera vela.' },
    ],
    sources: [
      {
        label: 'Fortune: Wirecard se desploma tras la desaparición de €1,900 millones (junio de 2020)',
        url: 'https://fortune.com/2020/06/18/high-flying-german-fintech-wirecard-plunges-as-millions-go-missing/',
      },
    ],
  },
  glossary: {
    soporte: { term: 'Soporte', definition: 'Zona donde el precio suele frenar sus caídas porque aparecen compradores.' },
    resistencia: { term: 'Resistencia', definition: 'Zona donde el precio suele frenar sus subidas porque aparecen vendedores.' },
    volumen: { term: 'Volumen', definition: 'Cantidad de unidades o contratos negociados en un periodo. Mucho volumen indica participación real.' },
    timeframe: { term: 'Marco temporal', definition: 'El tiempo que representa cada vela: 5 minutos, 4 horas, un día, una semana.' },
    doji: { term: 'Doji', definition: 'Vela cuya apertura y cierre son prácticamente iguales. Indica empate e indecisión.' },
    marubozu: { term: 'Marubozu', definition: 'Vela de cuerpo amplio sin mechas: un bando dominó todo el periodo.' },
  },
}
