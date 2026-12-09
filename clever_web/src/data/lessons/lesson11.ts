import type { RichLessonContent } from './richLessonTypes'

export const LESSON_11: RichLessonContent = {
  id: '1.1',
  hook: {
    title: 'Empecemos con un sueldo real',
    text: 'Piensa en una profesionista en México que gana $35,000 al mes. Antes de que pueda invertir un solo peso, su sueldo pasa por varios filtros. Recorre cada descuento y mira con cuánto se queda de verdad.',
    widget: 'salary-flow',
    question: {
      prompt: 'Si esos $17,356 se quedan quietos en una cuenta que paga casi 0%, dentro de un año…',
      options: ['Te alcanzará para más cosas', 'Tendrás los mismos pesos, pero te alcanzarán para menos', 'El banco te quitará pesos de tu saldo', 'El banco te pagará lo que subieron los precios'],
      answer: 1,
      explanation:
        'El número en tu estado de cuenta no baja, pero los precios sí suben. Con el mismo saldo compras menos: tu [[rendimiento real|rendimiento-real]] es negativo. Esta lección te enseña a evitarlo.',
    },
  },
  chapters: [
    {
      id: 'valor',
      kicker: 'CAPÍTULO 1',
      title: 'El valor de tu dinero',
      icon: 'fa-solid fa-basket-shopping',
      blocks: [
        { type: 'step', title: 'Qué es la inflación' },
        {
          type: 'simple',
          text: 'La [[inflación]] es cuando, con el mismo billete, te alcanza para menos cosas.',
          example:
            'Si hoy tu despensa cuesta $1,000 y los precios suben 4% en el año, el próximo año esa misma despensa te costará unos $1,040. Tus $1,000 siguen siendo $1,000, pero ya no te alcanzan.',
        },
        {
          type: 'text',
          paragraphs: [
            'En México, el [[Banco de México|banxico]] tiene una tarea principal: cuidar el [[poder adquisitivo]] del peso. Para eso busca que la inflación se quede cerca de 3% al año, con un margen de un punto hacia arriba o hacia abajo (entre 2% y 4%).',
            'La regla de oro de esta lección: si tu dinero rinde menos que la inflación, estás perdiendo patrimonio aunque tu saldo no baje.',
          ],
        },
        { type: 'step', title: 'Laboratorio: el ladrón invisible' },
        { type: 'widget', widget: 'inflation-lab' },
        { type: 'step', title: 'Cinco cosas que le pueden pasar a tu dinero' },
        {
          type: 'cards',
          hint: 'Toca cada tarjeta para ver cómo te afecta.',
          cards: [
            {
              icon: 'fa-solid fa-arrow-trend-up',
              title: 'Inflación',
              tag: 'La más común',
              front: 'Los precios de casi todo suben poco a poco y de forma sostenida.',
              back: 'El efectivo que tienes guardado sin rendimiento compra cada vez menos.',
            },
            {
              icon: 'fa-solid fa-arrow-trend-down',
              title: 'Deflación',
              front: 'Los precios bajan durante mucho tiempo porque la gente y las empresas dejan de comprar y de pedir créditos.',
              back: 'Suena bien, pero todos posponen compras esperando precios más bajos: la economía se frena, sube el desempleo y tus deudas pesan más.',
            },
            {
              icon: 'fa-solid fa-money-bill-transfer',
              title: 'Devaluación o depreciación',
              front: 'El peso vale menos frente a otras monedas, como el dólar o el euro.',
              back: 'Todo lo importado se encarece: celulares, autos, medicinas e insumos que pagan las empresas en dólares.',
            },
            {
              icon: 'fa-solid fa-cloud-rain',
              title: 'Estanflación',
              front: 'Precios altos, economía estancada y desempleo, todo al mismo tiempo.',
              back: 'Golpea al consumo y a las inversiones tradicionales a la vez. Es de los escenarios más difíciles para cualquier inversionista.',
            },
            {
              icon: 'fa-solid fa-fire',
              title: 'Hiperinflación',
              tag: 'Caso extremo',
              front: 'Los precios suben más de 50% en un solo mes.',
              back: 'El ahorro en moneda local se destruye en semanas y la gente corre a cambiarlo por dólares o bienes.',
            },
          ],
        },
        {
          type: 'more',
          title: 'Para saber más: devaluación contra depreciación, y los casos extremos',
          paragraphs: [
            'Técnicamente se dice devaluación cuando el gobierno o el banco central bajan el valor de la moneda por decisión propia, en un régimen de tipo de cambio fijo. Se dice depreciación cuando el valor baja por la oferta y la demanda, como pasa con el peso mexicano, que es de libre flotación.',
            'En la estanflación los bancos centrales enfrentan un dilema: si suben las tasas de interés para frenar los precios, la economía se enfría todavía más; si las bajan para ayudar al crecimiento, los precios se aceleran.',
            'El economista Phillip Cagan definió la hiperinflación como alzas de precios superiores a 50% mensual. En ese punto la moneda deja de servir para ahorrar.',
          ],
          table: {
            header: ['Fenómeno', 'Qué pasa con los precios', 'Qué le pasa a tu patrimonio'],
            rows: [
              ['Inflación', 'Suben de forma general y sostenida', 'El efectivo ocioso pierde poder de compra'],
              ['Deflación', 'Bajan por caída de la demanda', 'Las deudas pesan más y los ingresos se contraen'],
              ['Devaluación o depreciación', 'El peso pierde valor frente a otras monedas', 'Compras menos de lo que viene de fuera'],
              ['Estanflación', 'Inflación alta con estancamiento y desempleo', 'Castiga al consumo y a los activos tradicionales'],
              ['Hiperinflación', 'Alzas de más de 50% al mes', 'Destruye el ahorro en moneda local en semanas'],
            ],
          },
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Tienes $10,000 en una cuenta que paga 0% y la inflación del año fue 4%. ¿Qué pasó con tu dinero?',
              options: ['Sigues teniendo $10,000 y compras lo mismo', 'Sigues teniendo $10,000, pero compras menos', 'Ahora tienes $9,600 en la cuenta', 'Ganaste 4%'],
              answer: 1,
              explanation: 'Tu saldo no cambia, pero las cosas cuestan 4% más. Lo que puedes comprar equivale a unos $9,615 de hoy.',
            },
            {
              prompt: '¿Cuál es la meta de inflación del Banco de México?',
              options: ['0% al año', '3% al año, con margen de un punto', '10% al año', '50% al mes'],
              answer: 1,
              explanation: 'Banxico busca 3% anual con un rango de variabilidad de más o menos un punto: entre 2% y 4%.',
            },
            {
              prompt: 'El dólar pasa de $17 a $20 pesos. ¿Qué es lo más probable?',
              options: ['Los productos importados se encarecen', 'Todo se abarata', 'Tus deudas en pesos desaparecen', 'La inflación baja a cero'],
              answer: 0,
              explanation: 'Si el peso se deprecia, necesitas más pesos para pagar lo que se compra en dólares, así que lo importado sube de precio.',
            },
          ],
        },
      ],
    },
    {
      id: 'interes',
      kicker: 'CAPÍTULO 2',
      title: 'Pon tu dinero a trabajar',
      icon: 'fa-solid fa-seedling',
      blocks: [
        { type: 'step', title: 'Simple contra compuesto' },
        {
          type: 'simple',
          text: 'Con interés simple te pagan solo por lo que pusiste. Con interés compuesto también te pagan por lo que ya ganaste: tus intereses generan más intereses.',
          example: 'Es como una bola de nieve: al principio crece poco, pero entre más rueda, más nieve junta.',
        },
        {
          type: 'formula',
          title: 'Interés simple',
          formula: 'M = C × (1 + i × t)',
          parts: [
            { symbol: 'M', meaning: 'Monto final: lo que tendrás al terminar' },
            { symbol: 'C', meaning: 'Capital: el dinero que pones al inicio' },
            { symbol: 'i', meaning: 'Tasa por periodo, en decimal (6% se escribe 0.06)' },
            { symbol: 't', meaning: 'Número de periodos (por ejemplo, años)' },
          ],
          note: 'El interés de cada periodo siempre es C × i. Con $10,000 al 6% ganas $600 cada año, ni más ni menos: crece en línea recta.',
        },
        { type: 'step', title: 'La fórmula del interés compuesto' },
        {
          type: 'formula',
          title: 'Interés compuesto',
          formula: 'M = C × (1 + i)^{n}',
          parts: [
            { symbol: 'M', meaning: 'Monto final' },
            { symbol: 'C', meaning: 'Capital inicial' },
            { symbol: 'i', meaning: 'Tasa por periodo, en decimal' },
            { symbol: 'n', meaning: 'Número de periodos en que reinviertes (el exponente)' },
          ],
          note: 'El exponente n es el que hace que la curva se acelere: cada periodo el interés se calcula sobre un capital más grande.',
        },
        { type: 'step', title: 'Laboratorio: simple contra compuesto' },
        { type: 'widget', widget: 'compound-lab' },
        { type: 'step', title: 'Rendimiento real' },
        {
          type: 'text',
          paragraphs: [
            'Ahora junta los dos capítulos. La [[tasa nominal]] es la que te anuncian; el [[rendimiento real|rendimiento-real]] es lo que ganas después de descontar la inflación.',
            'Si tu inversión paga 5% y la inflación del año fue 5.5%, festejar ese 5% es un error: en realidad perdiste cerca de 0.5% de poder de compra. Y todavía falta restar el [[ISR|isr]] que te retienen por los intereses.',
            'Por eso en instrumentos como [[CETES|cetes]] o [[pagarés|pagare]] conviene activar la reinversión automática: cada vez que vence, tu dinero vuelve a trabajar sin días muertos.',
          ],
        },
        {
          type: 'warning',
          title: 'El interés compuesto también puede jugar en tu contra',
          text: 'Si en tu tarjeta de crédito pagas solo el mínimo, los intereses se suman a tu [[saldo insoluto]] y el mes siguiente pagas intereses sobre esos intereses. Es la misma bola de nieve, pero de deuda.',
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Inviertes $10,000 al 6% anual con interés simple. ¿Cuánto ganas en el año 3?',
              options: ['$600', '$636', '$674.16', '$1,800'],
              answer: 0,
              explanation: 'Con interés simple el interés siempre se calcula sobre los $10,000 iniciales: $10,000 × 0.06 = $600 cada año.',
            },
            {
              prompt: 'Con interés compuesto, ¿por qué el año 2 gana $636 y no $600?',
              options: ['Porque la tasa sube', 'Porque el interés del año 1 también genera interés', 'Porque te cobran comisión', 'Por la inflación'],
              answer: 1,
              explanation: 'En el año 2 la base ya es $10,600. Los $36 extra son el interés que generaron los $600 del primer año.',
            },
            {
              prompt: 'Tu inversión paga 5% y la inflación es de 5.5%. Tu rendimiento real es aproximadamente:',
              options: ['+10.5%', '+5%', '−0.5%', '0%'],
              answer: 2,
              explanation: 'Rendimiento real ≈ tasa − inflación = 5% − 5.5% = −0.5%. Tienes más pesos, pero compran menos.',
            },
          ],
        },
      ],
    },
    {
      id: 'impuestos',
      kicker: 'CAPÍTULO 3',
      title: 'Impuestos sin miedo',
      icon: 'fa-solid fa-stairs',
      blocks: [
        { type: 'step', title: 'Cómo funciona el ISR' },
        {
          type: 'simple',
          text: 'El [[ISR|isr]] funciona como una escalera: cada escalón cobra un porcentaje más alto, pero solo sobre la parte de tu sueldo que cae en ese escalón.',
          example: 'Por eso un aumento de sueldo nunca te deja con menos dinero en la mano, aunque subas de escalón.',
        },
        {
          type: 'text',
          paragraphs: [
            'En México el ISR de las personas no es una tasa igual para todos: es una tarifa progresiva. El artículo 96 de la Ley del ISR define las retenciones mensuales que tu empresa te hace en la nómina, y el artículo 152 la tarifa para el cálculo anual.',
            'Las tablas dividen el ingreso en rangos. Cada rango tiene un [[límite inferior]], una [[cuota fija]] y una [[tasa marginal]]. El cálculo siempre son tres pasos: restas el límite inferior, al excedente le aplicas el porcentaje y sumas la cuota fija.',
          ],
        },
        { type: 'step', title: 'La fórmula del ISR' },
        {
          type: 'formula',
          title: 'Cálculo del ISR mensual',
          formula: 'ISR = (Ingreso − Límite inferior) × % + Cuota fija',
          parts: [
            { symbol: 'Límite inferior', meaning: 'Dónde empieza tu escalón en la tabla' },
            { symbol: '%', meaning: 'La tasa marginal de ese escalón, solo para el excedente' },
            { symbol: 'Cuota fija', meaning: 'Lo que ya se cobró por todos los escalones de abajo' },
          ],
          note: 'Tasa marginal no es lo mismo que tasa efectiva. Con $35,000 al mes la marginal es 21.36%, pero en total pagas cerca de 16% de tu sueldo.',
        },
        { type: 'step', title: 'Laboratorio: la escalera del ISR' },
        { type: 'widget', widget: 'isr-lab' },
        { type: 'step', title: 'Mitos y discrepancia fiscal' },
        {
          type: 'myths',
          items: [
            {
              myth: 'Si me dan un aumento y subo de escalón, me cobran la tasa más alta sobre todo mi sueldo.',
              truth: 'La tasa más alta solo se aplica a la parte que pasa del límite inferior. Ganar más siempre te deja más dinero en la mano.',
            },
            {
              myth: 'Si deposito efectivo poco a poco, nadie se entera.',
              truth: 'Los bancos reportan al SAT los depósitos en efectivo que, sumados en un mes, pasan de $15,000.',
            },
          ],
        },
        {
          type: 'more',
          title: 'Para saber más: qué es la discrepancia fiscal',
          paragraphs: [
            'El [[SAT|sat]] cruza tu información bancaria y financiera. Según el artículo 91 de la Ley del ISR, hay [[discrepancia fiscal]] cuando en un año lo que gastas (compras, depósitos, inversiones o pagos con tarjeta de crédito) es mayor que lo que declaraste ganar.',
            'Si el SAT detecta una discrepancia, tienes 20 días para demostrar de dónde salió el dinero. Si no lo aclaras, lo toma como ingreso no declarado y te cobra el impuesto con actualizaciones, recargos y multas.',
            'La salida es sencilla: documenta el origen de tus depósitos, no mezcles préstamos sin contrato con tus ingresos y descarga cada año tus constancias de retención.',
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Ganas $35,000 al mes. ¿Sobre qué cantidad se aplica el 21.36%?',
              options: ['Sobre los $35,000 completos', 'Solo sobre lo que pasa del límite inferior: $17,466.35', 'Sobre la cuota fija', 'Sobre $17,533.65'],
              answer: 1,
              explanation: '$35,000 − $17,533.65 (límite inferior) = $17,466.35. Solo ese excedente paga 21.36%; lo de abajo ya está en la cuota fija.',
            },
            {
              prompt: 'Te dan un aumento y subes de escalón. ¿Qué pasa con tu sueldo neto?',
              options: ['Baja, porque ahora todo paga más', 'Sube, porque la tasa más alta solo aplica al excedente', 'Se queda igual', 'Depende del banco'],
              answer: 1,
              explanation: 'La tarifa es progresiva por tramos: cada peso extra paga como máximo la tasa de su escalón, así que siempre te queda algo.',
            },
            {
              prompt: '¿Qué puede activar una discrepancia fiscal?',
              options: ['Gastar con tarjeta más de lo que declaras ganar', 'Pagar tus impuestos a tiempo', 'Tener una cuenta de ahorro', 'Recibir tu nómina por transferencia'],
              answer: 0,
              explanation: 'Si tus gastos y depósitos del año superan tus ingresos declarados, el SAT puede presumir ingresos omitidos.',
            },
          ],
        },
      ],
    },
    {
      id: 'fintech',
      kicker: 'CAPÍTULO 4',
      title: 'Dónde poner tu dinero sin caer en fraudes',
      icon: 'fa-solid fa-shield-halved',
      blocks: [
        { type: 'step', title: 'Qué es una fintech legal' },
        {
          type: 'simple',
          text: 'Antes de darle tu dinero a una app, verifica que tenga permiso, igual que revisarías que un médico tenga cédula.',
          example: 'Que una app diga "Fintech" en su anuncio no significa nada. Lo que importa es que esté autorizada y que lo puedas comprobar.',
        },
        {
          type: 'text',
          paragraphs: [
            'El 9 de marzo de 2018 México publicó la Ley para Regular las Instituciones de Tecnología Financiera, conocida como [[Ley Fintech|fintech]]. Creó las [[ITF|itf]] y las dividió en dos tipos: plataformas de [[financiamiento colectivo|ifc]] y [[fondos de pago electrónico|ifpe]].',
            'Explora el mapa: toca cada tipo de institución y cada autoridad para ver qué hace y qué te conviene revisar.',
          ],
        },
        { type: 'step', title: 'Mapa de la Ley Fintech' },
        { type: 'widget', widget: 'fintech-map' },
        { type: 'step', title: 'Por qué te piden tantos datos' },
        {
          type: 'cards',
          hint: 'Toca cada tarjeta.',
          cards: [
            {
              icon: 'fa-solid fa-id-card',
              title: 'KYC',
              tag: 'Conoce a tu cliente',
              front: 'Al abrir tu cuenta te piden INE, CURP, comprobante de domicilio y a veces una selfie.',
              back: 'La institución confirma que de verdad eres tú. Así evita que alguien abra cuentas a tu nombre o use la plataforma para fraudes.',
            },
            {
              icon: 'fa-solid fa-magnifying-glass-dollar',
              title: 'AML',
              tag: 'Prevención de lavado',
              front: 'La plataforma vigila movimientos raros y los reporta.',
              back: 'Detecta y bloquea dinero de origen ilícito o que financia actividades criminales. Si una app no te pide nada para mover dinero, desconfía.',
            },
          ],
        },
        { type: 'step', title: 'Actividad: ¿está autorizada?' },
        { type: 'widget', widget: 'fintech-check' },
        { type: 'step', title: 'Aprende de un caso real' },
        {
          type: 'case',
          icon: 'fa-solid fa-coins',
          title: 'Caso real: OneCoin',
          story:
            'OneCoin, fundada por Ruja Ignatova, captó más de 4,000 millones de dólares prometiendo ganancias extraordinarias con una supuesta criptomoneda revolucionaria. No era lo que decía ser.',
          flags: [
            'No tenía una blockchain real que alguien pudiera verificar: era una base de datos que ellos mismos controlaban.',
            'Ningún regulador financiero la había autorizado: ni la CNBV, ni la SEC de Estados Unidos, ni los europeos.',
            'Pagaba a los primeros con el dinero de los nuevos y premiaba reclutar gente: un esquema Ponzi multinivel.',
          ],
          lesson: 'Verificar el registro en el SIPRES y en el padrón de la CNBV es un filtro obligatorio antes de invertir, por muy convincente que suene la promesa.',
        },
        { type: 'step', title: 'Aprende de un caso reciente' },
        {
          type: 'case',
          icon: 'fa-solid fa-microchip',
          title: 'Caso reciente: la caída de las tecnológicas ligadas a la IA (octubre de 2026)',
          story:
            'En octubre de 2026 las acciones de empresas ligadas a la inteligencia artificial en Estados Unidos y China cayeron con fuerza: el mercado empezó a dudar de que el enorme gasto en centros de datos fuera a convertirse en ganancias. Todavía se discute si fue el estallido de una burbuja o una corrección fuerte.',
          flags: [
            'Los precios subían más por la emoción de la historia que por las ganancias reales.',
            'Muchos inversionistas tenían casi todo su dinero en pocas empresas del mismo sector.',
            'El gasto crecía mucho más rápido que los ingresos que lo respaldaban.',
          ],
          lesson: 'Diversificar y revisar el contexto económico te protege cuando una narrativa de crecimiento se desinfla.',
        },
        {
          type: 'more',
          title: 'Para saber más: el sandbox regulatorio',
          paragraphs: [
            'La Ley Fintech permite que una empresa pruebe un modelo financiero novedoso con clientes reales, pero en un espacio controlado y supervisado por la CNBV: el [[sandbox regulatorio|sandbox]].',
            'La autorización es temporal: hasta 2 años, con posibilidad de extenderla 1 año más. No es un permiso permanente ni exime a la empresa de cumplir la ley.',
          ],
        },
        {
          type: 'check',
          questions: [
            {
              prompt: 'Una app promete 15% mensual garantizado y no aparece en el SIPRES. ¿Qué haces?',
              options: [
                'Invierto poquito para probar',
                'Desconfío: un rendimiento alto garantizado y sin registro son señales de fraude',
                'Invierto si mis amigos ya entraron',
                'Le pregunto a la app si es legal',
              ],
              answer: 1,
              explanation: 'Nadie serio garantiza rendimientos altos sin riesgo. Sin registro ni supervisión, si desaparece no tienes a quién reclamar.',
            },
            {
              prompt: '¿Para qué te piden INE y una selfie al abrir una cuenta?',
              options: ['Para venderte publicidad', 'Es KYC: verificar que de verdad eres tú', 'Para cobrarte ISR', 'No es necesario en apps legales'],
              answer: 1,
              explanation: 'KYC (conoce a tu cliente) es obligatorio. Una plataforma que no lo pide es una señal de alerta, no una ventaja.',
            },
            {
              prompt: '¿Qué autoridad atiende tus quejas y administra el registro SIPRES?',
              options: ['El SAT', 'La CONDUSEF', 'El IMSS', 'El Banco de México'],
              answer: 1,
              explanation: 'La CONDUSEF protege a los usuarios de servicios financieros, atiende quejas y publica el SIPRES.',
            },
          ],
        },
      ],
    },
    {
      id: 'plan',
      kicker: 'CIERRE',
      title: 'Tu plan de acción',
      icon: 'fa-solid fa-route',
      blocks: [
        { type: 'step', title: 'Tu plan: cuatro hábitos para empezar hoy' },
        {
          type: 'text',
          paragraphs: [
            'Ya terminaste los cuatro capítulos. Aquí todo lo que aprendiste se convierte en acciones que puedes hacer con tu propio dinero. Lee cada hábito y marca los que te comprometes a aplicar esta semana: es solo para ti y no cuenta para tu calificación.',
          ],
        },
        {
          type: 'plan',
          steps: [
            {
              title: 'Pon tu piso de rendimiento',
              text: 'Revisa la inflación anual que publica Banxico. No dejes ahorros de mediano o largo plazo en cuentas que paguen menos que esa cifra.',
            },
            {
              title: 'Activa la reinversión automática',
              text: 'En CETES o pagarés de instituciones reguladas, deja que al vencer se reinvierta solo. Así aprovechas el interés compuesto y no pierdes días sin rendimiento.',
            },
            {
              title: 'Revisa el SIPRES antes de depositar',
              text: 'Busca el nombre legal de la plataforma en el SIPRES de la CONDUSEF y en el padrón de la CNBV. Si no aparece, no deposites.',
            },
            {
              title: 'Ten tus papeles en orden',
              text: 'Guarda comprobantes del origen de tus depósitos, no mezcles préstamos sin contrato con tus ingresos y descarga tus constancias de retención para tu declaración.',
            },
          ],
        },
        { type: 'step', title: 'Errores comunes' },
        {
          type: 'myths',
          items: [
            {
              myth: 'Mi cuenta me paga 5%, así que estoy ganando.',
              truth: 'Si la inflación fue de 5.5%, en realidad perdiste poder de compra. Siempre resta la inflación y el ISR.',
            },
            {
              myth: 'Si dice "Fintech", es seguro.',
              truth: 'Muchas apps de préstamos o falsos fondos usan la palabra sin estar autorizadas. Verifica el registro, no la publicidad.',
            },
          ],
        },
      ],
    },
  ],
  closing: {
    selfCheck: [
      'Puedo explicar por qué dejar dinero sin rendimiento me hace perder poder de compra.',
      'Sé calcular paso a paso la diferencia entre interés simple y compuesto a varios años.',
      'Entiendo cómo funciona la tabla del ISR: límite inferior, cuota fija y tasa marginal.',
      'Sé qué puede activar una discrepancia fiscal ante el SAT.',
      'Sé verificar en el SIPRES si una plataforma está autorizada.',
      'Reconozco para qué sirven el KYC y el AML, y las señales de un esquema Ponzi.',
    ],
    practice: [
      {
        title: 'Usa la calculadora de interés compuesto',
        text: 'Prueba con tus propios montos y aportaciones mensuales en la herramienta de Finanzas personales.',
        url: '/analisis/finanzas-personales?vista=herramientas&herramienta=compound',
        urlLabel: 'Abrir calculadora',
      },
      {
        title: 'Busca una plataforma en el SIPRES',
        text: 'Elige una app de préstamos o de crowdfunding que conozcas y comprueba si aparece registrada.',
        url: 'https://webapps.condusef.gob.mx/SIPRES',
        urlLabel: 'Ir al SIPRES',
      },
    ],
    sources: [
      { label: 'Banco de México: portal de inflación', url: 'https://www.banxico.org.mx/portal-inflacion/' },
      {
        label: 'CNBV: Ley para Regular las Instituciones de Tecnología Financiera',
        url: 'https://www.cnbv.gob.mx/Normatividad/Ley%20para%20Regular%20las%20Instituciones%20de%20Tecnolog%C3%ADa%20Financiera.pdf',
      },
      { label: 'CONDUSEF: SIPRES', url: 'https://webapps.condusef.gob.mx/SIPRES' },
      { label: 'SAT: Anexo 8 de la RMF 2026 (tarifas de ISR)', url: 'https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf' },
      { label: 'INEGI: Unidad de Medida y Actualización', url: 'https://www.inegi.org.mx/temas/uma/' },
    ],
  },
  glossary: {
    inflación: { term: 'Inflación', definition: 'Aumento general y sostenido de los precios. Con el mismo dinero compras menos.' },
    'poder adquisitivo': { term: 'Poder adquisitivo', definition: 'Cuántas cosas puedes comprar con tu dinero. Baja cuando suben los precios.' },
    banxico: { term: 'Banco de México (Banxico)', definition: 'El banco central del país. Su tarea principal es mantener estable el valor del peso.' },
    'tasa nominal': { term: 'Tasa nominal', definition: 'El porcentaje que te anuncian, antes de restar la inflación y los impuestos.' },
    'rendimiento-real': { term: 'Rendimiento real', definition: 'Lo que de verdad ganas en poder de compra: la tasa menos la inflación (aproximadamente).' },
    cetes: { term: 'CETES', definition: 'Certificados de la Tesorería: el gobierno te pide prestado y te paga intereses. Son de los instrumentos más seguros en pesos.' },
    pagare: { term: 'Pagaré', definition: 'Inversión a plazo fijo en un banco: dejas tu dinero un tiempo y al final te lo devuelven con intereses.' },
    isr: { term: 'ISR', definition: 'Impuesto sobre la renta: lo que pagas al gobierno por tus ingresos, como tu sueldo o los intereses que ganas.' },
    'saldo insoluto': { term: 'Saldo insoluto', definition: 'Lo que todavía debes de un crédito. Sobre esa cantidad se calculan los intereses del periodo.' },
    'límite inferior': { term: 'Límite inferior', definition: 'El ingreso donde empieza un escalón de la tabla del ISR.' },
    'cuota fija': { term: 'Cuota fija', definition: 'La parte del ISR que corresponde a todos los escalones que están debajo del tuyo.' },
    'tasa marginal': { term: 'Tasa marginal', definition: 'El porcentaje que paga cada peso extra que ganas dentro de tu escalón. No se aplica a todo tu sueldo.' },
    sat: { term: 'SAT', definition: 'Servicio de Administración Tributaria: la autoridad que cobra los impuestos en México.' },
    'discrepancia fiscal': { term: 'Discrepancia fiscal', definition: 'Cuando en un año gastas o depositas más de lo que declaraste ganar.' },
    fintech: { term: 'Ley Fintech', definition: 'Ley de 2018 que regula a las empresas de tecnología financiera en México.' },
    itf: { term: 'ITF', definition: 'Institución de Tecnología Financiera: una fintech autorizada bajo la Ley Fintech.' },
    ifc: { term: 'Financiamiento colectivo', definition: 'Crowdfunding: plataformas que juntan a muchas personas para prestarle o invertir en un proyecto o empresa.' },
    ifpe: { term: 'Fondos de pago electrónico', definition: 'Billeteras digitales autorizadas para guardar y mover tu dinero sin ser un banco.' },
    sandbox: { term: 'Sandbox regulatorio', definition: 'Permiso temporal (hasta 2 años, más 1 de prórroga) para probar un modelo financiero nuevo bajo supervisión de la CNBV.' },
    sipres: { term: 'SIPRES', definition: 'Registro público de la CONDUSEF donde puedes comprobar si una institución financiera existe y está registrada.' },
  },
}
