'use strict';
const Rusk = {
  key: 'rusk', clue: 'payPage', name: 'Rusk', title: 'East bridge guard',
  quote: '“Aye, I signed for Tomas after he died. Five envelopes went to his family. Don’t ask me about the sixth.”',
  place: 'bank', errand: 'customs',
  errandLabel: 'Take a rubbing to Bess',
  errandDetail: 'Leave a rubbing of Rusk’s signature with Bess at Customs. Let him wonder who else has seen it.',
  returnLabel: 'Return to Rusk by the east bridge at High Bank',
  reward: 'Rusk whispers the watchword for the east bridge.',
  consequence: 'Senn checks every face at Customs.',
  resolve(method, hasClue, errandDone) {
    if (!hasClue || !(method === 'bribe' || (method === 'evidence' && errandDone))) return null;
    return { ally: 'rusk', rival: 'senn', proof: 'watchword', method };
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = Rusk;
