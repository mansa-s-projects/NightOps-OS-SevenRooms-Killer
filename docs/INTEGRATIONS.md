# Integration contracts

All external services use adapters with connect, health, ingest, send and disconnect operations. Webhook payloads are stored idempotently before processing.

## Planned adapters

Meta WhatsApp Cloud API, Instagram Graph API, Facebook Pages, TikTok Business, YouTube Data, Google Calendar, Google Business Profile, Resend, Twilio, payment gateways and venue POS systems.

Social APIs expose only features permitted for approved business accounts. NightOps must not depend on unofficial scraping or unrestricted direct-message access.

Existing venue websites connect through the public booking API or an embeddable venue-branded widget. Every booking records source, campaign, promoter token and consent.
