export const APODOS = { 11: 'las banderillas', 12: 'las doce uvas', 13: 'la mala suerte', 15: 'la niña bonita', 22: 'los dos patitos', 25: 'Navidad', 31: 'Nochevieja', 33: 'la edad de Cristo', 77: 'las banderas de Italia', 90: 'el abuelo' };
const U = 'cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintiuno veintidós veintitrés veinticuatro veinticinco veintiséis veintisiete veintiocho veintinueve'.split(' ');
const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
export const palabra = (n) => (n < 30 ? U[n] : D[(n / 10) | 0] + (n % 10 ? ' y ' + U[n % 10] : ''));
export const frase = (n) => `¡El ${palabra(n)}!` + (n > 9 ? ` ${U[(n / 10) | 0]}, ${U[n % 10]}.` : '');
