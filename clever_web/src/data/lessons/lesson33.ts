import type { RichLessonContent } from './richLessonTypes'

export const LESSON_33: RichLessonContent = {
  id: '3.3',
  hook: {
    title: 'Tres velocímetros no te dicen el camino',
    text: 'Imagina un tablero de auto con tres velocímetros que marcan lo mismo. Mucha información… y casi nada nueva. Para manejar bien necesitas saber cosas distintas: hacia dónde va el camino, a qué velocidad vas y qué tan irregular está el tramo. Con los indicadores pasa igual.',
    question: {
      prompt: 'Pones RSI, Estocástico y Williams %R en la misma gráfica, y los tres dicen «sobrecompra». ¿Qué ganaste?',
      options: ['Tres confirmaciones independientes', 'Casi nada: los tres miden lo mismo (impulso)', 'Una señal de venta segura', 'Más precisión en la dirección'],
      answer: 1,
      explanation:
        'Eso se llama [[redundancia técnica|redundancia]]. Conviene combinar herramientas con funciones distintas: [[impulso|momentum]], volatilidad y fuerza de tendencia. En esta lección verás qué mide cada una.',
    },
  },
  chapters: [
    {
      id: 'rsi',
      kicker: 'CAPÍTULO 1',
      title: 'Impulso: RSI, MACD y Estocástico',
      icon: 'fa-solid fa-gauge-high',
      blocks: [
        { type: 'step', title: 'El RSI' },
        {
          type: 'text',
          paragraphs: [
            'El [[RSI|rsi]] (Índice de Fuerza Relativa), creado por J. Welles Wilder, mide la velocidad de los movimientos del precio en una escala de 0 a 100. Su ajuste estándar es de 14 periodos.',
            'Arriba de 70 se considera [[sobrecompra]]: el precio subió muy rápido. Debajo de 30 se considera [[sobreventa]]: cayó muy rápido. Pero ojo: en una tendencia fuerte el RSI puede quedarse en sobrecompra mucho tiempo mientras el precio sigue subiendo.',
            'Una [[divergencia]] aparece cuando el precio y el RSI no están de acuerdo. Divergencia bajista: el precio marca un máximo más alto, pero el RSI un máximo más bajo. Divergencia alcista: el precio marca un mínimo más bajo, pero el RSI un mínimo más alto.',
          ],
        },
        { type: 'widget', widget: 'rsi-lab' },
        { type: 'step', title: 'MACD y Estocástico' },
        {
          type: 'cards',
          flipLabel: 'Ver más',
          backLabel: 'en la práctica',
          hint: 'Toca cada indicador.',
          cards: [
            {
              icon: 'fa-solid fa-code-compare',
              title: 'MACD · 12, 26, 9',
              front: 'Resta la EMA de 26 periodos a la EMA de 12. Le agrega una línea de señal (EMA de 9 sobre el MACD) y un histograma.',
              back: 'Cuando la línea MACD cruza por arriba de su señal, es una señal alcista de impulso. El histograma muestra la distancia entre las dos.',
            },
            {
              icon: 'fa-solid fa-wave-square',
              title: 'Estocástico KDJ',
              front: 'Compara dónde cerró el precio dentro del rango entre el máximo más alto y el mínimo más bajo de varios periodos.',
              back: 'Es más rápido y sensible que un RSI de 14, por eso se usa para afinar giros de corto plazo.',
            },
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'El precio hace un mínimo más bajo, pero el RSI marca un mínimo más alto. ¿Qué es?',
              options: ['Divergencia bajista', 'Divergencia alcista', 'Sobrecompra', 'Un Squeeze'],
              answer: 1,
              explanation: 'Las ventas pierden fuerza: posible agotamiento antes de un rebote.',
            },
          ],
        },
      ],
    },
    {
      id: 'bollinger',
      kicker: 'CAPÍTULO 2',
      title: 'Volatilidad: Bandas de Bollinger',
      icon: 'fa-solid fa-arrows-left-right-to-line',
      blocks: [
        { type: 'step', title: 'Cómo se construyen' },
        {
          type: 'text',
          paragraphs: [
            'Las Bandas de Bollinger, de John Bollinger, tienen una SMA de 20 periodos al centro y dos bandas a 2 [[desviaciones estándar|desviacion]] arriba y abajo. La desviación estándar mide qué tan dispersos están los precios respecto a su promedio.',
            'Con 2 desviaciones, la banda cubre cerca del 95% de los precios habituales. Cuando el mercado se calma, las bandas se juntan: eso es el [[Squeeze|squeeze]]. Suele anunciar un movimiento amplio, pero no dice hacia dónde.',
            'Tocar la banda superior no obliga al precio a caer: en un impulso fuerte, el precio puede «caminar» pegado a la banda.',
          ],
        },
        {
          type: 'formula',
          title: 'Bandas de Bollinger',
          formula: 'Banda superior = SMA 20 + 2 × σ',
          parts: [
            { symbol: 'Banda inferior', meaning: 'SMA 20 − 2 × σ' },
            { symbol: 'σ', meaning: 'la desviación estándar de los últimos 20 cierres' },
          ],
        },
        {
          type: 'calc',
          prompt: 'La SMA 20 de una acción está en $50 MXN y la desviación estándar de los últimos 20 cierres es $1.50. ¿Dónde está la banda superior?',
          data: ['SMA 20: $50.00 MXN', 'Desviación estándar (σ): $1.50', 'Configuración: 2 desviaciones'],
          answer: 53,
          tolerance: 0.01,
          prefix: '$',
          hint: 'Multiplica la desviación por 2 y súmala a la media.',
          solution: ['2 × $1.50 = $3.00', 'Banda superior = $50 + $3 = $53.00', 'Banda inferior = $50 − $3 = $47.00'],
        },
        { type: 'widget', widget: 'bollinger-lab' },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Las bandas llevan semanas muy juntas. ¿Qué puedes esperar?',
              options: ['Una subida segura', 'Un movimiento amplio, en una dirección que todavía hay que confirmar', 'Que el precio se quede quieto para siempre', 'Una caída segura'],
              answer: 1,
              explanation: 'El Squeeze avisa que viene energía, no hacia dónde va a salir.',
            },
          ],
        },
      ],
    },
    {
      id: 'adx',
      kicker: 'CAPÍTULO 3',
      title: 'Fuerza: el ADX y la combinación sin redundancia',
      icon: 'fa-solid fa-dumbbell',
      blocks: [
        { type: 'step', title: 'El ADX mide fuerza, no dirección' },
        {
          type: 'text',
          paragraphs: [
            'El [[ADX|adx]] (Índice Direccional Promedio), también de Wilder y con 14 periodos, mide qué tan fuerte es la tendencia, sin importar si sube o baja.',
            'Debajo de 20: mercado lateral o sin tendencia clara. Arriba de 25: hay una tendencia activa y con fuerza. Un ADX de 48 durante una caída no dice que la caída se acabó: dice que la tendencia bajista es muy fuerte.',
          ],
        },
        {
          type: 'sort',
          prompt: 'Clasifica cada lectura del ADX.',
          bins: [
            { id: 'flat', label: 'Sin tendencia', icon: 'fa-solid fa-arrows-left-right' },
            { id: 'strong', label: 'Tendencia fuerte', icon: 'fa-solid fa-bolt' },
          ],
          items: [
            { text: 'ADX en 12 con el precio de lado', bin: 'flat', why: 'Debajo de 20: no conviene usar estrategias de seguimiento de tendencia.' },
            { text: 'ADX en 48 durante una caída', bin: 'strong', why: 'Tendencia bajista firme y acelerada.' },
            { text: 'ADX que sube de 18 a 31', bin: 'strong', why: 'Al cruzar 25 desde abajo, la tendencia gana fuerza.' },
            { text: 'ADX en 16', bin: 'flat', why: 'Lateralidad.' },
          ],
        },
        { type: 'step', title: 'Combinar sin repetir' },
        {
          type: 'match',
          prompt: 'Une cada indicador con la familia a la que pertenece.',
          pairs: [
            { left: 'RSI', right: 'Impulso: zonas extremas y divergencias' },
            { left: 'MACD', right: 'Seguimiento: cruces de dos medias exponenciales' },
            { left: 'Bandas de Bollinger', right: 'Volatilidad: dispersión y Squeeze' },
            { left: 'ADX', right: 'Fuerza: intensidad de la tendencia' },
          ],
        },
        {
          type: 'simple',
          text: 'Una buena combinación usa una herramienta de cada familia, como Bollinger + RSI + ADX.',
          example:
            'Ejemplo: después de un Squeeze, el precio toca la banda inferior; el RSI sale de 26 con un mínimo más alto que el anterior (divergencia alcista) y el ADX supera 25. Tres datos distintos apuntan en la misma dirección.',
        },
        {
          type: 'case',
          icon: 'fa-solid fa-gamepad',
          title: 'GameStop y la sobrecompra (enero de 2021)',
          story:
            'En enero de 2021, miles de inversionistas en foros de internet empujaron la acción de GameStop, que tenía muchísimas posiciones en corto. El precio subió más de 1,600% en pocas semanas y el RSI pasó muchos días seguidos en sobrecompra. El fondo Melvin Capital, que apostaba a la baja, perdió alrededor del 53% de su capital ese mes.',
          flags: [
            'El RSI arriba de 70 no impidió que el precio siguiera subiendo durante días.',
            'Vender en corto solo porque un oscilador está en sobrecompra es ir contra un impulso que puede ser enorme.',
            'Sin un plan de salida ni stop-loss, una posición contra la tendencia puede crecer en pérdidas muy rápido.',
          ],
          lesson: 'La sobrecompra describe velocidad, no un techo. Espera confirmación y controla tu riesgo.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: '¿Cuál de estas combinaciones evita la redundancia técnica?',
              options: ['RSI + Estocástico + Williams %R', 'Bollinger + RSI + ADX', 'EMA 9 + EMA 10 + EMA 11', 'Tres RSI con periodos distintos'],
              answer: 1,
              explanation: 'Volatilidad, impulso y fuerza: tres funciones distintas que se complementan.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Sé leer las zonas 70 y 30 del RSI y no vendo solo porque pasó de 70.',
      'Reconozco una divergencia alcista y una bajista.',
      'Sé calcular una Banda de Bollinger y qué significa un Squeeze.',
      'Sé que el ADX mide fuerza y no dirección, y combino indicadores de familias distintas.',
    ],
    practice: [
      { title: 'Divergencia en gráfica diaria', text: 'Busca un tramo donde el precio marque un máximo más alto y el RSI uno más bajo. Anota qué pasó después.' },
      { title: 'Mide un Squeeze', text: 'Encuentra un tramo con las bandas muy juntas y mide el porcentaje que se movió el precio cuando se abrieron.' },
      { title: 'Filtro con ADX', text: 'Revisa un activo que se mueva de lado y comprueba que su ADX esté debajo de 20.' },
    ],
    sources: [{ label: 'Bloomberg: Melvin Capital perdió 53% en enero de 2021', url: 'https://www.bloomberg.com/news/articles/2021-01-31/melvin-lost-53-in-january-hurt-by-gamestop-other-bets-dj' }],
  },
  glossary: {
    redundancia: { term: 'Redundancia técnica', definition: 'Usar varios indicadores que miden lo mismo. Repiten el mensaje sin añadir información.' },
    momentum: { term: 'Impulso (momentum)', definition: 'La velocidad o fuerza con la que avanza o retrocede el precio.' },
    rsi: { term: 'RSI', definition: 'Índice de Fuerza Relativa: oscilador de 0 a 100 que mide la velocidad del precio. Estándar: 14 periodos.' },
    sobrecompra: { term: 'Sobrecompra', definition: 'RSI arriba de 70 tras una subida rápida. No significa que el precio vaya a caer de inmediato.' },
    sobreventa: { term: 'Sobreventa', definition: 'RSI debajo de 30 tras una caída rápida.' },
    divergencia: { term: 'Divergencia', definition: 'Cuando el precio y el oscilador no coinciden: uno marca un extremo nuevo y el otro no.' },
    desviacion: { term: 'Desviación estándar', definition: 'Medida de qué tan dispersos están los precios respecto a su promedio.' },
    squeeze: { term: 'Squeeze', definition: 'Compresión de las Bandas de Bollinger: el mercado está en calma y suele venir un movimiento amplio.' },
    adx: { term: 'ADX', definition: 'Índice Direccional Promedio: mide la fuerza de la tendencia de 0 a 100, sin indicar si sube o baja.' },
  },
}
