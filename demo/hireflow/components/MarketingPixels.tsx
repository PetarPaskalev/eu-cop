import Script from "next/script";

const LINKEDIN_PARTNER_ID = "6123457";

/**
 * Campaign attribution for the employer acquisition funnel (LinkedIn Ads).
 * Added by growth for the Q3 "Hire faster" campaign; loads on every page so
 * retargeting audiences include visitors who never reach the signup form.
 */
export function MarketingPixels() {
  return (
    <>
      <Script id="li-insight-init" strategy="afterInteractive">
        {`window._linkedin_partner_id = "${LINKEDIN_PARTNER_ID}";
window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
window._linkedin_data_partner_ids.push(window._linkedin_partner_id);`}
      </Script>
      <Script id="li-insight" src="https://snap.licdn.com/li.lms-analytics/insight.min.js" strategy="afterInteractive" />
    </>
  );
}
