// "Parabéns pra Você" (melodia de "Happy Birthday", domínio público).
// Compasso 3/4, começa com anacruse (as duas notas antes do 1º compasso).
module.exports = {
  title: "Parabéns pra Você",
  artist: "Tradicional",
  emoji: "🎂",
  bpm: 120,
  beats: 3,  // só o testador usa: compasso 3/4
  pickup: 2, // só o testador usa: 2 notas antes do 1º compasso
  notes: `
    G4:8. G4:16
    A4:4 G4:4 C5:4     B4:2 G4:8. G4:16
    A4:4 G4:4 D5:4     C5:2 G4:8. G4:16
    G5:4 E5:4 C5:4     B4:4 A4:4 F5:8. F5:16
    E5:4 C5:4 D5:4     C5:2.
  `,
};
