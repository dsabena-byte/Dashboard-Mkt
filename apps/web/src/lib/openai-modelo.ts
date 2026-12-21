// Modelo de OpenAI de toda la plataforma (21-dic-2026). GPT-4o, 4o mini, 4.1 y 4.1 mini se apagan el 14-ene-2027 (PENDIENTES B34);
// el reemplazo oficial es gpt-6-luna. Probado con los mensajes reales (crm_config «prueba_modelos»): mejor Diagnóstico por −89%.
// gpt-6-luna razona por defecto (se cobra como salida y tarda más): se usa SIN razonamiento. Con razonamiento acepta solo
// temperature=1 y no acepta max_tokens (verificado 21-dic contra la API) → `max_completion_tokens`.
export const MODELO_IA = "gpt-6-luna";

const RETIRADO = /^gpt-4(o|\.1)(-mini)?(-\d{4}-\d{2}-\d{2})?$/;
/** El modelo de una variable de entorno, salvo que esté vacío o sea uno retirado. */
export function modeloIA(env?: string | null): string {
  const m = (env ?? "").trim();
  return m && !RETIRADO.test(m) ? m : MODELO_IA;
}

const RAZONA = (m: string) => /^(gpt-[5-9]|o\d)/.test(m);
/** Extra de /v1/chat/completions para apagar el razonamiento (vacío en modelos que no razonan). */
export const sinRazonar = (model: string): Record<string, unknown> => (RAZONA(model) ? { reasoning_effort: "none" } : {});
/** Extra de /v1/responses para apagar el razonamiento. */
export const sinRazonarResp = (model: string): Record<string, unknown> => (RAZONA(model) ? { reasoning: { effort: "none" } } : {});
