// Editorial symbols for this campaign. Colours and initials stay with a person
// across dates, while the rim indicates a broad affiliation in the account.
export const borders = {
  Crusaders: '#ffcf70',
  Papacy: '#fff9ee',
  Byzantium: '#e9a4ff',
  Edessa: '#ff9876',
  Mosul: '#69efbf',
  Antioch: '#8ed9ff',
  'Sultanate of Rum': '#b8f067',
}

type Badge = { initials: string, field: string, affiliation: keyof typeof borders }

const badges: Record<string, Badge> = {
  adhemar: { initials: 'AP', field: '#864365', affiliation: 'Papacy' },
  alexios: { initials: 'AK', field: '#562784', affiliation: 'Byzantium' },
  baldwin: { initials: 'BB', field: '#056456', affiliation: 'Crusaders' },
  bohemond: { initials: 'BT', field: '#9c2b28', affiliation: 'Crusaders' },
  emicho: { initials: 'EL', field: '#474f27', affiliation: 'Crusaders' },
  godfrey: { initials: 'GB', field: '#194692', affiliation: 'Crusaders' },
  hugh: { initials: 'HV', field: '#994810', affiliation: 'Crusaders' },
  kerbogha: { initials: 'K', field: '#104344', affiliation: 'Mosul' },
  kilij: { initials: 'KA', field: '#35571d', affiliation: 'Sultanate of Rum' },
  'peter-bartholomew': { initials: 'PB', field: '#695316', affiliation: 'Crusaders' },
  'peter-hermit': { initials: 'PH', field: '#50407e', affiliation: 'Crusaders' },
  raymond: { initials: 'RT', field: '#a42259', affiliation: 'Crusaders' },
  'robert-flanders': { initials: 'RF', field: '#385e35', affiliation: 'Crusaders' },
  'robert-normandy': { initials: 'RN', field: '#016b83', affiliation: 'Crusaders' },
  stephen: { initials: 'SB', field: '#5c3324', affiliation: 'Crusaders' },
  tancred: { initials: 'T', field: '#782034', affiliation: 'Crusaders' },
  thoros: { initials: 'TE', field: '#27355b', affiliation: 'Edessa' },
  urban: { initials: 'U', field: '#722988', affiliation: 'Papacy' },
  yaghi: { initials: 'YS', field: '#254458', affiliation: 'Antioch' },
}

export function badge(id: string) {
  const symbol = badges[id]
  return { ...symbol, border: borders[symbol.affiliation] }
}
