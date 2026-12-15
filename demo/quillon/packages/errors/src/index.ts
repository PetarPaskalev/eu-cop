export class ProblemError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail: string,
    readonly extra: Record<string, unknown> = {},
  ) {
    super(detail);
    this.name = "ProblemError";
  }

  toJSON() {
    return { type: "about:blank", title: STATUS_TITLES[this.status] ?? "Error", status: this.status, code: this.code, detail: this.detail, ...this.extra };
  }
}

/** Thrown by domain modules; mapped to 422 by the HTTP layer. */
export class DomainError extends ProblemError {
  constructor(code: string, detail: string) {
    super(422, code, detail);
    this.name = "DomainError";
  }
}

const STATUS_TITLES: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  405: "Method Not Allowed",
  409: "Conflict",
  412: "Precondition Failed",
  422: "Unprocessable Content",
  429: "Too Many Requests",
  503: "Service Unavailable",
};

export function problem(status: number, code: string, detail: string, extra?: Record<string, unknown>): ProblemError {
  return new ProblemError(status, code, detail, extra);
}

export function notFound(kind: string, id: string): ProblemError {
  return new ProblemError(404, "not_found", `${kind} ${id} not found`, { resource: kind });
}

export function isProblem(e: unknown): e is ProblemError {
  return e instanceof ProblemError;
}
