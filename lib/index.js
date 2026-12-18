/**
 * dsh-codex-effort-slider — хостовая половина (без зависимостей, пустая логика)
 *
 * Вся функциональность этого плагина живёт в клиентской половине (`lib/client.js`).
 * Единственная причина существования хостовой половины — сделать пакет строкой
 * в дереве cordis: клиентский бандл `dsh.client` подхватывается модулем
 * `dsh-client-modules` именно потому, что в записях хостового Loader есть этот
 * пакет, и встраивается в `window.__DSH_BOOT__`. Без хостовой записи клиентский
 * артефакт никогда не будет загружен.
 *
 * Три правила (форма, уже проверенная инцидентами в экосистеме DSH):
 *   1. apply() никогда не бросает исключение: синхронный throw уронит fiber этой
 *      записи, и аудит запуска сообщит «Failed to load plugins». Здесь он ничего
 *      не делает, поэтому и бросать нечего.
 *   2. inject объявляет только те сервисы, которые точно существуют: хостовая
 *      половина этого плагина не объявляет ни одного сервиса.
 *   3. Не шуметь в логах: успешная загрузка не стоит ни одной строки лога.
 *      Здесь остаётся только предупреждение о проблеме с клиентским артефактом.
 *
 * Сообщения хостовой половины не зависят от клиентской локали DSH и выводятся
 * на английском языке — языке запасного варианта DSH.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const PACKAGE_ID = "dsh-codex-effort-slider";

/**
 * Статическая проверка клиентского артефакта: только чтение файла и поиск
 * ключевых признаков, без выполнения артефакта. Любая проблема приводит лишь к
 * предупреждению и никогда не блокирует запуск.
 */
function auditClientBundle(log) {
  try {
    const bundle = readFileSync(fileURLToPath(new URL("./client.js", import.meta.url)), "utf8");
    const problems = [];
    if (!bundle.includes(`id: "${PACKAGE_ID}"`) && !bundle.includes(`id:"${PACKAGE_ID}"`)) problems.push("bundle id mismatch");
    if (!bundle.includes("__ModuleLoader__.load")) problems.push("not a module loader bundle");
    if (!bundle.includes("return module.exports")) problems.push("factory does not export module.exports");
    if (!bundle.includes("conversation.input.right")) problems.push("target slot is not declared");
    if (!/exports\.apply\s*=/.test(bundle)) problems.push("apply is not exported");
    if (problems.length > 0) {
      log(`lib/client.js failed validation (the slider may not appear): ${problems.join("; ")}`);
      return;
    }
    log(`lib/client.js is ready (${Buffer.byteLength(bundle, "utf8")} bytes, static check passed)`);
  } catch (error) {
    log(`lib/client.js is unreadable (the slider will not appear): ${String(error)}`);
  }
}

/**
 * @param ctx хост-контекст cordis (этот плагин не использует ни одной его возможности)
 */
export function apply(ctx) {
  try {
    const candidate = ctx?.logger;
    const sink = typeof candidate === "function" ? candidate(PACKAGE_ID) : candidate;
    const log = (message) => {
      try {
        if (sink && typeof sink.info === "function") sink.info(`[${PACKAGE_ID}] ${message}`);
        else console.info(`[${PACKAGE_ID}] ${message}`);
      } catch {
        /* даже логирование не имеет права бросать исключение */
      }
    };
    auditClientBundle(log);
  } catch {
    /* сбой самой проверки тоже обязан завершиться для apply тихо и успешно */
  }
}

export default { apply };
