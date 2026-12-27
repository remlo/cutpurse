'use strict';
const Senn = {
  key: 'senn', clue: 'crewList', name: 'Senn', title: 'Customs guard · Tomas’s sister',
  quote: '“If I strike him off, his children lose their bread.”',
  place: 'customs', errand: 'fish',
  errandLabel: 'Ask Ivo to countersign',
  errandDetail: 'Take the replacement list to Ivo at Fish Quay. His signature keeps the children on relief.',
  returnLabel: 'Bring the signed list back to Senn at Customs',
  reward: 'Senn gives you her Customs seal and lets you pass.',
  consequence: 'Rusk watches the east bridge more closely.',
  resolve(method, hasClue, errandDone) {
    if (!hasClue || !(method === 'bribe' || (method === 'favor' && errandDone))) return null;
    return { ally: 'senn', rival: 'rusk', proof: 'customsSeal', method };
  }
};
if (typeof module !== 'undefined' && module.exports) module.exports = Senn;
