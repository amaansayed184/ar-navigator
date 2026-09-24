import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  Manrope_400Regular,
  Manrope_600SemiBold,
  Manrope_700Bold,
  Manrope_800ExtraBold,
} from '@expo-google-fonts/manrope';
import { Asset } from 'expo-asset';

/**
 * Web only: the design system names 'Inter' (body) and 'Manrope' (display). Without these
 * @font-face rules a browser falls back to its serif default. Each weight is registered under the
 * same family so the existing `fontWeight` styles select the right file.
 */
const FACES: [family: string, weight: number, module: number][] = [
  ['Inter', 400, Inter_400Regular],
  ['Inter', 500, Inter_500Medium],
  ['Inter', 600, Inter_600SemiBold],
  ['Inter', 700, Inter_700Bold],
  ['Manrope', 400, Manrope_400Regular],
  ['Manrope', 600, Manrope_600SemiBold],
  ['Manrope', 700, Manrope_700Bold],
  ['Manrope', 800, Manrope_800ExtraBold],
];

let injected = false;

export function installWebFonts(): void {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const css = FACES.map(
    ([family, weight, mod]) =>
      `@font-face{font-family:'${family}';font-weight:${weight};font-style:normal;font-display:swap;` +
      `src:url('${Asset.fromModule(mod).uri}') format('truetype');}`,
  ).join('\n');
  const style = document.createElement('style');
  style.setAttribute('data-app-fonts', 'true');
  style.textContent = css;
  document.head.appendChild(style);
}
