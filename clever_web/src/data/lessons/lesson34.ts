import type { RichLessonContent } from './richLessonTypes'

export const LESSON_34: RichLessonContent = {
  id: '3.4',
  hook: {
    title: 'El corredor que toma aire',
    text: 'Un corredor sube una cuesta de 100 metros. Arriba se detiene y trota unos metros hacia atrás para recuperar el aliento antes de seguir. Si retrocede 10 metros, solo descansó. Si retrocede 90, casi devolvió todo lo que avanzó.',
    question: {
      prompt: 'Una acción sube de $100 a $200 y luego baja a $138. ¿Qué parte de su subida devolvió?',
      options: ['Alrededor del 38%', 'Alrededor del 62%', 'El 100%', 'Nada'],
      answer: 1,
      explanation:
        'Subió $100 y devolvió $62: un retroceso cercano al 61.8%, uno de los niveles más vigilados de [[Fibonacci|fibonacci]]. En esta lección aprenderás a medir esos retrocesos y a revisar si un conteo de [[ondas de Elliott|elliott]] sigue siendo válido.',
    },
  },
  chapters: [
    {
      id: 'fibonacci',
      kicker: 'CAPÍTULO 1',
      title: 'De dónde salen los números de Fibonacci',
      icon: 'fa-solid fa-ruler-combined',
      blocks: [
        { type: 'step', title: 'La sucesión y la proporción áurea' },
        {
          type: 'text',
          paragraphs: [
            'La sucesión de [[Fibonacci|fibonacci]] suma los dos números anteriores para obtener el siguiente: 0, 1, 1, 2, 3, 5, 8, 13, 21, 34…',
            'Si divides un número entre el anterior (21 ÷ 13), el resultado se acerca a 1.618: la [[proporción áurea|aurea]]. Si lo divides entre el siguiente (13 ÷ 21), se acerca a 0.618, es decir, 61.8%.',
            'Muchos operadores y sistemas automáticos vigilan el 61.8%, por eso suele haber reacciones cerca de ese nivel. Pero no es una ley mágica: funciona mejor cuando coincide con un soporte, una resistencia o un patrón de velas.',
          ],
        },
        {
          type: 'calc',
          prompt: 'En la sucesión 0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, divide 34 entre 55. ¿Qué porcentaje obtienes? Escríbelo con un decimal.',
          data: ['34 y 55 son números seguidos de la sucesión'],
          answer: 61.8,
          tolerance: 0.06,
          suffix: '%',
          hint: 'Divide 34 entre 55 y multiplica por 100.',
          solution: ['34 ÷ 55 = 0.6182', '0.6182 × 100 = 61.8%', 'Mientras más avanzas en la sucesión, más se acerca a 61.8%'],
        },
        { type: 'step', title: 'Retrocesos y extensiones' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada nivel.',
          cards: [
            { icon: 'fa-solid fa-feather', title: '23.6% y 38.2%', front: 'Retrocesos ligeros o moderados.', back: 'El precio solo tomó aire: la tendencia sigue con mucha fuerza.' },
            { icon: 'fa-solid fa-circle-half-stroke', title: '50%', front: 'La mitad del movimiento.', back: 'No sale de la sucesión de Fibonacci: se incluye por tradición de la teoría de Dow.' },
            {
              icon: 'fa-solid fa-crosshairs',
              title: '61.8% y Golden Pocket',
              front: 'El nivel más vigilado.',
              back: 'Muchos analistas llaman Golden Pocket a la zona alrededor del 61.8% (algunos la extienden hasta el 78.6%). Es zona de atención, no garantía de rebote.',
            },
            { icon: 'fa-solid fa-arrow-down-long', title: '78.6%', front: 'Un retroceso profundo.', back: 'El precio devolvió casi todo el impulso anterior.' },
            {
              icon: 'fa-solid fa-flag-checkered',
              title: 'Extensiones: 100%, 127.2%, 161.8%',
              front: 'Se trazan con tres puntos: inicio del impulso, final del impulso y fin del retroceso.',
              back: 'Sirven para proyectar objetivos de toma de ganancias cuando el precio supera el máximo anterior.',
            },
          ],
        },
        { type: 'widget', widget: 'fib-lab' },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Qué herramienta usarías para proyectar un objetivo después de que el precio rompe su máximo?',
              options: ['Un retroceso del 23.6%', 'Una extensión de Fibonacci, como el 161.8%', 'El RSI', 'Una SMA 200'],
              answer: 1,
              explanation: 'Los retrocesos miden correcciones; las extensiones proyectan objetivos más allá del impulso.',
            },
          ],
        },
      ],
    },
    {
      id: 'elliott',
      kicker: 'CAPÍTULO 2',
      title: 'Ondas de Elliott y sus reglas',
      icon: 'fa-solid fa-water',
      blocks: [
        { type: 'step', title: 'El ciclo de 8 ondas' },
        {
          type: 'text',
          paragraphs: [
            'Ralph Nelson Elliott propuso que los mercados, movidos por la psicología colectiva, alternan avances y ajustes en un ciclo de 8 ondas.',
            'Fase impulsiva (5 ondas: 1, 2, 3, 4, 5): las ondas 1, 3 y 5 van a favor de la tendencia; las ondas 2 y 4 son pausas. La Onda 3 suele ser la más fuerte.',
            'Fase correctiva (3 ondas: a, b, c): a y c van en el sentido de la corrección; b es un rebote intermedio.',
            'Estas formas son [[fractales|fractal]]: una onda en una gráfica diaria contiene ondas más pequeñas que se ven en la gráfica de 4 horas.',
          ],
        },
        {
          type: 'order',
          prompt: 'Ordena el ciclo completo de Elliott en una tendencia alcista.',
          steps: ['Onda 1: primer impulso al alza', 'Onda 2: retroceso', 'Onda 3: el impulso más fuerte', 'Onda 4: pausa', 'Onda 5: último impulso', 'Ondas a, b, c: corrección'],
        },
        { type: 'step', title: 'Las tres reglas que invalidan un conteo' },
        {
          type: 'text',
          paragraphs: [
            'Elliott no adivina el futuro: es un marco de probabilidades con tres reglas estrictas. Si una se rompe, el conteo queda invalidado y hay que replantear el mapa.',
            '1. La Onda 2 nunca retrocede más del 100% de la Onda 1: no puede bajar del origen.',
            '2. La Onda 3 nunca es la más corta de las tres ondas impulsivas (1, 3 y 5).',
            '3. En una tendencia alcista, la Onda 4 nunca entra en el territorio de precios de la cima de la Onda 1.',
          ],
        },
        {
          type: 'sort',
          prompt: 'Audita cada conteo alcista. ¿Es válido o está invalidado?',
          bins: [
            { id: 'ok', label: 'Válido', icon: 'fa-solid fa-circle-check' },
            { id: 'bad', label: 'Invalidado', icon: 'fa-solid fa-circle-xmark' },
          ],
          items: [
            { text: 'Onda 1 de $100 a $200; la Onda 2 baja hasta $138', bin: 'ok', why: 'No bajó del origen de $100.' },
            { text: 'Onda 1 de $100 a $200; la Onda 2 baja hasta $95', bin: 'bad', why: 'Retrocedió más del 100% de la Onda 1.' },
            { text: 'Ondas 1, 3 y 5 miden $100, $40 y $70', bin: 'bad', why: 'La Onda 3 sería la más corta.' },
            { text: 'La Onda 1 terminó en $200 y la Onda 4 bajó a $190', bin: 'bad', why: 'La Onda 4 entró en el territorio de la Onda 1.' },
            { text: 'Ondas 1, 3 y 5 miden $100, $180 y $90; la Onda 4 se detuvo en $260', bin: 'ok', why: 'La Onda 3 es la más larga y la Onda 4 no tocó la zona de la Onda 1.' },
          ],
        },
        {
          type: 'warning',
          title: 'Errores frecuentes',
          text: 'Creer que Fibonacci o Elliott garantizan un giro; forzar un conteo aunque la Onda 4 ya invadió la Onda 1; pensar que la Onda 5 siempre es la más larga; u olvidar que dos analistas pueden contar las mismas ondas de forma distinta.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'En un conteo alcista, la Onda 4 baja hasta entrar en el rango de precios de la Onda 1. ¿Qué significa?',
              options: ['Se confirma la Onda 5', 'El conteo impulsivo queda invalidado', 'Hay que comprar el doble', 'Nada, es normal'],
              answer: 1,
              explanation: 'Probablemente es una consolidación o una corrección más compleja: hay que replantear el mapa.',
            },
            {
              prompt: '¿Qué regla rompe una Onda 3 que es la más corta de las ondas 1, 3 y 5?',
              options: ['La primera', 'La segunda', 'La tercera', 'Ninguna'],
              answer: 1,
              explanation: 'La segunda regla dice que la Onda 3 nunca puede ser la más corta.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Sé de dónde salen 1.618 y 61.8%, y que el 50% viene de la teoría de Dow.',
      'Puedo calcular un retroceso de Fibonacci a mano.',
      'Distingo retrocesos de extensiones.',
      'Conozco el ciclo de 8 ondas y las tres reglas que invalidan un conteo.',
    ],
    practice: [
      { title: 'Retroceso en gráfica semanal', text: 'Traza Fibonacci del mínimo al máximo del último impulso y marca la zona del 61.8%.' },
      { title: 'Objetivo con extensión', text: 'Traza una extensión sobre un impulso confirmado y marca el 161.8% como referencia de objetivo.' },
      { title: 'Audita un conteo', text: 'En una gráfica de 4 horas, revisa si un conteo de ondas cumple las tres reglas.' },
    ],
    sources: [],
  },
  glossary: {
    fibonacci: { term: 'Fibonacci', definition: 'Sucesión donde cada número es la suma de los dos anteriores. Sus proporciones se usan para medir retrocesos y objetivos.' },
    aurea: { term: 'Proporción áurea', definition: 'Número cercano a 1.618 al que se acerca la división de dos términos seguidos de Fibonacci. Su inverso es 0.618.' },
    elliott: { term: 'Ondas de Elliott', definition: 'Teoría que describe el mercado como ciclos de 5 ondas de impulso y 3 de corrección.' },
    fractal: { term: 'Fractalidad', definition: 'La misma forma se repite a escalas distintas: una onda grande contiene ondas más pequeñas.' },
  },
}
