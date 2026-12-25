// Felles regler for API og forhåndsvisningen i WordPress.
function lunaReply(message, history = []) {
  const t = message.trim().toLowerCase();
  const email = 'kontakt@lunamedia.no';
  const rates = { video: 340, spesialvideo: 545 };
  function format(s) {
    if (/betamax|u[- ]?matic|ntsc|micromv/.test(s)) return 'spesialvideo';
    if (/smalfilm|super ?8|(?:8|16|9,5) *mm/.test(s)) return 'smalfilm';
    if (/foto|bilder?|dias|negativ/.test(s)) return 'foto';
    if (/vhs|videokassett|videob[åa]nd|video *8|hi *8|mini *dv|digital *8|hdv|\bvideo\b/.test(s)) return 'video';
    return null;
  }
  let topic = format(t);
  const prior = history.slice(-12);
  const last = prior[prior.length - 1];
  if (last?.role === 'user' && String(last.content).trim().toLowerCase() === t) prior.pop();
  prior.reverse();
  if (!topic && !/drone|produksjon|redigering|lyd|restaurering|frakt|henting/.test(t)) {
    for (const m of prior) {
      if (m?.role === 'assistant') continue;
      if (/drone|produksjon|redigering|lyd|restaurering|frakt|henting/.test(m?.content || '')) break;
      topic = format(String(m?.content || m?.text || '').toLowerCase());
      if (topic) break;
    }
  }
  const reply = (text, route = 'company') => ({ type: 'answer', text, meta: {
    topic: topic === 'spesialvideo' ? 'video' : topic, route, source: route
  }});
  if (/^(hei|hallo|god dag)[!. ]*$/.test(t)) return reply('Hei! Hva ønsker du hjelp med – film, video eller bilder?');
  if (/e[- ]?postadresse|epost|e-post|mailadresse/.test(t) && !/sende.*(film|bilder|video)/.test(t))
    return reply('Skriv til ' + email + '. Legg gjerne ved et bilde av det du har.');
  if (/\b(ring|ringe|telefon|telefonnummer|tlf|nummeret deres)\b/.test(t))
    return reply('Verkstedet på Sem: 33 74 02 80. Levering i Oslo: 22 12 00 84.');
  if (/leveringstid|hvor lang tid|når .*ferdig/.test(t))
    return reply('Normal leveringstid er tre uker. Én uke gir 50 % tillegg og to dager gir 100 % tillegg. Avtal ekspress med verkstedet på 33 74 02 80.');
  if (/åpningstid|apningstid|åpent|apent|når kan jeg (levere|hente)/.test(t))
    return reply('Levering og henting etter avtale. Sem: mandag–fredag kl. 10–16, ring 33 74 02 80. Oslo: avtal tidspunkt på 22 12 00 84.');
  if (/postadresse|sende .*posten/.test(t) && !/retur|tilbake|kan dere/.test(t))
    return reply('Luna Media, Postboks 60, 3107 Sem. Les om pakking og levering på https://lunamedia.no/levering/');
  if (/adresse|hvor .*lever[e]|hvor (ligger|holder|er) dere|hvor holder du til/.test(t))
    return reply('Avtal først. Sem Senteret, 2. etasje, Andebuveien 3, 3170 Sem (33 74 02 80). Oslo: Traxi, Sofies gate 66A, 0168 Oslo (22 12 00 84).');
  if (/hent(er dere|ing)|kan dere hente|levering hjem/.test(t))
    return reply('Vi henter og leverer i Vestfold og Oslo. Ring 33 74 02 80 for pris og avtale.');
  if (/tilbud|prisoverslag|estimat/.test(t) ||
      (/^(ja|ja takk|gjerne)[.! ]*$/.test(t) && /tilbud|estimat|prisoverslag/.test(lastAssistant()))) {
    return reply('Send format, antall og omtrentlig spilletid til ' + email + '. Et bilde av materialet hjelper hvis formatet er ukjent. Forespørselen sendes ikke automatisk fra chatten.', 'quote');
  }
  function lastAssistant() {
    return String(prior.find(m => m?.role === 'assistant')?.content || '').toLowerCase();
  }
  if (/restaurering|retusjering/.test(t) && /foto|bilde/.test(t) && !/pris|koster/.test(t))
    return reply('Ja, vi restaurerer og retusjerer gamle bilder. Send et bilde til ' + email + ' for en vurdering.', 'faq');
  const hours = t.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(?:timer?|t)\b/);
  if (/\b(pris(?:er|en|ene)?|koster|kostnad\w*|timepris|hvor mye|hva tar dere)\b/.test(t) ||
      (format(t) && /hva har du – videokassetter/.test(lastAssistant())) ||
      (hours && rates[topic] && !/levering|ekspress/.test(t))) {
    if (/betamax|u[- ]?matic|ntsc|micromv/.test(t) && /(?:og|eller) (?:vhs|hi8)|vhs (?:og|eller)/.test(t))
      return reply('Vanlig VHS koster 340 kr per time. Spesialformater koster 545 kr per time. Send samlet spilletid per format til ' + email + ' for et prisoverslag.', 'price');
    if (/drone|lyd|produksjon|redigering|frakt|restaurering|ekspress|rabatt|reparasjon|utskrift|skadet|tillegg/.test(t))
      return reply('For pris på dette, beskriv oppdraget på ' + email + '.', 'price');
    if (topic === 'smalfilm') return reply('8 mm i 4K per 20 minutter: 1 495 kr uten lyd eller 1 595 kr med lyd. 16 mm og 9,5 mm: 1 795 kr per 20 minutter. Startgebyr per rull kommer i tillegg.', 'price');
    if (topic === 'foto') return reply('Skanning fra 12,50 kr per bilde eller negativstripe. Minimum 50 bilder.', 'price');
    if (!rates[topic]) return reply('Hva har du – videokassetter, smalfilm eller fotografier? Oppgi gjerne format og samlet spilletid.', 'price');
    const rate = rates[topic];
    const label = topic === 'video' ? 'Vanlige videoformater' : 'Betamax, U-matic, NTSC VHS og MicroMV';
    let answer = label + ': ' + rate + ' kr per time, minst to timer.';
    if (hours && !/\d+\s*(?:kassetter|bånd|x|×)|\d+\s*(?:til|eller)\s*\d+/.test(t) && Number(hours[1].replace(',', '.')) > 0 && !/per |hver|à |minutt|[+–-]|\bog\b.*\d/.test(t) &&
        !/\d+\s*(?:t|timer?)\b.*\d/.test(t)) {
      const total = Math.max(2, Number(hours[1].replace(',', '.'))) * rate;
      if (Number.isFinite(total)) answer += ' For ' + hours[1] + (hours[1] === '1' ? ' time' : ' timer') + ' totalt blir grunnprisen ca. ' + Math.round(total) + ' kr.';
    } else answer += ' Hvor mange timer opptak har du til sammen?';
    return reply(answer + ' Eventuelle tillegg kommer utenom.', 'price');
  }
  if (/kan dere digitalisere|digitaliserer dere|jeg har/.test(t) && topic && !/hva|hvordan|hvor|når|skade|ødelagt/.test(t)) {
    if (topic === 'video' || topic === 'spesialvideo')
      return reply('Vi digitaliserer blant annet VHS, Video8, Hi8, MiniDV og Betamax. Hva står det på kassettene, og hvor mange timer opptak har du til sammen?', 'faq');
    if (topic === 'smalfilm') return reply('Vi skanner blant annet Super 8, 8 mm og 16 mm i opptil 4K. Vet du hvilket format du har?', 'faq');
    if (topic === 'foto') return reply('Vi skanner papirbilder, dias og negativer. Hvor mange bilder har du?', 'faq');
  }
  if (/kan dere digitalisere film|digitaliserer dere film/.test(t))
    return reply('Ja. Har du film på spole eller videokassetter?', 'faq');
  return null;
}

module.exports = { lunaReply };
