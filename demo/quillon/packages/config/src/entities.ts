// Legal entity per product. Used on invoices, contract PDFs and in the footer of every e-mail.
export const ENTITIES = {
  app: { name: "Quillon B.V.", seat: "Amsterdam", register: "KvK 90417735" },
  credit: { name: "Quillon Credit GmbH", seat: "Berlin", register: "HRB 251904 B" },
  insurance: { name: "Quillon Versicherung AG", seat: "Hamburg", register: "HRB 178230" },
} as const;

export type EntityKey = keyof typeof ENTITIES;
