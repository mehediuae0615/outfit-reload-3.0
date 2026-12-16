OUTFIT RELOAD 3.0 — PUSH NOTIFICATIONS ROOT FILES
Based on the latest supplied outfit-reload-3.0-main 36.zip.

Replace these files in the GitHub repository root:
- admin.html
- admin.js
- push-client.js

No database SQL is needed; or_push_subscriptions already exists.
No VAPID key is hardcoded in the browser. The customer page fetches the public key from the deployed push-notifications Edge Function.
The Admin panel includes a separate ON/OFF switch for customer push opt-in. The existing Promotion Popup ON/OFF control remains unchanged.
The Admin panel checks the deployed function using its existing public_key action. Subscriber count remains unavailable because the deployed function currently has no status action.
Blogger is excluded; only https://mehediuae0615.github.io activates the customer opt-in prompt.

iPhone/iPad: Web Push requires iOS/iPadOS 16.4 or later and the website added to the Home Screen; then open the Home Screen app and enable notifications.
