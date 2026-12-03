// Distância local a partir das coordenadas entregues pelo navegador. Nenhuma posição é salva ou enviada.
const RAIO_TERRA_M = 6_371_000;

// Solicita posição nova com o nível mais alto de precisão oferecido pelo navegador/aparelho.
export const OPCOES_GPS = Object.freeze({ enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });

export function distanciaMetros(a, b) {
  const rad = (x) => x * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude), dLon = rad(b.longitude - a.longitude);
  const lat1 = rad(a.latitude), lat2 = rad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * RAIO_TERRA_M * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function criarRastroGPS() { return { ultimo: null, metros: 0, pontos: 0, descartados: 0 }; }

// Rejeita posições muito imprecisas e saltos incompatíveis com uma corrida. A distância é uma estimativa do trajeto.
export function adicionarPosicaoGPS(rastro, posicao) {
  const c = posicao && posicao.coords;
  if (!c || !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude) || !Number.isFinite(c.accuracy) || c.accuracy > 35) {
    rastro.descartados++;
    return false;
  }
  const ponto = { latitude: c.latitude, longitude: c.longitude, timestamp: Number(posicao.timestamp) || Date.now() };
  if (rastro.ultimo) {
    const segundos = (ponto.timestamp - rastro.ultimo.timestamp) / 1000;
    if (segundos <= 0) { rastro.descartados++; return false; }
    const metros = distanciaMetros(rastro.ultimo, ponto);
    if (segundos < 1 || metros / segundos > 10) { rastro.descartados++; return false; }
    rastro.metros += metros;
  }
  rastro.ultimo = ponto;
  rastro.pontos++;
  return true;
}

export const distanciaKmGPS = (rastro) => Math.round((rastro && rastro.metros || 0) / 10) / 100;
