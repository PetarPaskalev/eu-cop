export class ConcurrencyError extends Error {
  constructor(kind: string, id: string) {
    super(`${kind} ${id} was modified concurrently`);
    this.name = "ConcurrencyError";
  }
}
