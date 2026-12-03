// Verifica calendário, foto/backup, edição acessível pelo plano e medição GPS simulada, sem solicitar localização real.
const ORIGEM = 'http://localhost:5173/';

export default async (page) => {
  const ok = (cond, texto) => { console.log((cond ? '  ✔ ' : '  ✖ ') + texto); if (!cond) throw new Error(texto); };
  await page.goto(ORIGEM, 2500);
  await page.click('Agora não');
  await page.eval(`
    const S = await import('/js/store.js');
    const { dateKey } = await import('/js/ui.js');
    const hoje = new Date(); const d = new Date(hoje); d.setDate(d.getDate() - 1);
    const data = dateKey(d); const inicio = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).toISOString();
    const futuro = new Date(hoje); futuro.setDate(futuro.getDate() + 2);
    const planejado = dateKey(futuro);
    S.update(s => {
      s.sessions = [{ id: 'cal-musc', planId: '', diaId: '', nome: 'Musculação registrada', inicio, fim: inicio, itens: [] }];
      s.runs = [{ id: 'cal-walk', data, tipo: 'caminhada', distKm: 0, durMin: 30, dores: [], intervalos: [] }];
      s.atividades = [{ id: 'cal-fut', data, esporte: 'futebol', min: 45 }];
      s.current = { id: 'em-andamento', inicio, fim: '', itens: [] };
      s.planejados = [{ data: planejado, esporte: 'futebol' }];
    });
    return { data, planejado };
  `);
  await page.sleep(400);
  let cal = await page.eval(`const d = document.querySelector('#calendario-mensal .cal-day.feito'); return { marks: d?.querySelectorAll('.cal-marca').length || 0, label: d?.getAttribute('aria-label') || '', count: document.querySelectorAll('#calendario-mensal .cal-day.feito').length };`);
  ok(cal.count === 1 && cal.marks === 3 && /Musculação.*Caminhada.*Futebol/.test(cal.label), 'calendário marca só os três registros efetivamente concluídos no mesmo dia');
  const semPlanejado = await page.eval(`const { state } = await import('/js/store.js'); const hoje = new Date(); hoje.setDate(hoje.getDate() + 2); const { dateKey } = await import('/js/ui.js'); const key = dateKey(hoje); return !document.querySelector('#calendario-mensal .cal-day[data-data="' + key + '"] .cal-marca');`);
  ok(semPlanejado, 'treino planejado e treino em andamento não aparecem como feitos');
  await page.eval(`document.querySelector('#inicio-saudacao .hero-av').click(); return true;`);
  await page.sleep(150);
  const upload = await page.eval(`
    const input = document.querySelector('input[aria-label="Escolher foto de perfil"]');
    const canvas = document.createElement('canvas'); canvas.width = 4; canvas.height = 4;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#dd5522'; ctx.fillRect(0, 0, 4, 4);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const transfer = new DataTransfer(); transfer.items.add(new File([blob], 'perfil.png', { type: 'image/png' }));
    Object.defineProperty(input, 'files', { value: transfer.files, configurable: true });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise(r => setTimeout(r, 350));
    const S = await import('/js/store.js');
    return { foto: S.state.settings.fotoPerfil, avatar: document.querySelector('.hero-av-foto')?.getAttribute('src') || '', backup: S.exportData() };
  `);
  ok(upload.foto.startsWith('data:image/jpeg;base64,') && upload.avatar === upload.foto && upload.backup.includes(upload.foto), 'foto é recortada/compactada, aparece no início e entra no backup');
  await page.shot('fitcore-calendario-perfil');

  await page.eval(`
    const S = await import('/js/store.js'); const { dateKey } = await import('/js/ui.js'); const hoje = new Date();
    const dia = { id: 'dia-teste', nome: 'Treino A', foco: 'Peito', itens: [{ ex: 'supino-reto-barra', alvo: '8-12', descanso: 90, series: 3, reps: '8-12', nota: '' }] };
    S.update(s => {
      s.plans = [{ id: 'plano-teste', nome: 'Plano', origem: 'manual', criadoEm: new Date().toISOString(), dias: [dia], agenda: { [hoje.getDay()]: dia.id }, info: '' }];
      s.activePlan = 'plano-teste';
      s.sessions.push({ id: 'sessao-plano', planId: 'plano-teste', diaId: dia.id, nome: 'Treino A', inicio: new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).toISOString(), fim: new Date().toISOString(), itens: [{ ex: 'supino-reto-barra', alvo: '8-12', descanso: 90, sets: [{ kg: 30, reps: 8, ok: true }] }] });
    });
    location.hash = '#/treinos'; return dateKey(hoje);
  `);
  await page.sleep(350);
  ok(await page.click('Editar feito'), 'botão de edição fica visível no treino concluído da aba Treinos');
  await page.sleep(200);
  const opened = await page.eval(`return !!document.querySelector('#editar-treino-concluido input[aria-label^="Série 1, carga"]');`);
  ok(opened, 'atalho abre diretamente cargas e repetições para correção');
  await page.eval(`const i = document.querySelector('input[aria-label^="Série 1, carga"]'); const r = document.querySelector('input[aria-label^="Série 1, repetições"]'); i.value = '42'; r.value = '10'; return true;`);
  await page.click('Salvar correções');
  await page.sleep(250);
  const editado = await page.eval(`const S = await import('/js/store.js'); const it = S.state.sessions.find(x => x.id === 'sessao-plano').itens[0].sets[0]; return [it.kg, it.reps];`);
  ok(editado[0] === 42 && editado[1] === 10, 'valores corrigidos são gravados no histórico do plano');

  const dataHoje = await page.eval(`const { dateKey } = await import('/js/ui.js'); return dateKey(new Date());`);
  await page.goto(ORIGEM + '#/corrida/dia/' + dataHoje, 900);
  const mock = await page.eval(`
    if (!window.isSecureContext) return false;
    window.__geo = null;
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      watchPosition(ok, fail, options) { window.__geo = { ok, fail, options }; return 17; },
      clearWatch(id) { window.__geoCleared = id; },
    }});
    return true;
  `);
  ok(mock, 'tela de corrida permite teste do GPS sem pedir localização real');
  const alertaGPS = await page.eval(`return document.querySelector('#medicao-gps p')?.textContent || '';`);
  ok(/bloquear a tela|tela ativa/.test(alertaGPS) && /Esteira não usa GPS/.test(alertaGPS), 'avisa sobre bloqueio de tela, segundo plano e esteira');
  await page.click('Iniciar GPS');
  const pediuGPS = await page.eval(`return !!window.__geo && window.__geo.options.enableHighAccuracy === true;`);
  ok(pediuGPS, 'medição inicia usando posições de alta precisão e não depende de mapas');
  await page.eval(`window.__geo.ok({ coords: { latitude: -23, longitude: -46, accuracy: 5 }, timestamp: 1000 }); window.__geo.ok({ coords: { latitude: -22.999, longitude: -46, accuracy: 5 }, timestamp: 31000 }); return true;`);
  const km = await page.eval(`return document.querySelector('#registro-medidas input[aria-label="Distância em quilômetros"]')?.value || '';`);
  ok(km === '0,11', 'posições simuladas preenchem a distância local em quilômetros');
  await page.click('Encerrar GPS');
  const encerrou = await page.eval(`return !!window.__geoCleared && /Medição encerrada|GPS encerrado/.test(document.querySelector('#gps-status')?.textContent || '');`);
  ok(encerrou, 'encerrar GPS interrompe a captura e mantém distância e tempo no formulário');
  await page.shot('fitcore-gps');
  if (page.erros.length) throw new Error('Erros de navegador: ' + page.erros.join(' | '));
};
