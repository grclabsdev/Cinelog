/**
 * Uma transição assíncrona segura todas as outras até terminar, inclusive a troca de página. Aqui ela termina junto com o
 * trabalho ou no momento em que a pessoa toca em um link ou volta: o trabalho segue por trás e a navegação não espera.
 */
export async function untilLeaving(work: Promise<unknown>) {
  const listeners = new AbortController();
  const left = new Promise<void>((resolve) => {
    const options = { capture: true, signal: listeners.signal };
    document.addEventListener("click", (e) => (e.target as Element).closest?.("a[href]") && resolve(), options);
    window.addEventListener("popstate", () => resolve(), options);
  });
  try {
    await Promise.race([work, left]);
  } finally {
    listeners.abort();
  }
}
