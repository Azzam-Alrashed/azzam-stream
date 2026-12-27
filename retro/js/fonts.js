// The letters of a real DOS screen (credit in assets/fonts). They are made of 8 x 16 dots, so they are only sharp at
// these sizes. Arabic is not in the font and falls back to Geeza Pro, whose dots stay readable on a phone.
export const DOS = 'DOS, Menlo, "Geeza Pro", monospace';
export const FINE = 1.5;                                                  // the screen is drawn this much finer, so letters stay sharp on the bent glass
export const BIG = 32, SMALL = 64 / 3;                                    // with FINE one dot is exactly 3 or 2 pixels
export const HUGE = 64;

// The weight range stops the browser from smearing the letters when "bold" is asked for the Arabic beside them.
export async function loadFonts() {
  try { document.fonts.add(await new FontFace('DOS', 'url(assets/fonts/WebPlus_IBM_VGA_8x16.woff)', { weight: '100 900' }).load()); }
  catch (error) { console.warn('DOS font: using Menlo.', error.message); }
}
