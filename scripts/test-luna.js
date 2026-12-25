const { lunaReply } = require('../core/lunaReply');
const cases = [
  ['Kan dere digitalisere film?', 'spole'],
  ['Hva koster video?', '340 kr'],
  ['Jeg har VHS', 'timer'],
  ['Hva koster digitalisering av 2,5 timer VHS?', '850 kr'],
  ['Hva koster digitalisering av VHS?', '340 kr'],
  ['Hvor lang leveringstid har dere?', 'tre uker'],
  ['Tilbyr dere restaurering av foto?', 'retusjerer'],
  ['Hva er e-postadressen deres?', 'kontakt@lunamedia.no'],
  ['Åpningstider?', '10–16'],
  ['Hva er postadressen?', 'Postboks 60'],
  ['Hvor kan jeg levere i Oslo?', 'Sofies gate 66A'],
  ['Kan jeg ringe dere?', '33 74 02 80'],
  ['Hva koster 3 timer VHS?', '1020 kr'],
  ['Hva koster 1 time VHS?', '680 kr'],
  ['Pris for Betamax?', '545 kr'],
  ['Pris på 8 mm smalfilm?', '1 495'],
  ['Hva koster dias?', '12,50'],
  ['Vil gjerne ha et tilbud', 'sendes ikke automatisk'],
  ['Hvor mye?', '340 kr', ['Jeg har VHS', 'Hvilket format?', 'Hvor mye?']],
  ['3 timer', '1635 kr', ['Jeg har Betamax', 'Hvor mange timer?']],
  ['Hva koster VHS?', '340 kr', ['Jeg har smalfilm', 'Hei']],
  ['Ja takk', 'kontakt@lunamedia.no', ['Hva tilbyr dere?', 'Vil du ha et tilbud?']],
  ['VHS', '340 kr', ['Pris?', 'Hva har du – videokassetter eller foto?']],
  ['Pris VHS og Betamax', '545 kr'],
  ['Pris på 3 kassetter à 2 timer VHS', 'til sammen'],
  ['Pris for videoproduksjon', 'beskriv oppdraget']
];
for (const [q, expected, messages = []] of cases) {
  const history = messages.map((content,i) => ({role:i%2?'assistant':'user',content}));
  const answer = lunaReply(q,history)?.text || '';
  if (!answer.includes(expected)) throw Error(q + ' -> ' + answer);
}
console.log(cases.length + ' kundespørsmål bestått');
