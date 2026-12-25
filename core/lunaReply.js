// Felles regler for API og forhåndsvisningen i WordPress.
function lunaReply(message, history = []) {
  const t = message.trim().toLowerCase();
  const email = 'kontakt@lunamedia.no';
  const rates = { video: 340, spesialvideo: 545 };
  function format(s) {
    if (/betamax|u[- ]?matic|ntsc|micromv/.test(s)) return 'spesialvideo';
    if (/film på spole|smalfilm|super ?8|(?:8|16|9,5) *mm/.test(s)) return 'smalfilm';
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
  // Rebuild only the specific facts needed for this project, never copy free text into mail.
  const formats = [
    [/betamax/i,'Betamax'], [/ntsc/i,'VHS (NTSC)'], [/u[- ]?matic/i,'U-matic'], [/micromv/i,'MicroMV'],
    [/vhs[- ]?c/i,'VHS-C'], [/vhs/i,'VHS'], [/mini ?dv/i,'MiniDV'], [/hi ?8/i,'Hi8'],
    [/video ?8/i,'Video8'], [/digital ?8/i,'Digital8'], [/super ?8/i,'Super 8'],
    [/16 ?mm/i,'16 mm'], [/8 ?mm/i,'8 mm'], [/smalfilm|filmspol|film på spole/i,'Smalfilm'],
    [/dias|lysbilder/i,'Lysbilder'], [/negativ/i,'Negativer'], [/papirbilder|papirfoto/i,'Papirbilder'],
    [/videokassett|videobånd/i,'Videokassetter']
  ];
  const info = {};
  for (const line of [...prior.slice().reverse().filter(m=>m?.role==='user').map(m=>String(m.content || '').toLowerCase()),t]) {
    let name = formats.find(([pattern])=>pattern.test(line))?.[1];
    if (name === 'Videokassetter' && info.name && /video/.test(format(info.name.toLowerCase()))) name = info.name;
    if ((name && info.name && name !== info.name && info.name !== 'Videokassetter' && info.name !== 'Smalfilm') ||
        (!name && /drone|produksjon|foto|lydkassett/.test(line))) {
      delete info.name;
      delete info.count;
      delete info.hours;
    }
    if (name) info.name = name;
    const quantity = line.match(/\b(\d{1,4})\s*(?:vhs[- ]?c?|video)?[- ]?(kassetter|kassett|bånd|spoler|ruller|bilder|dias)\b/);
    if (quantity) info.count = quantity[1] + ' ' + quantity[2];
    const time = line.match(/(?:^|\s)(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:timer?|t)\b/);
    if (time && !/per |hver|à |minutt|[+–]|\d\s*[-x×]|eller|og \d/.test(line))
      info.hours = time[1].replace('.', ',');
    if (/ukjent spilletid|vet ikke hvor (mye|lang)|usikker på spilletid/.test(line)) delete info.hours;
  }
  const quote = 'Lag en prisforespørsel';
  const choices = (text, actions, route='guide') => ({...reply(text, route), actions});
  const askPrice = /pris|koster|hvor mye|timepris/.test(t);
  if (/prisforespørsel|tilbud|prisoverslag|estimat|bestille|bestilling/.test(t) ||
      (/^(ja|ja takk|gjerne)[.! ]*$/.test(t) && /tilbud|estimat|prisoverslag/.test(lastAssistant()))) {
    const facts = [info.name, info.count, info.hours && 'ca. ' + info.hours + ' t totalt'].filter(Boolean).join(', ');
    const summary = facts || 'format og mengde er foreløpig ukjent';
    return {...reply('Jeg har laget et utkast til ' + email + ' med disse opplysningene: ' + summary +
      '. Du kan rette teksten og legge ved et bilde før du sender. Forespørselen sendes ikke automatisk.', 'quote'),
      draft: 'Hei Erik!\n\nKan jeg få et prisoverslag for digitalisering?\nMateriale: ' + summary +
        '.\n\nGi meg gjerne beskjed om hvordan jeg kan levere materialet.\n\nVennlig hilsen\n'};
  }
  if (/ukjent spilletid|vet ikke hvor (mye|lang)|usikker på spilletid/.test(t))
    return choices('Antall kassetter sier ikke hvor mange timer som er tatt opp. Tallet på etiketten kan vise kapasiteten. Send gjerne et bilde og oppgi antallet, så kan Erik vurdere materialet.', [quote,'Hvor kan jeg levere?']);
  if (/usikker på format|ukjent format|hvilket format|vet ikke hva|hva slags (film|kassett)|hjelp med format/.test(t))
    return choices('Hvordan ser materialet ut? Velg det som ligner mest. Du kan også sende et bilde til ' + email + '.', ['Film på spole','Videokassett','Papirbilder eller dias',quote]);
  if (/^(film på spole|filmspoler?|spoler?|smalfilm)[.! ]*$/.test(t))
    return choices('Se etter Super 8, 8 mm eller 16 mm på esken. Står det ingenting der, kan du legge ved et bilde av spolen i en prisforespørsel.', ['Pris på smalfilm',quote]);
  if (/^(videokassett(?:er)?|kassetter?)[.! ]*$/.test(t))
    return choices('Se etter en liten logo på selve kassetten. Står det for eksempel VHS, Hi8 eller MiniDV? Skriv det som står der, eller velg et alternativ.', ['VHS','Hi8','MiniDV','Betamax',quote]);
  if (/^papirbilder eller dias$/.test(t))
    return choices('Er det papirbilder eller små gjennomsiktige bilder i rammer? De siste kalles lysbilder eller dias.', ['Pris på papirbilder','Pris på dias',quote]);
  if (/^hvor kan jeg levere\??$/.test(t))
    return choices('Avtal levering på Sem (33 74 02 80) eller hos Traxi i Sofies gate 66A i Oslo (22 12 00 84). Du kan også sende materialet i posten.', ['Besøksadresse','Postadresse',quote]);
  if (/^(vhs(-c)?|hi8|minidv|betamax|video8|digital8|u-matic|micromv)[.! ]*$/.test(t) &&
      !/hva har du – videokassetter/.test(lastAssistant()))
    return choices('For ' + info.name + ' regnes prisen ut fra opptakstiden. Vet du omtrent hvor mange timer du har totalt? Skriv for eksempel «3 timer».', ['Hva koster det?', 'Ukjent spilletid',quote]);
  if (info.count && !info.name && !askPrice && /kassetter|bånd/.test(t))
    return choices('Hvilken merking ser du på kassettene?', ['VHS','Hi8','MiniDV','Betamax','Ukjent format']);
  if (askPrice && info.hours && rates[topic] && !format(t) && /^(pris(en)?|hva koster det|hvor mye|hva blir prisen)[?!. ]*$/.test(t))
    return lunaReply('Pris ' + info.hours + ' timer ' + (info.name || 'video'), []);
  if (!askPrice && info.name && rates[topic] && /^jeg har .*?(vhs|videokassett|hi8|minidv|betamax)/.test(t) && !/timer?|\?/.test(t))
    return choices('For ' + (info.count || info.name) + ' trenger vi samlet opptakstid for å beregne pris. Hvor mange timer har du omtrent?', ['Ukjent spilletid','Hva koster det?',quote]);
  if (/^(hei|hallo|god dag)[!. ]*$/.test(t)) return choices('Hei! Hva ønsker du hjelp med?', ['Ukjent format','Hva koster det?','Hvor kan jeg levere?',quote]);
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
    if (!rates[topic]) return choices('Hva har du – videokassetter, smalfilm eller fotografier? Oppgi gjerne format og samlet spilletid.', ['VHS','Pris på smalfilm','Pris på dias','Ukjent format'], 'price');
    const rate = rates[topic];
    const label = topic === 'video' ? 'Vanlige videoformater' : 'Betamax, U-matic, NTSC VHS og MicroMV';
    let answer = label + ': ' + rate + ' kr per time, minst to timer.';
    if (hours && !/\d+\s*(?:kassetter|bånd|x|×)|\d+\s*(?:til|eller)\s*\d+/.test(t) && Number(hours[1].replace(',', '.')) > 0 && !/per |hver|à |minutt|[+–-]|\bog\b.*\d/.test(t) &&
        !/\d+\s*(?:t|timer?)\b.*\d/.test(t)) {
      const total = Math.max(2, Number(hours[1].replace(',', '.'))) * rate;
      if (Number.isFinite(total)) answer += ' For ' + hours[1] + (hours[1] === '1' ? ' time' : ' timer') + ' totalt blir grunnprisen ca. ' + Math.round(total) + ' kr.';
    } else answer += ' Hvor mange timer opptak har du til sammen?';
    return choices(answer + ' Eventuelle tillegg kommer utenom.', [quote, 'Hvor kan jeg levere?'], 'price');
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
