// core/index.js
const { lunaReply } = require('./lunaReply');
const { detectFaq, handleFaq } = require('./handlers/faqHandler');
const { detectCompanyIntent, handleCompanyIntent } = require('./handlers/companyHandler');
const { detectPriceIntent, handlePriceIntent } = require('./handlers/priceHandler');
const { fallbackHandler } = require('./handlers/fallbackHandler');
const { loadKnowledge } = require('../data/loadData');

function deriveTopicFromHistory(history = []) {
  for (const last of history.slice(-12).reverse()) {
    if (!last || last.role === 'assistant') continue;
    const text = String(last.text || last.content || '').toLowerCase();
    if (/vhs|videokassett|videobånd|video8|hi8|mini ?dv|digital8|video|betamax/.test(text)) return 'video';
    if (/smalfilm|super ?8|8 ?mm|16 ?mm/.test(text)) return 'smalfilm';
    if (/foto|bilde|dias|negativ/.test(text)) return 'foto';
    if (['foto','video','smalfilm'].includes(last.topic)) return last.topic;
  }
  return null;
}

function createAssistant() {
  const data = loadKnowledge();

  return {
    async handle({ text, history = [] }) {
      const direct = lunaReply(text, history);
      if (direct) return direct;
      const lower = (text || '').toLowerCase();
      const topicHint = deriveTopicFromHistory(history);

      // 0) Company først
      const compIntent = detectCompanyIntent(lower);
      if (compIntent) {
        const r = handleCompanyIntent(compIntent, data.meta);
        if (r) {
          return {
            ...r,
            meta: { ...(r.meta || {}), route: 'company', intent: compIntent }
          };
        }
      }

      // 1) Pris før FAQ
      const priceIntent = detectPriceIntent(lower, { topicHint });
      if (priceIntent) {
        const r = handlePriceIntent(priceIntent, data.meta);
        if (r) {
          return {
            ...r,
            meta: { ...(r.meta || {}), route: 'price', intent: priceIntent, topicHint: topicHint || null }
          };
        }
      }

      // 2) FAQ
      const faqMatch = detectFaq(lower, data.faq, { topicHint });
      if (faqMatch) {
        const r = handleFaq(faqMatch);
        return {
          ...r,
          meta: {
            ...(r.meta || {}),
            route: 'faq',
            id: faqMatch.id,
            src: faqMatch._src || faqMatch.source || faqMatch.src,
            topicHint: topicHint || null
          }
        };
      }

      // 3) Fallback
      const r = fallbackHandler(text);
      return { ...r, meta: { route: 'fallback', topicHint: topicHint || null } };
    }
  };
}

module.exports = { createAssistant };
