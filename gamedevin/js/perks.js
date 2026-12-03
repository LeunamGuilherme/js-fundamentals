// Perks: efeitos aplicados ao jogador
export const PERKS = {
  jugg: { icon: '🛡', color: '#ff5252', name: 'Juggernog', price: 2500 },
  cola: { icon: '⚡', color: '#69f0ae', name: 'Speed Cola', price: 3000 },
  tap:  { icon: '✌', color: '#ffab40', name: 'Double Tap', price: 2000 },
  revive: { icon: '✚', color: '#4dd0e1', name: 'Quick Revive', price: 1500 },
};

export function applyPerk(id, player, weapons) {
  if (id === 'jugg') { player.maxHp = 250; player.hp = 250; }
  if (id === 'cola') { for (const w of Object.values(weapons)) w.reloadTime *= 0.55; }
  if (id === 'tap') { for (const w of Object.values(weapons)) { w.damage *= 1.35; w.fireInterval *= 0.78; } }
  if (id === 'revive') player.reviveTime = 1.75;
}
