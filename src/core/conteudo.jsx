// ── CALCULATOR DATA ────────────────────────────────────────────────────────────
const CALC_PEP_DB = {
  tirzepatide:{ name:'Tirzepatida',  tags:['Injetável','GLP-1/GIP'] },
  retatrutide:{ name:'Retatrutida',  tags:['Injetável','GLP-1'] },
  ghkcu:      { name:'GHK-Cu',       tags:['Injetável','Tópico','Pele'] },
  snap8:      { name:'SNAP-8',       tags:['Tópico','Creme/Sérum'] },
  tesamorelin:{ name:'Tesamorelin',  tags:['Injetável','GHRH'] },
  epithalon:  { name:'Epithalon',    tags:['Injetável','Longevidade'] },
  pt141:      { name:'PT-141',       tags:['Injetável','Libido'] },
  selank:     { name:'Selank',       tags:['Nasal','Ansiolítico'] },
  bpc157:     { name:'BPC-157',      tags:['Injetável','Reparo'] },
  tb500:      { name:'TB-500',       tags:['Injetável','Sistêmico'] },
  semaglutide:{ name:'Semaglutida',  tags:['Injetável','GLP-1'] },
  ipamorelin: { name:'Ipamorelin',   tags:['Injetável','GH'] },
  cjc1295:    { name:'CJC-1295',     tags:['Injetável','GHRH'] },
  semax:      { name:'Semax',        tags:['Nasal','Cognitivo'] },
  aod9604:    { name:'AOD-9604',     tags:['Injetável','Lipólise'] },
  motsc:      { name:'MOTS-c',       tags:['Injetável','Mitocondrial'] },
  humanin:    { name:'Humanin',      tags:['Injetável','Longevidade'] },
  foxo4dri:   { name:'FOXO4-DRI',    tags:['Injetável','Senolítico'] },
  thymosinA1: { name:'Timosina α1',  tags:['Injetável','Imunidade'] },
  mt2:        { name:'Melanotan II', tags:['Injetável','Melanocortina'] },
  glow:       { name:'GLOW Blend (BPC+TB+GHK-Cu)', tags:['Injetável','Blend','Beleza'] },
  bpctb:      { name:'BPC-157 + TB-500 (blend)',   tags:['Injetável','Blend','Reparo'] },
  cjcipa:     { name:'CJC-1295 + Ipamorelin (blend)', tags:['Injetável','Blend','GH'] },
};

const CALC_DOSES = {
  bpc157:     { doses:[200,250,500], freqs:[{l:'1x/dia',t:1},{l:'2x/dia',t:2}], dfi:0, vials:[2,5,10,60], unit:'mcg' },
  tb500:      { doses:[1000,1250,2500], freqs:[{l:'2x/sem',t:0.29},{l:'1x/sem',t:0.14}], dfi:0, vials:[2,5,10,60], unit:'mcg' },
  ghkcu:      { doses:[1000,2000],        freqs:[{l:'1x/dia',t:1}], dfi:0, vials:[5,10,50,60], unit:'mcg' },
  snap8:      { topical:true, conc:'3–8%', veh:'creme/sérum' },
  semaglutide:{ doses:[250,500,1000,2400],freqs:[{l:'1x/sem',t:0.14}], dfi:0, vials:[1,2.4], unit:'mcg' },
  tirzepatide:{ doses:[1250,2500,5000,10000],freqs:[{l:'1x/sem',t:0.14}], dfi:0, vials:[2.5,5,10,15], unit:'mcg' },
  tesamorelin:{ doses:[1000,2000],        freqs:[{l:'1x/dia',t:1},{l:'5 dias/sem (2 off)',t:0.71}], dfi:0, vials:[2,5], unit:'mcg' },
  retatrutide:{ doses:[1250,2500,5000,10000,12000],freqs:[{l:'1x/sem',t:0.14}], dfi:0, vials:[2,5,12,15,20], unit:'mcg' },
  ipamorelin: { doses:[100,150,300],      freqs:[{l:'1x/dia',t:1},{l:'5 dias/sem (2 off)',t:0.71}], dfi:0, vials:[2,5], unit:'mcg' },
  cjc1295:    { doses:[100,200,300],      freqs:[{l:'1x/dia',t:1},{l:'2x/dia',t:2},{l:'1x/sem (DAC)',t:0.14}], dfi:0, vials:[2,5], unit:'mcg' },
  epithalon:  { doses:[1000,10000],       freqs:[{l:'1x/dia (ciclo)',t:1},{l:'3x/sem',t:0.43},{l:'A cada 3 dias',t:0.33}], dfi:0, vials:[10,20,60], unit:'mcg' },
  pt141:      { doses:[1250,2000],        freqs:[{l:'Pontual (uso)',t:1},{l:'2x/sem',t:0.29}], dfi:0, vials:[2,10], unit:'mcg' },
  selank:     { doses:[250,500],          freqs:[{l:'1x/dia',t:1},{l:'2x/dia',t:2},{l:'3x/dia',t:3}], dfi:1, vials:[5,10,60], unit:'mcg', nasal:true },
  semax:      { doses:[300,450,600],      freqs:[{l:'1x/dia',t:1},{l:'2x/dia',t:2}], dfi:0, vials:[2,5], unit:'mcg', nasal:true },
  aod9604:    { doses:[300,500],          freqs:[{l:'1x/dia',t:1},{l:'2x/dia',t:2}], dfi:0, vials:[2,5], unit:'mcg' },
  motsc:      { doses:[5000,10000,15000], freqs:[{l:'2x/sem',t:0.29},{l:'3x/sem',t:0.43}], dfi:0, vials:[5,10,60], unit:'mcg' },
  humanin:    { doses:[2000,5000,10000],  freqs:[{l:'1x/sem',t:0.14},{l:'2x/sem',t:0.29}], dfi:0, vials:[5,10,60], unit:'mcg' },
  foxo4dri:   { doses:[5000,7500,10000],  freqs:[{l:'1x/sem',t:0.14},{l:'2x/sem',t:0.29},{l:'3x/sem',t:0.43}], dfi:0, vials:[5,10,60], unit:'mcg' },
  thymosinA1: { doses:[1500,3000],        freqs:[{l:'2x/sem',t:0.29},{l:'3x/sem',t:0.43}], dfi:0, vials:[5], unit:'mcg' },
  mt2:        { doses:[100,250,500,1000], freqs:[{l:'A cada poucos dias',t:0.43},{l:'Manutenção 1x/sem',t:0.14},{l:'Pontual (libido)',t:1}], dfi:0, vials:[5,10,60], unit:'mcg' },
  // Blends: dose = mcg do blend total por aplicação; proporção 1:1 (BPC+TB, CJC+Ipa) e 50:10:10 (GLOW) deduzida do nome/mg do frasco; limites do guia por componente
  glow:       { doses:[1400,2000,2450],   freqs:[{l:'1x/dia',t:1}], dfi:0, vials:[70], unit:'mcg' },
  bpctb:      { doses:[400,600,700],      freqs:[{l:'1x/dia',t:1}], dfi:0, vials:[10,20], unit:'mcg' },
  cjcipa:     { doses:[200,400,600],      freqs:[{l:'1x/dia',t:1},{l:'5 dias/sem (2 off)',t:0.71}], dfi:0, vials:[10], unit:'mcg' },
};


const PROTOCOLS = {
  tirzepatide: {
    doseMin: '1,25 mg', doseMax: '10 mg',
    freq: '1x por semana', ciclo: '12–24 semanas',
    inicio: 'Começar em 1,25 mg/sem e subir a cada 2–4 semanas (2,5 → 5 → 10 mg) conforme tolerância',
    nota: 'Muita gente se dá bem em 2,5 mg. Dose maior suprime mais o apetite, mas dá mais efeito gástrico. Injeção subcutânea. Hidratar e manter proteína alta.'
  },
  retatrutide: {
    doseMin: '1,25 mg', doseMax: '12 mg',
    freq: '1x por semana', ciclo: '16–24 semanas',
    inicio: 'Começar com 1,25–2,5 mg/sem e subir em degraus de 2,5 mg conforme tolerância',
    nota: 'Agonista triplo GLP-1/GIP/glucagon, mais agressivo que os anteriores. Teto de 10–12 mg/sem. Apetite muito suprimido: vigilância com proteína e treino. Injeção subcutânea.'
  },
  ghkcu: {
    doseMin: '1 mg', doseMax: '2 mg',
    freq: '1x por dia', ciclo: '4–6 semanas',
    inicio: 'Começar com 1 mg/dia e avaliar resposta',
    nota: 'Injeção subcutânea ou intramuscular. Pele melhora em 7–10 dias, efeito sistêmico em ~2 semanas. Uso tópico em paralelo amplifica o resultado. Doses altas podem reduzir a absorção de zinco.'
  },
  snap8: {
    doseMin: '3%', doseMax: '8%',
    freq: '1–2x por dia', ciclo: 'Uso contínuo',
    inicio: 'Aplicar em creme/sérum 1x/dia nas primeiras 2 semanas',
    nota: 'Análogo do Argireline. Uso exclusivamente tópico. Aplicar na área de expressão facial. Evitar contato com os olhos.'
  },
  tesamorelin: {
    doseMin: '1 mg', doseMax: '2 mg',
    freq: '1x por dia (5 dias on / 2 off)', ciclo: '8–12 semanas, pausa de 8–12',
    inicio: 'Dose de 1–2 mg/dia, sempre no mesmo horário, de preferência à noite',
    nota: 'GHRH com ação forte na gordura visceral. Injeção subcutânea no abdômen. Pode reter líquido; acompanhar IGF-1 e glicemia de jejum.'
  },
  epithalon: {
    doseMin: '1 mg', doseMax: '10 mg',
    freq: 'Diário, 3x/sem ou a cada 3 dias (conforme esquema)', ciclo: '10 dias (diário) / 3 semanas (3x/sem) / 12 sem on + 12 off (1 mg)',
    inicio: 'Esquemas: 10 mg/dia por 10 dias; 10 mg 3x/sem por 3 semanas; 10 mg a cada 3 dias até 50 mg; ou 1 mg à noite por 12 semanas',
    nota: 'Peptídeo pineal e de telômeros, não há consenso de dose. Repetir 2–3 ciclos por ano. Efeito no sono em 7–10 dias. Injeção subcutânea.'
  },
  pt141: {
    doseMin: '1,25 mg', doseMax: '2 mg',
    freq: 'Conforme necessidade (uso pontual)', ciclo: 'Não contínuo',
    inicio: 'Começar na dose mais baixa, 30–60 min antes da atividade',
    nota: 'Age no cérebro (MC3R/MC4R), sem bronzear. Injeção subcutânea. Efeito começa em 30–90 min e atinge o pico em 1–2 h. Náusea passageira e rubor são comuns. Uso intermitente.'
  },
  selank: {
    doseMin: '250 mcg', doseMax: '500 mcg',
    freq: '1–3x por dia', ciclo: '4–6 semanas, pausa de 1–2',
    inicio: 'Começar com 250 mcg, ao acordar ou em momentos de maior demanda',
    nota: 'Ansiolítico/nootrópico sem sedação. Via intranasal (efeito mais rápido) ou subcutânea. Calma em 15–30 min. Em uso agudo não precisa ciclar.'
  },
  bpc157: {
    doseMin: '200 mcg', doseMax: '500 mcg',
    freq: '1x por dia (até 2x, somando 500 mcg/dia)', ciclo: '4–6 semanas',
    inicio: 'Começar com 200 mcg/dia, perto da área lesionada',
    nota: 'Peptídeo de reparo tecidual. Teto do guia na via subcutânea: 200–500 mcg por dia somando as aplicações; 1 mg ou mais por dia só em injeção localizada. Alívio agudo em 2–5 dias, reparo profundo leva mais tempo.'
  },
  tb500: {
    doseMin: '1 mg', doseMax: '2,5 mg',
    freq: '2x/sem (1–1,25 mg) ou 1x/sem (2–2,5 mg)', ciclo: '4–6 semanas',
    inicio: 'Começar com 1 mg, 2x/sem (2 mg na semana)',
    nota: 'Fração da Timosina-β4. Ação sistêmica anti-inflamatória e de reparo. Injeção SC ou IM. Teto do guia: 2–2,5 mg por semana somando as aplicações. Bom para lesões musculares e articulares crônicas.'
  },
  semaglutide: {
    doseMin: '0,25 mg', doseMax: '2,4 mg',
    freq: '1x por semana', ciclo: 'Blocos de 12 semanas com pausa de 4, ou contínuo se tolerar',
    inicio: 'Começar com 0,25 mg/sem por 4 semanas, depois titular (teto ~2,4 mg)',
    nota: 'GLP-1 de longa ação. Injeção subcutânea 1x/semana. Titular aos poucos para reduzir náusea e efeitos GI; dose menor basta para segurar a fome em dieta. Manter proteína elevada para preservar massa magra.'
  },
  ipamorelin: {
    doseMin: '100 mcg', doseMax: '300 mcg',
    freq: '1x por dia (5 dias on / 2 off)', ciclo: '8–12 semanas, pausa de 8–12',
    inicio: 'Começar com 100 mcg antes de dormir, longe das refeições',
    nota: 'Secretagogo de GH seletivo. Injeção subcutânea. Teto do guia: 100–300 mcg por dia. Aplicar 30 min antes e 90 min depois de comer. Combinar com CJC-1295 (sem DAC) potencializa o pulso de GH. Não costuma subir cortisol nem prolactina.'
  },
  cjc1295: {
    doseMin: '100 mcg', doseMax: '300 mcg',
    freq: '1–2x por dia (sem DAC) / 1x/sem (com DAC)', ciclo: '8–12 semanas, depois pausa curta',
    inicio: 'Sem DAC: 100 mcg pré-sono. Com DAC: 2 mg/sem (fora do guia)',
    nota: 'GHRH de ação curta (sem DAC): 100–300 mcg por aplicação, 1–2x/dia, longe das refeições (60–90 min antes e depois). Combinar com Ipamorelin é o mais popular. O guia não cobre a versão com DAC (meia-vida ~8 dias).'
  },
  semax: {
    doseMin: '300 mcg', doseMax: '600 mcg',
    freq: '1–2x por dia', ciclo: '2–4 semanas',
    inicio: 'Começar com 300 mcg/dia intranasal, avaliar resposta cognitiva',
    nota: 'Análogo do ACTH(4-7). Intranasal ou subcutâneo. Guia: 300–600 mcg por aplicação, 1–2x/dia; protocolos avançados chegam a 900 mcg/dia divididos em 2–3 doses. Usar de manhã ou no começo do dia.'
  },
  aod9604: {
    doseMin: '300 mcg', doseMax: '500 mcg',
    freq: '1–2x por dia', ciclo: '12–16 semanas',
    inicio: 'Injetar em jejum, preferencialmente próximo à área de gordura alvo',
    nota: 'Fragmento do HGH com efeito lipolítico. Injeção subcutânea. Eficaz combinado com dieta calórica controlada. Sem efeitos sobre IGF-1.'
  },
  motsc: {
    doseMin: '5 mg', doseMax: '15 mg',
    freq: '2–3x por semana', ciclo: 'Blocos de treino/recomposição; longevidade: 2–6 semanas, 1–2x/ano',
    inicio: 'Começar com 5 mg, 2x/sem, e ajustar conforme a resposta',
    nota: 'Peptídeo mitocondrial. Injeção subcutânea. Melhora sensibilidade à insulina e metabolismo energético. Melhor associado com exercício. Dose alta ou déficit calórico forte pode dar fadiga e desconforto GI.'
  },
  humanin: {
    doseMin: '2 mg', doseMax: '10 mg',
    freq: '1–2x por semana', ciclo: '8–12 semanas',
    inicio: 'Dose de 2 mg/sem como início, titular conforme tolerância',
    nota: 'Peptídeo mitocondrial com ação neuroprotetora e anti-apoptótica. Injeção subcutânea. Resultados metabólicos e cognitivos observados a partir de 4–6 semanas.'
  },
  foxo4dri: {
    doseMin: '5 mg', doseMax: '10 mg',
    freq: '1–3x por semana (durante o ciclo)', ciclo: '2–4 semanas, depois recuperação longa',
    inicio: 'Começar com 5 mg, 1x/sem, e subir conforme a tolerância',
    nota: 'Peptídeo senolítico: elimina células senescentes ao longo de 2–3 semanas. Alguns protocolos repetem a cada poucos meses. Injeção subcutânea. Uso ainda experimental; evitar durante cicatrização ou regeneração de tecido.'
  },
  thymosinA1: {
    doseMin: '1,5 mg', doseMax: '3 mg',
    freq: '2–3x por semana, em dias de descanso', ciclo: '4–12 semanas (agudo: 7–14 dias)',
    inicio: 'Começar com 1,5 mg, 2x/semana por 4 semanas',
    nota: 'Imunomodulador derivado do timo. Injeção subcutânea. Em ameaça imune aguda o guia admite uso diário por pouco tempo. Efeito imune costuma começar em 4–7 dias. Bem tolerado; vermelhidão leve no local é comum.'
  },
  mt2: {
    doseMin: '100 mcg', doseMax: '1 mg',
    freq: 'Bronzeado: a cada poucos dias, depois 1x/sem / Libido: só quando precisar', ciclo: 'Até o tom desejado, depois manutenção 1x/sem',
    inicio: 'Teste com 75–100 mcg e suba até 250 mcg a cada poucos dias',
    nota: 'Agonista de melanocortina. Injeção subcutânea. Bronzeado: 250–500 mcg só em dias de sol/bronzeamento. Libido: 500 mcg–1 mg, 30–90 min antes. Evitar uso diário prolongado (manchas e dessensibilização). Doses altas dão náusea, rubor e ereção prolongada.'
  },
  glow: {
    doseMin: '1,4 mg', doseMax: '2,45 mg',
    freq: '1x por dia', ciclo: '4–6 semanas',
    inicio: 'Começar em 1,4 mg do blend/dia (≈1 mg de GHK-Cu, 200 mcg de BPC-157)',
    nota: 'Dose do blend total, na proporção 50:10:10 (GHK-Cu:BPC:TB). Os limites seguem o guia por componente: GHK-Cu 1–2 mg/dia, BPC 200–500 mcg/dia, TB-500 2–2,5 mg/sem. Injeção subcutânea perto da área alvo.'
  },
  bpctb: {
    doseMin: '400 mcg', doseMax: '700 mcg',
    freq: '1x por dia', ciclo: '4–6 semanas',
    inicio: 'Começar em 400 mcg do blend/dia (200 mcg de cada), perto da área lesionada',
    nota: 'Dose do blend total, proporção 1:1. Limites do guia: BPC 200–500 mcg/dia e TB-500 até 2,5 mg/sem (700 mcg de blend/dia já chega nesse teto). Injeção subcutânea ou IM.'
  },
  cjcipa: {
    doseMin: '200 mcg', doseMax: '600 mcg',
    freq: '1x por dia (5 dias on / 2 off)', ciclo: '8–12 semanas, pausa de 8–12',
    inicio: 'Começar em 200 mcg do blend (100 mcg de cada) antes de dormir, longe das refeições',
    nota: 'Dose do blend total, proporção 1:1. Limite do guia: 300 mcg/dia de cada. Aplicar 30 min antes e 90 min depois de comer. Injeção subcutânea.'
  },
};

// Guia educativo por produto — exibido em accordion na página do produto
const PRODUCT_GUIDES = {
  ghkcu: [
    {
      title: '💧 Reconstituição (como preparar)',
      body: `Para vial de 50 mg:
• 5 ml de água bacteriostática → 10 mg/ml → 1 mg a cada 10 u na seringa de insulina
• 10 ml → 5 mg/ml → 500 mcg a cada 10 u
• 20 ml → 2,5 mg/ml → 250 mcg a cada 10 u
• 25 ml → 2 mg/ml → 100 mcg a cada 5 u

Para vial de 100 mg:
• 10 ml → 10 mg/ml → 1 mg a cada 10 u
• 20 ml → 5 mg/ml → 500 mcg a cada 10 u
• 25 ml → 4 mg/ml → 200 mcg a cada 5 u

Use seringa de insulina U-100. Gire suavemente o vial — não agite. Armazene refrigerado (2–8 °C) após reconstituído.`
    },
    {
      title: '📋 Protocolos de Uso',
      body: `Dose baixa diária (100–500 mcg SC)
Indicações: rejuvenescimento da pele, crescimento capilar leve, cicatrização de feridas, manutenção anti-idade.
• Iniciantes: 100–200 mcg/dia
• Intermediário: 300 mcg/dia
• Avançado: até 500 mcg/dia
Aplicar subcutâneo próximo à área alvo (face, couro cabeludo, cicatrizes).

Dose plena (1–2 mg SC, 1x/dia)
Indicações: anti-idade sistêmica, crescimento capilar mais agressivo, reparo de lesões, pós-cirúrgico.
• 1 mg/dia para começar, OU
• 2 mg/dia (teto diário e por injeção)

Uso tópico em paralelo potencializa resultados na pele e no cabelo.`
    },
    {
      title: '🔄 Ciclo Recomendado',
      body: `Protocolo padrão: 4–6 semanas ON, depois pausa e reavaliação
• Ciclos mais longos que 6 semanas podem reduzir a resposta
• Janela OFF permite reset dos receptores e evita acúmulo
• Reavaliar resultados ao final de cada ciclo antes de repetir

Combinações comuns:
• GHK-Cu + BPC-157 → reparo tecidual + regeneração
• GHK-Cu + Tesamorelin → anti-idade sistêmica
• GHK-Cu tópico + injetável → máximo efeito na pele/cabelo`
    },
    {
      title: '⚠️ Segurança e Doses Máximas',
      body: `Limites importantes:
• Teto diário: ≤ 2 mg/dia
• Teto por injeção: ≤ 2 mg (nunca injetar mais de 2 mg de uma vez)
• Não somar dose baixa + dose plena no mesmo dia

Efeitos colaterais possíveis:
• Irritação, vermelhidão ou coceira no local da injeção
• Gosto metálico na boca logo após aplicar (passageiro)
• Queda transitória de pressão em doses altas

Contraindicações:
• Alergia a cobre
• Doença de Wilson (acúmulo de cobre)
• Gravidez e amamentação

⚠️ Conteúdo educativo. Não substitui orientação médica. Research use only.`
    }
  ]
};

const ALERTS = {
  tirzepatide: {
    exames: ['Glicemia em jejum / HbA1c', 'Perfil lipídico', 'Função renal (creatinina)', 'Peso e IMC mensal'],
    contraindicacoes: ['Histórico de pancreatite', 'Carcinoma medular da tireoide (pessoal ou familiar)', 'Síndrome MEN2', 'Gravidez ou amamentação'],
    alertas: ['Náusea e vômito nas primeiras semanas — titular lentamente', 'Risco de hipoglicemia se combinado com insulina', 'Monitorar frequência cardíaca (taquicardia relatada)'],
  },
  retatrutide: {
    exames: ['Glicemia / HbA1c', 'Lipase e amilase (pancreatite)', 'TSH e T4 livre', 'Peso e circunferência abdominal'],
    contraindicacoes: ['Pancreatite ativa ou histórico', 'Carcinoma de tireoide', 'Gravidez', 'Insuficiência renal grave'],
    alertas: ['Efeito mais potente que semaglutida — titular com cuidado', 'Pode causar perda de massa magra — manter treino e proteína alta', 'Monitorar sintomas GI: diarreia, constipação'],
  },
  ghkcu: {
    exames: ['Nenhum exame específico obrigatório', 'Hemograma para uso prolongado', 'Cobre sérico (uso > 12 semanas)'],
    contraindicacoes: ['Câncer ativo (estimula crescimento celular)', 'Gravidez', 'Hipersensibilidade ao cobre'],
    alertas: ['Excesso de cobre pode causar toxicidade — ciclar o uso', 'Não usar em lesões com infecção ativa', 'Evitar dose excessiva para não inibir os próprios efeitos'],
  },
  snap8: {
    exames: ['Nenhum exame específico'],
    contraindicacoes: ['Hipersensibilidade a peptídeos', 'Pele com feridas abertas ou infeccionada', 'Uso próximo aos olhos'],
    alertas: ['Uso exclusivamente tópico — nunca injetável', 'Testar em pequena área antes do uso amplo', 'Evitar combinar com ácidos muito concentrados'],
  },
  tesamorelin: {
    exames: ['IGF-1 basal e durante uso', 'Glicemia e insulina de jejum', 'Cortisol (interferência no eixo)', 'Exame de lipodistrofia por imagem se disponível'],
    contraindicacoes: ['Câncer ativo ou histórico recente', 'Gravidez', 'Hipotireoidismo não tratado', 'Retinopatia diabética'],
    alertas: ['Pode elevar glicemia — monitorar em diabéticos', 'Pode aumentar IGF-1 — não usar se elevado', 'Evitar injeção em pele irritada ou com lipohipertrofia'],
  },
  epithalon: {
    exames: ['Nenhum exame essencial para ciclos curtos', 'Hemograma completo antes de ciclos longos', 'Painel hormonal (GH/IGF-1) se uso frequente'],
    contraindicacoes: ['Câncer ativo (estimula telomerase)', 'Doenças autoimunes graves', 'Gravidez'],
    alertas: ['Ciclos muito frequentes podem ser contraprodutivos', 'Uso IV deve ser feito com assepsia rigorosa', 'Dados em humanos ainda limitados — uso experimental'],
  },
  pt141: {
    exames: ['Pressão arterial (pode elevar PA)', 'Avaliação cardiovascular prévia'],
    contraindicacoes: ['Hipertensão não controlada', 'Doenças cardiovasculares graves', 'Uso concomitante de nitratos', 'Gravidez'],
    alertas: ['Pode causar rubor, náusea e cefaleias nas primeiras doses', 'Não combinar com inibidores de PDE5 (Viagra, Cialis)', 'Evitar dose excessiva — priapismo relatado em homens'],
  },
  selank: {
    exames: ['Nenhum exame específico para ciclos curtos', 'Avaliação psiquiátrica em uso prolongado'],
    contraindicacoes: ['Gravidez e amamentação', 'Epilepsia não controlada', 'Uso concomitante de benzodiazepínicos em dose alta'],
    alertas: ['Não interromper abruptamente após uso prolongado', 'Pode potencializar sedativos — cuidado com álcool', 'Dados de longo prazo limitados em humanos'],
  },
  bpc157: {
    exames: ['Nenhum exame obrigatório para ciclos curtos', 'Hemograma e função hepática para uso > 12 semanas'],
    contraindicacoes: ['Câncer ativo (potencial de estimular crescimento vascular)', 'Gravidez', 'Cirurgias recentes em áreas com tumor'],
    alertas: ['Evitar em histórico de câncer recente', 'Pode causar náusea, oscilação de pressão ou glicemia e humor mais apático (anedonia)', 'Teto de 500 mcg/dia no subcutâneo; acima disso só em injeção localizada', 'Manter refrigerado após reconstituição (usar em até 30 dias)'],
  },
  tb500: {
    exames: ['Nenhum exame essencial para ciclos padrão', 'Hemograma em uso prolongado', 'Marcadores inflamatórios (PCR, VHS)'],
    contraindicacoes: ['Câncer ativo', 'Gravidez', 'Trombocitose (excesso de plaquetas)'],
    alertas: ['Pode mascarar inflamação — não usar em infecções ativas', 'Conservar refrigerado e protegido da luz', 'Evitar injeção intravascular acidental'],
  },
  semaglutide: {
    exames: ['Glicemia em jejum / HbA1c', 'Perfil lipídico', 'Função renal e hepática', 'Lipase e amilase'],
    contraindicacoes: ['Carcinoma medular da tireoide', 'Síndrome MEN2', 'Pancreatite ativa', 'Gravidez'],
    alertas: ['Titular obrigatoriamente — comece em 0,25 mg/sem por 4 semanas, nunca na dose máxima', 'Náusea é comum no começo e tende a ceder ao longo das semanas', 'Pode causar desaceleração do esvaziamento gástrico', 'Monitorar perda de massa magra — proteína e treino são essenciais'],
  },
  ipamorelin: {
    exames: ['IGF-1 basal e periódico', 'Glicemia em jejum', 'Cortisol (menor impacto, mas avaliar)'],
    contraindicacoes: ['Câncer ativo (GH estimula crescimento)', 'Retinopatia diabética', 'Hipotireoidismo não tratado', 'Gravidez'],
    alertas: ['Aplicar 30 min antes e 90 min depois de comer — a insulina reduz o pulso de GH', 'Pode dar retenção de líquido ou formigamento em dose alta', 'Verificar IGF-1 se > 3 meses de uso', 'Combinar com CJC-1295 aumenta potência — reduzir dose individual'],
  },
  cjc1295: {
    exames: ['IGF-1', 'Glicemia', 'GH basal (se disponível)', 'Cortisol matinal'],
    contraindicacoes: ['Câncer ativo', 'Acromegalia ou histórico', 'Gravidez', 'Diabetes tipo 1 descontrolado'],
    alertas: ['Evitar comer 60–90 min antes e depois da aplicação', 'Com DAC: meia-vida longa, monitorar supersupressão', 'Pode dar retenção de líquido, inchaço leve ou calor após a injeção', 'IGF-1 acima do normal: pausar e reavaliar'],
  },
  semax: {
    exames: ['Nenhum exame obrigatório para ciclos curtos', 'Avaliação neurológica/psiquiátrica prévia se histórico de transtornos'],
    contraindicacoes: ['Epilepsia não controlada', 'Esquizofrenia ou psicose', 'Gravidez', 'Hipertensão grave'],
    alertas: ['Dose alta ou tarde do dia pode dar dor de cabeça e agitação', 'Irritação nasal leve; ansiedade se combinar com muito estimulante', 'Efeitos cognitivos variam individualmente', 'Dados de longo prazo limitados — usar em ciclos'],
  },
  aod9604: {
    exames: ['Glicemia e insulina em jejum', 'Perfil lipídico basal', 'Peso e composição corporal'],
    contraindicacoes: ['Câncer ativo', 'Gravidez', 'Hipersensibilidade a análogos do GH'],
    alertas: ['Eficácia reduzida sem déficit calórico', 'Não eleva IGF-1 — seguro nesse aspecto', 'Resultados mais lentos que GH — expectativa realista'],
  },
  motsc: {
    exames: ['Glicemia / HbA1c', 'Perfil lipídico', 'Função mitocondrial indireta (lactato, piruvato)'],
    contraindicacoes: ['Gravidez', 'Doenças mitocondriais hereditárias graves', 'Câncer ativo (metabolismo energético)'],
    alertas: ['Substância muito nova — dados humanos limitados', 'Fadiga ou desconforto GI se a dose for alta ou em déficit calórico', 'Potencial interação com metformina', 'Exercício físico potencializa os efeitos'],
  },
  humanin: {
    exames: ['Glicemia e insulina', 'Marcadores inflamatórios (IL-6, TNF-α)', 'Cognição basal (se uso nootrópico)'],
    contraindicacoes: ['Câncer ativo', 'Gravidez', 'Insuficiência hepática grave'],
    alertas: ['Evidências ainda majoritariamente in vitro e animal', 'Conservar a -20°C antes da reconstituição', 'Uso experimental — acompanhamento médico altamente recomendado'],
  },
  foxo4dri: {
    exames: ['Hemograma completo', 'Função hepática e renal', 'Marcadores de senescência se disponíveis (p21, p16)'],
    contraindicacoes: ['Câncer ativo (senólise pode liberar citocinas inflamatórias)', 'Doenças autoimunes ativas', 'Gravidez', 'Pós-operatório recente'],
    alertas: ['Pode causar fadiga ou sintomas de gripe após eliminar células senescentes', 'Não usar durante cicatrização ou regeneração de tecido', 'Nunca iniciar ciclo sem check-up médico completo', 'Intervalos longos entre ciclos são obrigatórios'],
  },
  thymosinA1: {
    exames: ['Hemograma com diferencial', 'Imunoglobulinas (IgG, IgM, IgA)', 'Subpopulações linfocitárias (CD4/CD8)', 'PCR e VHS'],
    contraindicacoes: ['Transplantados em imunossupressão (risco de rejeição)', 'Doenças autoimunes ativas graves', 'Gravidez'],
    alertas: ['Monitorar resposta imune em imunodeficientes — pode ser vigorosa', 'Não usar concomitante com quimioterapia sem orientação médica', 'Reações no local da injeção são comuns'],
  },
  mt2: {
    exames: ['Dermatoscopia pré-uso (avaliar nevos existentes)', 'Pressão arterial', 'Avaliação urológica em homens (função erétil)'],
    contraindicacoes: ['Histórico de melanoma ou nevos atípicos', 'Hipertensão não controlada', 'Doenças cardiovasculares', 'Gravidez'],
    alertas: ['Risco de escurecimento/mudança de nevos — acompanhar dermatologicamente', 'Pode causar náusea, rubor e ereções prolongadas — reduzir dose', 'Não usar todo dia por muito tempo: causa manchas e dessensibiliza o receptor', 'Proteger nevos com protetor solar durante o uso'],
  },
  glow: {
    exames: ['Nenhum exame obrigatório em ciclo curto', 'Hemograma e cobre sérico se passar de 6 semanas', 'Função hepática em uso prolongado'],
    contraindicacoes: ['Câncer ativo ou de alto risco', 'Gravidez e amamentação', 'Alergia a cobre ou doença de Wilson', 'Infecção ativa no local'],
    alertas: ['Contém 3 peptídeos: respeite o teto de cada um (GHK-Cu 2 mg, BPC 500 mcg por dia)', 'Doses altas de GHK-Cu podem reduzir a absorção de zinco', 'BPC-157 pode dar náusea ou mexer na pressão e na glicemia', 'Ciclar: 4–6 semanas e reavaliar'],
  },
  bpctb: {
    exames: ['Nenhum exame obrigatório em ciclo curto', 'Hemograma e marcadores inflamatórios em uso prolongado'],
    contraindicacoes: ['Câncer ativo ou de alto risco', 'Gravidez e amamentação', 'Infecção ativa (pode mascarar a inflamação)'],
    alertas: ['Não passar de 700 mcg de blend/dia: TB-500 vai a ~2,5 mg/sem', 'Possível náusea, fadiga ou dor de cabeça no início', 'Conservar refrigerado depois de reconstituído', 'Ciclo habitual de 4–6 semanas'],
  },
  cjcipa: {
    exames: ['IGF-1 basal e a cada 3 meses de uso', 'Glicemia em jejum', 'Cortisol e prolactina se houver sintomas'],
    contraindicacoes: ['Câncer ativo ou de alto risco (GH estimula crescimento celular)', 'Retinopatia diabética', 'Gravidez e amamentação'],
    alertas: ['Aplicar longe das refeições: 30 min antes e 90 min depois', 'Pode causar retenção de líquido, formigamento ou calor após a injeção', 'Ciclo de 8–12 semanas, depois pausa de 8–12', 'IGF-1 acima do normal: pausar e reavaliar'],
  },
};


const DEFAULT_ARTICLES = [
  {
    id: 'art-ghkcu',
    emoji: '✨',
    tag: 'Beleza & Pele',
    title: 'GHK-Cu: o peptídeo do cobre que rejuvenesce a pele',
    subtitle: 'Descubra como o GHK-Cu age na síntese de colágeno, reparo celular e reversão dos sinais do envelhecimento.',
    date: '18 Fev 2025',
    relatedProductId: 'ghkcu',
    body: `<h3>O que é o GHK-Cu?</h3>
<p>O GHK-Cu (Glicil-L-Histidil-L-Lisina Cobre) é um peptídeo tripleto naturalmente presente no plasma humano, saliva e urina. Descoberto em 1973 pelo Dr. Loren Pickart, ele é responsável por sinalizar ao organismo que é hora de regenerar e renovar tecidos.</p>
<h3>Como funciona no organismo</h3>
<p>O GHK-Cu age em múltiplas frentes:</p>
<ul>
<li><strong>Síntese de colágeno</strong> — estimula fibroblastos a produzirem colágeno I, III e IV, aumentando firmeza e elasticidade.</li>
<li><strong>Atividade antioxidante</strong> — neutraliza radicais livres e reduz inflamação crônica de baixo grau.</li>
<li><strong>Reparo de DNA</strong> — ativa genes de reparo celular, com efeitos observados em mais de 4.000 genes humanos.</li>
<li><strong>Angiogênese</strong> — estimula formação de novos vasos sanguíneos, melhorando nutrição e oxigenação da pele.</li>
</ul>
<h3>Resultados esperados em pesquisa</h3>
<p>Estudos in vitro e in vivo demonstram redução de rugas finas, melhora na densidade da pele, cicatrização acelerada e crescimento capilar. Efeitos observados tipicamente entre 4–8 semanas de uso consistente.</p>
<h3>Como é administrado</h3>
<p>Via subcutânea ou intradérmica, frequência de 1–2x/semana. A reconstituição deve ser feita com água bacteriostática e o produto mantido refrigerado após aberto.</p>`
  },
  {
    id: 'art-tirz',
    emoji: '⚡',
    tag: 'Emagrecedores',
    title: 'Tirzepatida: a revolução dual GIP/GLP-1 no controle de peso',
    subtitle: 'Entenda o mecanismo de ação do agonista duplo que está redefinindo os estudos de obesidade e metabolismo.',
    date: '15 Fev 2025',
    relatedProductId: 'tirzepatida',
    body: `<h3>O que é a Tirzepatida?</h3>
<p>A Tirzepatida é um peptídeo agonista dual dos receptores GIP (peptídeo insulinotrópico dependente de glicose) e GLP-1 (peptídeo semelhante ao glucagon tipo 1). Essa dupla ação a diferencia de moléculas anteriores, com resultados superiores em estudos de controle de peso.</p>
<h3>Mecanismo de ação</h3>
<p>A ação simultânea em dois receptores cria um efeito sinérgico:</p>
<ul>
<li><strong>GLP-1</strong> — retarda o esvaziamento gástrico, reduz apetite e melhora sensibilidade à insulina.</li>
<li><strong>GIP</strong> — potencializa a secreção de insulina e pode reduzir efeitos adversos gastrointestinais do GLP-1 isolado.</li>
</ul>
<h3>Protocolo em estudos</h3>
<p>Administração subcutânea semanal, iniciando em doses baixas (2,5 mg/semana) com titulação gradual a cada 4 semanas para minimizar efeitos adversos como náuseas e vômitos.</p>
<h3>Perfil de segurança</h3>
<p>Os principais efeitos observados em pesquisa são gastrointestinais: náusea, diarreia e vômito, geralmente transitórios e correlacionados ao período de titulação. A titulação lenta é fundamental para adaptação.</p>`
  },
  {
    id: 'art-bpc',
    emoji: '🔧',
    tag: 'Recuperação',
    title: 'BPC-157: o peptídeo da cura que acelera a recuperação tecidual',
    subtitle: 'Do intestino aos tendões: como o BPC-157 age nos diferentes tecidos e por que é um dos peptídeos mais estudados em regeneração.',
    date: '10 Fev 2025',
    relatedProductId: 'glow',
    body: `<h3>O que é o BPC-157?</h3>
<p>O BPC-157 (Body Protection Compound 157) é um pentadecapeptídeo derivado de uma proteína de proteção gástrica. Composto por 15 aminoácidos, demonstra estabilidade excepcional e amplo espectro de ação em modelos de pesquisa.</p>
<h3>Mecanismos de regeneração</h3>
<p>O BPC-157 atua por múltiplas vias:</p>
<ul>
<li><strong>Angiogênese acelerada</strong> — estimula formação de novos vasos, essencial para o reparo de tendões e ligamentos, tecidos de vascularização naturalmente baixa.</li>
<li><strong>Upregulation do receptor EGR-1</strong> — amplifica expressão de fatores de crescimento locais.</li>
<li><strong>Proteção gastrointestinal</strong> — cicatrização de úlceras, modulação do eixo intestino-cérebro.</li>
<li><strong>Ação anti-inflamatória</strong> — redução de marcadores inflamatórios sem imunossupressão.</li>
</ul>
<h3>Aplicações mais estudadas</h3>
<p>As áreas com maior volume de pesquisa incluem: lesões de tendões e ligamentos, úlceras gástricas, lesões musculares, reparo ósseo e neuroproteção.</p>
<h3>Vias de administração</h3>
<p>Subcutânea (próximo ao local da lesão quando possível) ou oral para efeitos gastrointestinais. Ciclos típicos de 4–8 semanas com dose diária ou a cada dois dias.</p>`
  }
];

