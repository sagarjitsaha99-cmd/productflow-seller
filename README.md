# ProductFlow Seller Edition

A self-hosted digital-product email delivery dashboard for Cloudflare Workers. Each seller deploys a separate copy into their own Cloudflare account and connects their own Razorpay and Resend accounts.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/sagarjitsaha55-max/productflow-seller-edition)

## What gets deployed

- ProductFlow dashboard served by a Cloudflare Worker.
- Admin login to configure one main product and optional order bumps.
- Cloudflare KV namespace binding named `PRODUCT_CONFIG`; Cloudflare provisions the namespace during Deploy to Cloudflare.
- Razorpay webhook signature verification for `order.paid`.
- Resend email delivery for the purchased product combination.

## After deployment — required setup

1. In Cloudflare, open the newly deployed Worker.
2. Open **Settings → Variables and Secrets**.
3. Add these values for your own accounts:
   - **Secret** `ADMIN_PASSWORD`: create a strong unique dashboard password.
   - **Secret** `RAZORPAY_WEBHOOK_SECRET`: create a Razorpay webhook secret (this is the secret you choose when creating the webhook).
   - **Secret** `RESEND_API_KEY`: your own Resend API key.
   - **Variable** `FROM_EMAIL`: a sender address verified in your own Resend account, e.g. `delivery@yourdomain.com`. Replace the empty default if needed.
4. Save changes and redeploy if Cloudflare asks.
5. Open the Worker URL. Log in using `ADMIN_PASSWORD` and configure your main product and optional bumps. Product URLs must be valid downloadable URLs.
6. In your Razorpay Dashboard, create a webhook pointing to:
   `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/`
   Subscribe to **order.paid** and use the exact same webhook secret you stored as `RAZORPAY_WEBHOOK_SECRET`.
7. Make a small test purchase and confirm the email arrives before using this with customers.

## Important notes

- Use your own Cloudflare, Razorpay and Resend accounts. Do not put API keys or secrets in this public repository.
- Your Resend sender domain/address must be verified by Resend.
- The Razorpay webhook URL and secret are unique to your deployed Worker.
- The current webhook matches the paid amount to a unique combination of the configured main product and bumps. Ensure every valid combination has a unique total price; otherwise the webhook will not know which products were purchased.
- This source version does not implement an atomic, concurrency-safe duplicate-payment lock. Before processing real customer volume, add and test robust idempotency for Razorpay webhook retries.
- The dashboard is protected by a shared admin password header. Use a strong password and keep it private.

## Local development

```bash
npm install
npx wrangler dev
```

Create local secrets in a `.dev.vars` file (never commit it):

```dotenv
ADMIN_PASSWORD=replace-with-a-long-password
RAZORPAY_WEBHOOK_SECRET=replace-with-your-webhook-secret
RESEND_API_KEY=re_your_key
FROM_EMAIL=delivery@yourdomain.com
```

Deploy manually with:

```bash
npx wrangler deploy
```

## License

See [LICENSE](LICENSE).
