import type { RichLessonContent } from './richLessonTypes'

export const LESSON_14: RichLessonContent = {
  id: '1.4',
  hook: {
    title: 'Trading entre clase y clase',
    text: 'Luis trabaja de 9 a 6 en una oficina. Vio videos de gente que hace trading todo el día y empezó a abrir operaciones desde el celular entre juntas. En un mes perdió dinero, durmió mal y su jefe le llamó la atención. Su problema no fue el mercado: eligió un estilo que no cabía en su vida.',
    question: {
      prompt: '¿Por qué operar en minutos mientras tienes otro trabajo suele salir mal?',
      options: [
        'Porque el mercado castiga a quien trabaja en oficina',
        'Porque exige atención constante que no puedes dar, y eso provoca errores y cansancio',
        'Porque las apps no funcionan en horario laboral',
        'Porque solo los bancos pueden operar entre semana',
      ],
      answer: 1,
      explanation: 'Los estilos rápidos exigen vigilar la pantalla. Si no puedes, terminas decidiendo con prisa y cansancio. En esta lección vas a encontrar el estilo que sí encaja contigo.',
    },
  },
  chapters: [
    {
      id: 'estilos',
      kicker: 'CAPÍTULO 1',
      title: 'Cuatro formas de operar',
      icon: 'fa-solid fa-clock',
      blocks: [
        { type: 'step', title: 'Los cuatro estilos' },
        {
          type: 'simple',
          text: 'Los estilos de trading se distinguen por cuánto tiempo mantienes una operación: de segundos a años.',
          example: 'Es como viajar: puedes ir en moto por la colonia, en camión por la ciudad, en autobús a otro estado o en avión a otro país. Cada viaje pide distinta preparación.',
        },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada estilo para ver qué te pide.',
          cards: [
            {
              icon: 'fa-solid fa-stopwatch',
              title: 'Scalping',
              tag: 'Segundos a minutos',
              front: 'Busca ganancias muy pequeñas muchas veces al día.',
              back: 'Pide de 4 a 6 horas pegado a la pantalla, conexión rápida y spreads mínimos. Es el más estresante.',
            },
            {
              icon: 'fa-solid fa-sun',
              title: 'Day trading',
              tag: 'Dentro del día',
              front: 'Abres y cierras tus operaciones el mismo día.',
              back: 'Pide de 2 a 4 horas continuas. No dejas nada abierto en la noche, así evitas los saltos de precio de la mañana siguiente.',
            },
            {
              icon: 'fa-solid fa-water',
              title: 'Swing trading',
              tag: 'Días o semanas',
              front: 'Aprovechas movimientos que duran días o semanas.',
              back: 'Analizas gráficas de 4 horas o diarias en 30 a 60 minutos al día. Es compatible con un trabajo de oficina.',
            },
            {
              icon: 'fa-solid fa-mountain',
              title: 'Position trading',
              tag: 'Meses a años',
              front: 'Sigues tendencias grandes de la economía o de una empresa.',
              back: 'Con 1 a 2 horas a la semana basta. Se apoya más en el análisis de la economía y de las empresas.',
            },
          ],
        },
        {
          type: 'more',
          title: 'Para saber más: tabla comparativa',
          paragraphs: [
            'El [[timeframe]] es el periodo que representa cada vela de la gráfica que usas para decidir. Un [[gap]] es un salto de precio entre el cierre de un día y la apertura del siguiente.',
          ],
          table: {
            header: ['Estilo', 'Gráfica principal', 'Tiempo diario', 'Riesgo de gaps nocturnos'],
            rows: [
              ['Scalping', '1 a 5 minutos', '4 a 6 horas', 'Nulo'],
              ['Day trading', '15 minutos a 1 hora', '2 a 4 horas', 'Nulo'],
              ['Swing trading', '4 horas a diario', '30 a 60 minutos', 'Medio'],
              ['Position trading', 'Semanal a mensual', '1 a 2 horas por semana', 'Alto'],
            ],
          },
        },
        { type: 'step', title: 'Une cada estilo' },
        {
          type: 'match',
          prompt: 'Une cada estilo con cuánto dura normalmente una operación.',
          pairs: [
            { left: 'Scalping', right: 'De segundos a minutos' },
            { left: 'Day trading', right: 'Se abre y se cierra el mismo día' },
            { left: 'Swing trading', right: 'De días a semanas' },
            { left: 'Position trading', right: 'De meses a años' },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué estilo evita por completo el riesgo de los saltos de precio nocturnos?',
              options: ['Position trading', 'Swing trading', 'Day trading', 'Ninguno'],
              answer: 2,
              explanation: 'El day trader cierra todo antes de que termine la sesión, así que nada queda expuesto en la noche.',
            },
            {
              prompt: '¿Qué estilo pide más horas frente a la pantalla?',
              options: ['Scalping', 'Swing trading', 'Position trading', 'Todos piden lo mismo'],
              answer: 0,
              explanation: 'El scalping exige monitoreo continuo de 4 a 6 horas.',
            },
          ],
        },
      ],
    },
    {
      id: 'tu-estilo',
      kicker: 'CAPÍTULO 2',
      title: 'El estilo que cabe en tu vida',
      icon: 'fa-solid fa-user-clock',
      blocks: [
        { type: 'step', title: 'La regla de la congruencia' },
        {
          type: 'simple',
          text: 'Ganar no depende de cuántas veces operas, sino de la disciplina con la que sigues tu plan. El mejor estilo es el que puedes cumplir sin forzarte.',
          example: 'Correr un maratón no te hace mejor que correr 5 km si no entrenaste para el maratón. Igual con el trading: elige la distancia que puedes sostener.',
        },
        {
          type: 'text',
          paragraphs: [
            'Un ejemplo: una profesionista con horario fijo elige swing trading. Revisa sus gráficas a las 16:30 (hora del centro de México), cuando ya cerró la bolsa de Estados Unidos, y deja programadas sus órdenes con un [[stop-loss]] y un [[take-profit]]. Así no tiene que mirar el celular durante el día.',
          ],
        },
        { type: 'step', title: 'Encuentra el estilo de cada persona' },
        {
          type: 'sort',
          prompt: '¿Qué estilo le conviene más a cada persona?',
          bins: [
            { id: 'scalping', label: 'Scalping', icon: 'fa-solid fa-stopwatch' },
            { id: 'day', label: 'Day trading', icon: 'fa-solid fa-sun' },
            { id: 'swing', label: 'Swing', icon: 'fa-solid fa-water' },
            { id: 'position', label: 'Position', icon: 'fa-solid fa-mountain' },
          ],
          items: [
            {
              text: 'Mariana trabaja de 9 a 6 y tiene una hora libre en la noche para analizar.',
              bin: 'swing',
              why: 'Con 30 a 60 minutos diarios y gráficas diarias puede operar sin descuidar su trabajo.',
            },
            {
              text: 'Jorge solo puede dedicar un rato los domingos y le interesa la economía.',
              bin: 'position',
              why: 'Con 1 a 2 horas a la semana y visión de largo plazo, el position trading le queda.',
            },
            { text: 'Sofía tiene las mañanas libres de 8 a 12 y no quiere dejar nada abierto en la noche.', bin: 'day', why: 'Puede dedicar varias horas seguidas y cerrar todo el mismo día.' },
            {
              text: 'Raúl se dedica de tiempo completo, tiene equipo rápido y tolera mucha presión.',
              bin: 'scalping',
              why: 'El scalping exige monitoreo pleno, baja latencia y mucha tolerancia al estrés.',
            },
          ],
        },
        { type: 'step', title: 'La rutina de un swing trader' },
        {
          type: 'order',
          prompt: 'Ordena la rutina de alguien que hace swing trading después del trabajo.',
          steps: [
            'Revisar las gráficas diarias cuando ya cerró el mercado',
            'Decidir si hay una oportunidad que cumpla su plan',
            'Definir el precio de entrada, el stop-loss y el take-profit',
            'Dejar programadas las órdenes Limit',
            'Revisar el resultado al día siguiente, sin mirar el celular durante el trabajo',
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cuál es la principal ventaja del swing trading para alguien con trabajo de tiempo completo?',
              options: [
                'Que gana más que los demás estilos',
                'Que puede planear entradas y salidas fuera del horario de mercado, sin vigilar todo el día',
                'Que no tiene ningún riesgo',
                'Que solo se opera los fines de semana',
              ],
              answer: 1,
              explanation: 'Con gráficas diarias o de 4 horas y órdenes programadas, evita el estrés de vigilar la pantalla.',
            },
          ],
        },
      ],
    },
    {
      id: 'caso',
      kicker: 'CAPÍTULO 3',
      title: 'Cuando el plan no se adapta',
      icon: 'fa-solid fa-triangle-exclamation',
      blocks: [
        { type: 'step', title: 'Aprende de un caso real' },
        {
          type: 'case',
          icon: 'fa-solid fa-landmark',
          title: 'Long-Term Capital Management (1998)',
          story:
            'LTCM era un fondo dirigido por expertos muy reconocidos, entre ellos dos ganadores del Nobel de Economía. Usaba modelos matemáticos y apostaba a que diferencias pequeñas entre precios se cerrarían con el tiempo. En 1998 Rusia dejó de pagar su deuda, los mercados se movieron como sus modelos no esperaban y el fondo estuvo a punto de quebrar. En septiembre, 14 bancos y casas de bolsa pusieron $3,600 millones de dólares para evitar su colapso.',
          flags: [
            'Usaba muchísimo dinero prestado: a finales de 1997 tenía unos $30 de deuda por cada $1 de capital, así que una pérdida pequeña en porcentaje se volvía enorme.',
            'Confiaba en que el futuro se comportaría como el pasado.',
            'No ajustó su estrategia cuando el mercado cambió de comportamiento.',
          ],
          lesson: 'Ningún estilo ni modelo funciona si no se adapta a la realidad y al riesgo que puedes aguantar. Planea, limita tus pérdidas y revisa tu estrategia cuando cambian las condiciones.',
        },
        { type: 'step', title: 'Tu compromiso' },
        {
          type: 'plan',
          steps: [
            { title: 'Mide tu tiempo real', text: 'Anota cuántas horas libres de distracciones tienes cada semana para analizar.' },
            { title: 'Elige un estilo y una gráfica base', text: 'Escoge el estilo que cabe en ese tiempo y el timeframe principal que vas a usar.' },
            { title: 'Define cuándo no operar', text: 'Escribe los horarios en que tienes prohibido operar: en el trabajo, cansado o con prisa.' },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo describir los cuatro estilos de trading y cuánto dura cada operación.',
      'Sé qué estilo evita el riesgo de los saltos de precio nocturnos.',
      'Puedo elegir un estilo según el tiempo que tengo disponible.',
      'Entiendo para qué sirven el stop-loss y el take-profit en un plan.',
    ],
    practice: [
      {
        title: 'Escribe tu manifiesto de trading',
        text: 'En una hoja, anota tu estilo, tu gráfica principal, cuánto tiempo le dedicarás y en qué horarios no vas a operar.',
      },
    ],
    sources: [{ label: 'Reserva Federal de EE. UU.: el caso de Long-Term Capital Management', url: 'https://www.federalreservehistory.org/essays/ltcm-near-failure' }],
  },
  glossary: {
    timeframe: { term: 'Timeframe', definition: 'El periodo que representa cada vela de la gráfica: 1 minuto, 1 hora, 1 día, etc.' },
    gap: { term: 'Gap', definition: 'Salto de precio entre el cierre de una sesión y la apertura de la siguiente.' },
    'stop-loss': { term: 'Stop-loss', definition: 'Orden que cierra tu operación automáticamente si el precio llega al nivel de pérdida que fijaste.' },
    'take-profit': { term: 'Take-profit', definition: 'Orden que cierra tu operación automáticamente cuando alcanza la ganancia que fijaste.' },
  },
}
