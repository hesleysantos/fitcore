// O som quase inaudível só é necessário para avisos com o app em segundo plano no Android.
// Em primeiro plano, ou sem notificação explicitamente ativada, ele desperdiçaria energia.
export function deveManterAudioNoFundo({ visivel, ios, ativo, notificacoesAtivas }) {
  return !visivel && !ios && !!ativo && !!notificacoesAtivas;
}
