// Les couleurs des deux thèmes, servies en fichier CSS (pas de style inline : CSP).
import { cssVariables } from '../lib/theme.ts';

export function GET() {
	return new Response(cssVariables(), { headers: { 'Content-Type': 'text/css; charset=utf-8' } });
}
