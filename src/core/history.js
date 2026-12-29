/** Historial para deshacer y rehacer. Guarda copias en texto; vive solo mientras la app está abierta. */
export function createHistory(first, max = 50) {
  let past = [], future = [], now = JSON.stringify(first);
  const move = (from, to) => {
    if (!from.length) return null;
    to.push(now);
    now = from.pop();
    return JSON.parse(now);
  };
  return {
    /** Anota el estado nuevo. `join` lo suma al paso anterior. Devuelve si ha creado un paso. */
    push(value, join = false) {
      const next = JSON.stringify(value);
      if (next === now) return false;
      if (!join) past.push(now);
      if (past.length > max) past.shift();
      now = next;
      future = [];
      return !join;
    },
    /** Cambio automático: no es un paso ni borra lo que se podía rehacer. */
    sync(value) { now = JSON.stringify(value); },
    reset(value) { past = []; future = []; now = JSON.stringify(value); },
    undo: () => move(past, future),
    redo: () => move(future, past),
    canUndo: () => past.length > 0,
    canRedo: () => future.length > 0,
  };
}
