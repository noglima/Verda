export type EducationCategory =
  | 'Organização financeira pessoal'
  | 'Planejamento financeiro'
  | 'Reserva de emergência'
  | 'Controle de gastos'
  | 'Investimentos para iniciantes'
  | 'Renda fixa'
  | 'Renda variável'
  | 'Juros compostos'
  | 'Independência financeira'
  | 'Psicologia financeira';

export const EDUCATION_CATEGORIES: EducationCategory[] = [
  'Organização financeira pessoal',
  'Planejamento financeiro',
  'Reserva de emergência',
  'Controle de gastos',
  'Investimentos para iniciantes',
  'Renda fixa',
  'Renda variável',
  'Juros compostos',
  'Independência financeira',
  'Psicologia financeira',
];

export interface EducationArticle {
  id: string;
  title: string;
  category: EducationCategory;
  readTimeMin: number;
  summary: string;
  imageUrl?: string;
  sections: {
    heading: string;
    paragraphs: string[];
  }[];
  keyTakeaway: string;
}

export const EDUCATION_ARTICLES: EducationArticle[] = [
  {
    id: 'art-organizacao-pessoal',
    title: 'Como mapear sua vida financeira em 3 passos simples',
    category: 'Organização financeira pessoal',
    readTimeMin: 5,
    summary:
      'Entenda por onde começar quando suas contas parecem confusas e crie um painel claro do que entra e do que sai.',
    imageUrl: '/src/assets/images/edu_org_financeira_1797012548728.jpg',
    sections: [
      {
        heading: '1. Enxergue a renda líquida real',
        paragraphs: [
          'O primeiro erro de quem tenta organizar as finanças é planejar com base no salário bruto ou em ganhos incertos. Antes de definir limites, liste apenas o dinheiro que efetivamente cai na sua conta após descontos e impostos.',
          'Se a sua renda varia de um mês para o outro (como em trabalhos autônomos ou comissões), utilize a média dos últimos três a seis meses ou considere o menor valor recente como base para compromissos fixos.',
        ],
      },
      {
        heading: '2. Separe custos essenciais de escolhas de estilo de vida',
        paragraphs: [
          'Agrupar despesas por função ajuda a identificar onde há margem real para ajustes. Moradia, alimentação básica, transporte e saúde formam a base obrigatória. Lazer, assinaturas e compras eventuais são flexíveis.',
          'Não é necessário cortar tudo que traz bem-estar; o objetivo da organização é saber exatamente quanto cada área consome do seu mês.',
        ],
      },
      {
        heading: '3. Crie uma rotina semanal de 10 minutos',
        paragraphs: [
          'Deixar para conferir extratos apenas no fim do mês gera surpresas desagradáveis. Reserve um horário fixo na semana para registrar gastos menores e verificar se as metas de planejamento permanecem dentro do previsto.',
        ],
      },
    ],
    keyTakeaway:
      'Organização financeira não significa restrição extrema, mas sim visibilidade para decidir com tranquilidade.',
  },
  {
    id: 'art-planejamento-financeiro',
    title: 'Regra 50-30-20 e orçamentos por valor fixo: qual escolher?',
    category: 'Planejamento financeiro',
    readTimeMin: 6,
    summary:
      'Compare os principais métodos de distribuição de renda e descubra como adaptar um plano realista à sua fase de vida.',
    sections: [
      {
        heading: 'O modelo percentual (50-30-20)',
        paragraphs: [
          'Popular pela simplicidade, o método divide a renda líquida em três grandes blocos: 50% para necessidades básicas, 30% para estilo de vida e desejos pessoais e 20% para investimentos, quitação de dívidas ou construção de reservas.',
          'Sua maior vantagem é a flexibilidade: se a renda aumenta ou diminui, os limites acompanham proporcionalmente.',
        ],
      },
      {
        heading: 'O orçamento por valores fixos',
        paragraphs: [
          'Quando você possui despesas muito bem definidas ou renda variável, estipular tetos em reais por categoria (como R$ 1.500 para moradia e R$ 800 para alimentação) pode ser mais intuitivo do que trabalhar com percentuais.',
          'Ele impede que aumentos pontuais de renda se transformem automaticamente em aumento de gastos fixos.',
        ],
      },
      {
        heading: 'Ajuste sem culpa',
        paragraphs: [
          'Em grandes cidades, custos de moradia e transporte frequentemente ultrapassam 50%. Nesses casos, um plano 60-25-15 ou 55-25-20 é completamente válido. O melhor planejamento é aquele que você consegue sustentar por vários meses.',
        ],
      },
    ],
    keyTakeaway:
      'Um planejamento só funciona quando reflete a sua realidade atual e é revisado conforme seus objetivos mudam.',
  },
  {
    id: 'art-reserva-emergencia',
    title: 'Reserva de emergência: o alicerce antes de qualquer investimento',
    category: 'Reserva de emergência',
    readTimeMin: 5,
    summary:
      'Saiba calcular o tamanho ideal do seu colchão de segurança, onde deixá-lo aplicado e quando utilizá-lo.',
    imageUrl: '/src/assets/images/edu_reserva_emergencia_1797012550848.jpg',
    sections: [
      {
        heading: 'Quanto guardar e como calcular',
        paragraphs: [
          'A reserva de emergência deve cobrir entre 3 e 12 meses do seu custo de vida essencial — não do seu salário total, mas do mínimo necessário para manter moradia, alimentação, contas básicas e saúde em dia.',
          'Profissionais com renda estável podem mirar em 6 meses; autônomos ou empreendedores ganham mais tranquilidade com 9 a 12 meses.',
        ],
      },
      {
        heading: 'Onde manter o dinheiro seguro e acessível',
        paragraphs: [
          'Reserva de emergência não busca a maior rentabilidade do mercado, mas sim liquidez diária e baixíssimo risco. Aplicações pós-fixadas de renda fixa com resgate imediato (como Tesouro Selic ou CDBs de liquidez diária de instituições sólidas) cumprem esse papel.',
        ],
      },
      {
        heading: 'O que realmente é uma emergência',
        paragraphs: [
          'Despesas médicas inesperadas, perda de renda ou reparos urgentes na casa justificam o uso da reserva. Promoções de viagem ou compras planejadas devem ter objetivos separados.',
        ],
      },
    ],
    keyTakeaway:
      'A reserva transforma imprevistos financeiros graves em meros contratempos administrativos.',
  },
  {
    id: 'art-controle-gastos',
    title: 'Gastos invisíveis e assinaturas: como recuperar margem mensal',
    category: 'Controle de gastos',
    readTimeMin: 4,
    summary:
      'Pequenas cobranças recorrentes e compras por impulso podem comprometer até 15% do orçamento sem serem notadas.',
    sections: [
      {
        heading: 'O peso dos gastos recorrentes pequenos',
        paragraphs: [
          'Um serviço de streaming pouco usado, taxas de entrega frequentes e compras de conveniência raramente assustam isoladamente. Somados ao longo de 12 meses, porém, representam o equivalente a uma viagem ou vários aportes na reserva.',
        ],
      },
      {
        heading: 'A auditoria trimestral',
        paragraphs: [
          'A cada três meses, filtre suas despesas por categoria e revise todas as assinaturas ativas. Pergunte para cada item: se eu precisasse contratar hoje novamente pelo mesmo preço, eu pagaria?',
        ],
      },
      {
        heading: 'Regra das 48 horas para compras não essenciais',
        paragraphs: [
          'Antes de finalizar compras parceladas ou de lazer acima de um valor que você definir, aguarde 48 horas. Boa parte dos impulsos perde força quando o desejo imediato esfria.',
        ],
      },
    ],
    keyTakeaway:
      'Controlar gastos não é cortar o café diário; é eliminar desperdícios que não trazem satisfação real.',
  },
  {
    id: 'art-investimentos-iniciantes',
    title: 'Primeiros passos para investir sem complicação',
    category: 'Investimentos para iniciantes',
    readTimeMin: 6,
    summary:
      'Conheça os três pilares de qualquer investimento — segurança, liquidez e rentabilidade — antes de aplicar seu dinheiro.',
    imageUrl: '/src/assets/images/edu_investimentos_1797012549323.jpg',
    sections: [
      {
        heading: 'O tripé dos investimentos',
        paragraphs: [
          'Nenhum investimento oferece ao mesmo tempo segurança máxima, resgate imediato e retorno muito acima da média. Todo ativo equilibra segurança (risco de perda), liquidez (facilidade de virar dinheiro na mão) e rentabilidade (retorno esperado).',
        ],
      },
      {
        heading: 'Alinhe cada objetivo ao prazo correto',
        paragraphs: [
          'Dinheiro com prazo curto (até 2 anos), como reserva ou viagem próxima, exige previsibilidade e liquidez. Objetivos de médio e longo prazo (5, 10 ou 20 anos), como aposentadoria, permitem aceitar oscilações em busca de proteção contra a inflação e crescimento real.',
        ],
      },
      {
        heading: 'Constância supera o valor inicial',
        paragraphs: [
          'Esperar "sobrar muito dinheiro" costuma adiar o primeiro passo por anos. Aportes mensais consistentes, mesmo modestos, criam o hábito e permitem aprender na prática com segurança.',
        ],
      },
    ],
    keyTakeaway:
      'Comece entendendo o prazo e o objetivo do seu dinheiro; o produto financeiro vem sempre depois disso.',
  },
  {
    id: 'art-renda-fixa',
    title: 'Renda fixa na prática: prefixado, pós-fixado e inflação',
    category: 'Renda fixa',
    readTimeMin: 6,
    summary:
      'Desmistifique CDI, Selic e IPCA e entenda como funcionam os títulos públicos e privados mais comuns.',
    sections: [
      {
        heading: 'Como funciona o pós-fixado',
        paragraphs: [
          'Nos títulos pós-fixados, a rentabilidade acompanha uma taxa de referência da economia, geralmente a Selic ou o CDI. Eles tendem a ter baixa oscilação diária e são indicados para reserva de emergência e objetivos de curto prazo.',
        ],
      },
      {
        heading: 'Títulos atrelados à inflação (IPCA+)',
        paragraphs: [
          'Títulos indexados à inflação pagam a variação do IPCA acrescida de uma taxa fixa real. Eles são valiosos para metas de longo prazo porque protegem o poder de compra ao longo das décadas.',
        ],
      },
      {
        heading: 'Atenção à marcação a mercado e ao imposto',
        paragraphs: [
          'Títulos prefixados e IPCA+ com vencimento distante podem variar de preço se você vendê-los antes do vencimento. Além disso, a maioria dos títulos de renda fixa segue a tabela regressiva de Imposto de Renda: quanto maior o tempo aplicado, menor a alíquota sobre o lucro.',
        ],
      },
    ],
    keyTakeaway:
      'Renda fixa é a base de estabilidade de uma carteira, mas exige atenção a prazo, liquidez e proteção contra inflação.',
  },
  {
    id: 'art-renda-variavel',
    title: 'Renda variável: entendendo riscos, oscilações e longo prazo',
    category: 'Renda variável',
    readTimeMin: 6,
    summary:
      'Por que ações e fundos imobiliários oscilam diariamente e qual o papel da diversificação para reduzir riscos.',
    sections: [
      {
        heading: 'O que torna a renda variável diferente',
        paragraphs: [
          'Ao contrário da renda fixa, não há uma taxa combinada no momento da aplicação. Você se torna sócio de empresas ou cotista de empreendimentos imobiliários, participando tanto do crescimento quanto das oscilações de mercado.',
        ],
      },
      {
        heading: 'Por que o horizonte de tempo importa',
        paragraphs: [
          'No curto prazo, preços reagem a notícias, juros e humor do mercado. Em janelas de muitos anos, os resultados das empresas e a geração de renda tendem a prevalecer. Por isso, dinheiro necessário nos próximos meses não deve ficar exposto à renda variável.',
        ],
      },
      {
        heading: 'Diversificação consciente',
        paragraphs: [
          'Concentrar todo o patrimônio em um único setor ou ativo amplia o risco sem necessidade. Construir exposição gradualmente, respeitando seu perfil de tolerância a oscilações, traz tranquilidade para atravessar momentos de queda.',
        ],
      },
    ],
    keyTakeaway:
      'Renda variável exige reserva formada, horizonte de longo prazo e conforto emocional com oscilações temporárias.',
  },
  {
    id: 'art-juros-compostos',
    title: 'O efeito silencioso dos juros compostos ao longo do tempo',
    category: 'Juros compostos',
    readTimeMin: 5,
    summary:
      'Veja por que o tempo costuma ser mais poderoso do que o valor do aporte mensal na construção de patrimônio.',
    imageUrl: '/src/assets/images/edu_juros_compostos_1797012549144.jpg',
    sections: [
      {
        heading: 'Juros sobre juros',
        paragraphs: [
          'Nos juros simples, o rendimento incide apenas sobre o valor original. Nos juros compostos, os rendimentos de cada mês se somam ao capital e passam a gerar novos rendimentos nos meses seguintes.',
        ],
      },
      {
        heading: 'A curva exponencial nos últimos anos',
        paragraphs: [
          'Nos primeiros anos de investimento, quase todo o saldo vem dos seus próprios aportes. Porém, após alguns anos de disciplina, o rendimento mensal gerado pelo patrimônio acumulado passa a superar o valor que você deposita do próprio bolso.',
        ],
      },
      {
        heading: 'O outro lado: cuidado com dívidas caras',
        paragraphs: [
          'A mesma matemática que multiplica investimentos pode acelerar dívidas de rotativo de cartão ou cheque especial. Quitar dívidas de juros altos é, quase sempre, o melhor retorno financeiro possível antes de investir.',
        ],
      },
    ],
    keyTakeaway:
      'Começar cedo — mesmo com pouco — dá aos juros compostos o ingrediente mais escasso: tempo.',
  },
  {
    id: 'art-independencia-financeira',
    title: 'Independência financeira: do conceito aos números reais',
    category: 'Independência financeira',
    readTimeMin: 7,
    summary:
      'Entenda como estimar o patrimônio necessário para gerar renda passiva sustentável e conquistar liberdade de escolha.',
    sections: [
      {
        heading: 'O que é independência financeira',
        paragraphs: [
          'Independência financeira significa acumular patrimônio suficiente para que os rendimentos reais cubram suas despesas mensais, permitindo que você trabalhe por escolha e propósito, não apenas por obrigação imediata.',
        ],
      },
      {
        heading: 'A taxa de poupança é o motor principal',
        paragraphs: [
          'Mais importante do que acertar o investimento perfeito é a diferença entre o quanto você ganha e o quanto gasta. Elevar sua taxa de poupança reduz simultaneamente o tempo necessário para acumular e o custo de vida que precisará sustentar.',
        ],
      },
      {
        heading: 'Construção por etapas',
        paragraphs: [
          'Divida a jornada em marcos claros: primeiro sair de dívidas caras, depois completar a reserva de emergência, alcançar 1 ano de despesas investido e assim por diante. Celebrar marcos intermediários mantém a motivação alta.',
        ],
      },
    ],
    keyTakeaway:
      'Independência financeira é construída na soma de pequenas decisões repetidas ao longo dos anos.',
  },
  {
    id: 'art-psicologia-financeira',
    title: 'Psicologia financeira: como emoções moldam suas decisões',
    category: 'Psicologia financeira',
    readTimeMin: 5,
    summary:
      'Descubra os vieses comportamentais mais comuns — como efeito manada e aversão à perda — e como proteger seu planejamento.',
    sections: [
      {
        heading: 'Dinheiro raramente é apenas matemática',
        paragraphs: [
          'A maioria das decisões financeiras acontece sob cansaço, ansiedade ou euforia. Reconhecer os momentos em que você tende a gastar para aliviar estresse é um passo prático muito mais eficaz do que apenas decorar planilhas.',
        ],
      },
      {
        heading: 'Automatize o que é importante',
        paragraphs: [
          'Transferir o valor destinado aos seus objetivos logo no dia em que a renda entra reduz o esforço de força de vontade ao longo do mês. Quando o investimento é prioridade no início do ciclo, o orçamento naturalmente se ajusta ao restante.',
        ],
      },
      {
        heading: 'Comparação social e consumo silencioso',
        paragraphs: [
          'Muitas metas financeiras se perdem na tentativa de acompanhar um padrão de vida aparente de terceiros. Definir o que é suficiente para você traz paz mental e acelera seus objetivos genuínos.',
        ],
      },
    ],
    keyTakeaway:
      'Bons sistemas e automação vencem a força de vontade nos dias em que a rotina aperta.',
  },
];
