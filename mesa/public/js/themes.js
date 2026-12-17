// Cenários da mesa 3D (o mestre escolhe ao criar a sala e pode trocar depois). Usado pelo servidor e pela página.
export const THEMES = [
  ['casa', 'Casa aconchegante'],
  ['taverna', 'Taverna'],
  ['pirata', 'Navio pirata'],
  ['floresta', 'Floresta'],
];
export const themeName = (id) => (THEMES.find(t => t[0] === id) || THEMES[0])[1];
export const validTheme = (id) => (THEMES.some(t => t[0] === id) ? id : 'casa');
