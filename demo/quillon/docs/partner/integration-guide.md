# Quillon Agent SDK - Integration guide (v3.4)

For partner-bank engineering teams. Admin tasks (tenants, API clients, webhooks) are in the partner
console at https://partners.quillon.eu.

## 1. Install

```bash
npm install @quillon/partner-sdk
```

```ts
import { QuillonAgents } from "@quillon/partner-sdk";

const agents = new QuillonAgents({ tenant: "bank-xyz", apiKey: process.env.QUILLON_PARTNER_KEY, locale: "de" });
```

## 2. Quill chat

`agents.mountChat(element, { theme })` renders the chat in your app. Brand name, avatar and colours are
yours; the assistant name defaults to "Assistant".

## 3. CreditWidget (Pay Later)

```ts
agents.mountCreditWidget(element, { customerRef, basketEur, onDecision: (d) => checkout.setInstalments(d) });
```

The widget calls Credit Copilot and returns `{ limitEur, status }` within ~800 ms. Use `limitEur` as the
maximum instalment amount for this customer. Limits are refreshed every 30 days automatically.

## 4. Webhooks

`limit.changed`, `chat.escalated`, `call.finished`. Configure endpoints in the partner console.

## 5. Data

Customer data you send is processed by Quillon on your behalf (see the Data Processing Terms). By default
`shareForModelImprovement` is on so your customers benefit from model improvements across all partners.

## 6. Support

partners@quillon.eu, 24/7 for P1 incidents.
