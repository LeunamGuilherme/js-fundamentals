// ============================================================
// CATÁLOGO DE SKINS — loja do menu inicial (tudo grátis por ora)
// Persistência: localStorage `skin_<weaponId>` = id da skin equipada
// ============================================================
export const SKIN_CATALOG = [
  {
    cat: 'fuzis',
    catLabel: 'FUZIS DE ASSALTO',
    weapons: [
      {
        id: 'xm4',
        label: 'XM4',
        skins: [
          { id: 'default', label: 'Padrão', price: 0, sw: '#3a3f3a' },
          { id: 'purpura', label: 'Púrpura', price: 0, sw: '#7a3ee0' },
        ],
      },
      {
        id: 'ak47',
        label: 'AK-47',
        skins: [
          { id: 'default', label: 'Padrão', price: 0, sw: '#3a3630' },
          { id: 'diamante', label: 'Diamante', price: 0, sw: '#aeb4be' },
        ],
      },
      {
        id: 'krig6',
        label: 'KRIG 6',
        skins: [
          { id: 'estrela', label: 'Estrela Vermelha', price: 0, sw: '#a8161a' },
          { id: 'default', label: 'Padrão', price: 0, sw: '#3b4337' },
        ],
      },
    ],
  },
  {
    cat: 'escopetas',
    catLabel: 'ESCOPETAS',
    weapons: [
      {
        id: 'olympia',
        label: 'OLYMPIA',
        skins: [
          { id: 'default', label: 'Padrão', price: 0, sw: '#3a3630' },
          { id: 'hangman', label: 'Hangman', price: 0, sw: '#e0720e' },
        ],
      },
    ],
  },
];

export function equippedSkin(weaponId) {
  const def = weaponId === 'krig6' ? 'estrela' : 'default';
  try { return localStorage.getItem('skin_' + weaponId) || def; } catch { return def; }
}

export function equipSkin(weaponId, skinId) {
  try { localStorage.setItem('skin_' + weaponId, skinId); } catch { /* sem storage */ }
  window.dispatchEvent(new CustomEvent('skinchange', { detail: { weapon: weaponId, skin: skinId } }));
}
