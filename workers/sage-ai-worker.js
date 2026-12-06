/* ===========================================================
   WORKER PROVISÓRIO DA IA LOCAL SAGE
   Versão 0.1.0

   Nesta etapa:
   - confirma que o Worker pode ser carregado;
   - não carrega ONNX Runtime;
   - não carrega modelo;
   - não executa inferência.
   =========================================================== */

const SAGE_AI_WORKER_VERS*ON = '0.1.0';

self.addEventListen*r(
  'message',
  function (event)*{
    const message = event.data || {};

    if (message.type === 'ping') {
      self.postMessage({
        type: 'pong',
        ok: true,
        version: SAGE_AI_WORKER_VERSION,
        capabilities: {
          worker: true,
          offscreenCanvas:
            typeof OffscreenCanvas !== 'undefined',
          createImageBitmap:
            typeof createImageBitmap === 'function'
        }
      });

      return;
    }

    if (message.type === 'status') {
      self.postMessage({
        type: 'status',
        ok: true,
        version: SAGE_AI_WORKER_VERSION,
        runtimeLoaded: false,
        modelLoaded: false,
        message:
          'Worker disponível. Runtime e modelo ainda não foram adicionados.'
      });

      return;
    }

    self.postMessage({
      type: 'error',
      ok: false,
      version: SAGE_AI_WORKER_VERSION,
      message:
        'Comando não reconhecido: ' +
        String(message.type || 'sem tipo')
    });
  }
);

self.postMessage({
  type: 'ready',
  ok: true,
  version: SAGE_AI_WORKER_VERSION,
  message: 'Worker provisório iniciado.'
});
