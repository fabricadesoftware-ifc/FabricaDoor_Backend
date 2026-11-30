// Hino do Corinthians (Lauro D'Ávila): primeira estrofe, de "Salve o Corinthians"
// até "dos desportistas do Brasil".
// Convertido do sketch para buzzer do Squids Arduino (Projeto 35, HinoCorinthians.ino);
// o andamento (133 BPM) é o mesmo do sketch.
module.exports = {
  title: "Hino do Corinthians",
  artist: "Lauro D'Ávila",
  emoji: "⚫⚪",
  bpm: 133,
  pickup: 3, // só o testador usa: "Sal-ve o" vem antes do 1º compasso
  notes: `
    C5:4 B4:4 G4:4 E4:2 E4:2
    R:8 B3:8 E4:8 F#4:8 G4:8 B4:8 A4:8 G4:8 F#4:2 F#4:2
    R:4 A4:4 F#4:4 E4:4 D#4:2 D#4:2
    R:8 D#4:8 D#4:8 E4:8 F#4:8 A4:8 G4:8 F#4:8 B4:1
    R:4 B4:4 A4:4 G#4:4 A4:2 A4:2
    R:8 A4:8 A4:8 B4:8 C5:8 E5:8 C5:8 A4:8 G4:1
    R:4 E5:4 B4:4 G4:4 F#4:2 F#4:2
    R:8 A4:8 B4:8 C5:8 B4:8 A4:8 G4:8 F#4:8 E4:1
  `,
};
