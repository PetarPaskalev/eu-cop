# @quillon/partner-sdk

Embed Quillon's agents in your banking app under your own brand.

- **Chat** - Quill, our money assistant, with your name and avatar.
- **Voice** - Lena for your phone line (SIP).
- **CreditWidget** - instant Pay Later limits at checkout, powered by Credit Copilot.

```ts
import { QuillonAgents } from "@quillon/partner-sdk";
const agents = new QuillonAgents({ tenant: "bank-xyz", apiKey, locale: "nl" });
agents.mountCreditWidget(el, { customerRef, basketEur: 249 });
```

CreditWidget returns `{ limitEur, status }`. That is all you need to show instalment options; limits are
managed for you. See the integration guide in the partner console for webhooks and theming.

Licence: Quillon Agent SDK Licence Agreement. Data processing: Quillon Data Processing Terms.
