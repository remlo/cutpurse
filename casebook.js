const Casebook = (() => {
  const clues = [
    { id: 'crewList', title: 'Crew list', source: 'Ivo',
      detail: 'Tomas died last winter. Ivo listed Senn, his sister, as his contact.' },
    { id: 'payPage', title: 'Payroll page', source: 'Bess',
      detail: 'Rusk signed the page six paydays after Tomas died.' }
  ]

  function clueFor(profile, lead) {
    if (profile?.contacts?.customs !== true) return
    if (lead === 'fish') return 'crewList'
    if (lead === 'market') return 'payPage'
  }

  function knownClues(profile) {
    const inferred = clueFor(profile, profile?.pact)
    return clues.map(c => c.id).filter(id =>
      profile?.casebook?.clues?.[id] === true || id === inferred)
  }

  function save(profile, ids) {
    if (!ids.length) return
    profile.casebook ??= {}
    profile.casebook.clues ??= {}
    for (const id of ids) profile.casebook.clues[id] = true
  }

  function record(profile, lead) {
    const id = clueFor(profile, lead)
    if (id) save(profile, [...knownClues(profile), id])
  }

  function merge(target, source) {
    save(target, [...knownClues(target), ...knownClues(source)])
  }

  function entries(profile) {
    const ids = knownClues(profile)
    return clues.filter(c => ids.includes(c.id)).map(c => ({ ...c }))
  }

  return { knownClues, record, merge, entries }
})()

if (typeof module !== 'undefined') module.exports = Casebook
