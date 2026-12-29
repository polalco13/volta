export const speakers = { berta: 'Berta Madueño', bernat: 'Bernat Farrero', jordi: 'Jordi Romero' };

export const rounds = [
  {
    question: 'Welcome to the live show! You founded Molla. What happens when a bakery has bread left at closing time?',
    host: 'bernat',
    answers: [
      ['We connect everyone in the food industry.', 0, '¿Todo el mundo? Dime quién abre la aplicación a las ocho.', 'Everyone? Tell me who opens the app at eight.'],
      ['The baker posts a bag. A neighbour pays and collects it tonight.', 2, 'Eso lo entiendo. Y el pan no acaba en la basura.', 'I get it. And the bread stays out of the bin.'],
      ['We predict how many loaves to bake tomorrow.', 1, 'Vale, pero ¿qué hago con las veinte barras que me sobran hoy?', 'Okay, but what do I do with twenty extra loaves today?'],
    ],
  },
  {
    question: 'You ran a pilot here in Barcelona. What convinced you people would come back?',
    host: 'jordi',
    answers: [
      ['Of 80 buyers, 31 paid again the very next week.', 2, 'Treinta y uno repitieron. Ahora quiero ver qué pasa en un mes.', 'Thirty-one came back. Now show me what happens in a month.'],
      ['Our launch video got 40,000 views.', 0, 'Las visitas no se comen el pan. ¿Cuántos han vuelto a comprar?', 'Views don’t eat bread. How many bought again?'],
      ['Three bakeries asked us to stay another week.', 1, 'Buena señal por parte del horno. Me falta el dato del cliente.', 'A good sign from the bakery. I still need the customer numbers.'],
    ],
  },
  {
    question: 'A neighbour pays four euros for a bag. How much does Molla actually keep?',
    host: 'bernat',
    answers: [
      ['We take 80 cents before fees.', 1, 'Ochenta céntimos de comisión. Pero aún tienes que pagar al banco.', 'An eighty-cent commission. But you still owe the bank.'],
      ['All four euros count as our revenue.', 0, '¡Ojo! El dinero del panadero no es tuyo.', 'Careful! The baker’s money isn’t yours.'],
      ['The baker gets €3.20, payments cost 20 cents. We keep 60 cents.', 2, 'Bien. Con sesenta céntimos por bolsa, cada pedido cuenta.', 'Good. At sixty cents a bag, every order counts.'],
    ],
  },
  {
    question: 'Last question. You have one week and five hundred euros. What do you test next?',
    host: 'jordi',
    answers: [
      ['Add five bakeries in one neighbourhood. Measure repeat orders.', 2, 'Me gusta. Si funciona en un barrio, prueba en el de al lado.', 'I like it. If it works in one neighbourhood, try the next one.'],
      ['Buy ads across Spain and count new sign-ups.', 0, '¿Para qué anuncias pan en Sevilla si solo lo vendes en Barcelona?', 'Why advertise bread in Seville if you only sell it in Barcelona?'],
      ['Interview buyers who never came back.', 1, 'Pregúntales qué compraron en su lugar. Ahí está la pista.', 'Ask what they bought instead. That’s your clue.'],
    ],
  },
];

export const endings = [
  ['bernat', 'Vuelve con diez pedidos reales. Y tráete una de esas bolsas.', 'Come back with ten real orders. And bring one of those bags.'],
  ['jordi', 'Tienes algo. Haz la prueba un mes y nos sentamos otra vez.', 'There’s something here. Run it for a month and let’s meet again.'],
  ['bernat', 'Te presento a dos panaderos del barrio. ¿Empezamos mañana?', 'I’ll introduce you to two local bakers. Shall we start tomorrow?'],
];
