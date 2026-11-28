# Kagaz Saathi - Build Summary
### AWS services used, why we chose them, and how we built it

**Live prototype:** {{LIVE_URL}}  ·  **Code:** {{REPO_URL}}

---

## 1. Architecture

![Architecture](../deliverables/Architecture_Diagram.png)

A fully **serverless** design on the **AWS Free Tier**. There are no servers to manage, it costs nothing when idle, and it scales automatically from 1 to thousands of users. The whole stack is defined as code (AWS SAM / CloudFormation) and deploys with **one command from AWS CloudShell**.

## 2. AWS services and why we chose them

| AWS service | What it does in Kagaz Saathi | Why this service |
|---|---|---|
| **Amazon Bedrock: Amazon Nova Pro** (Nova Lite as automatic fallback) | Reads the photo/PDF, transcribes it, explains it in simple language in 12 Indian languages, extracts deadlines/amounts/steps/documents as JSON, and checks for scam red flags. Also answers follow-up questions. | **Multimodal**: one call goes from image to understanding, with no separate OCR pipeline. Strong multilingual output in Indic scripts, very low cost per call, and fully managed. We use the **Converse API**, so the model can be swapped with a single parameter. |
| **Amazon Bedrock: "Write my reply"** (`/api/draft`) | Drafts a formal letter (instalments, already paid, correction, information request, cyber-fraud complaint) grounded in the explained document and the user's optional details. | Same model, separate prompt with strict rules: placeholders for missing data, never OTP/PIN/Aadhaar, under 220 words, in the user's language. |
| **Amazon Polly** (neural voice *Kajal*) | Reads the explanation aloud in Hindi and Indian English. | Natural Indian-accent neural voice, making the app usable by people who cannot read. Free Tier covers our usage. Other languages fall back to the phone's built-in voice. |
| **AWS Lambda** (Python 3.12, Graviton/arm64) | Single function with `/explain`, `/ask`, `/draft`, `/speak`, `/share`, `/stats` routes. Validates input, calls Bedrock/Polly, normalises AI output. | Pay-per-request, scales to zero, 1M free requests/month. arm64 is cheaper and faster. |
| **Amazon API Gateway** (HTTP API) | Public API behind CloudFront, with throttling (10 req/s, burst 20) to protect cost and abuse. | Cheapest, lowest-latency API Gateway type, with native Lambda integration. |
| **Amazon CloudFront** | One HTTPS URL for both the website and `/api/*`, cached and compressed at India edge locations. | Fast on slow mobile networks, free HTTPS, no CORS complexity, and the S3 bucket stays private. |
| **Amazon S3** | Hosts the static web app (HTML/CSS/JS, sample documents). | Durable and cheap. Private bucket accessed only through CloudFront **Origin Access Control**. |
| **Amazon DynamoDB** (on-demand) | Stores WhatsApp share links (auto-deleted after 30 days with **TTL**) and anonymous impact counters (documents explained per type/language). | Serverless, single-digit-ms, pay-per-request; TTL gives automatic data deletion for privacy. |
| **AWS SAM / CloudFormation** | Infrastructure as code: every resource above is created by `template.yaml`. | Reproducible, reviewable, one-command deploy and clean teardown. |
| **Amazon CloudWatch Logs** | Lambda logs with 14-day retention for debugging. | Built in, and the short retention keeps us inside Free Tier. |
| **AWS IAM** | Least-privilege role: Lambda may only invoke Bedrock, Polly and its own DynamoDB table. | Security best practice. |

## 3. How a request flows

1. The user takes a photo in the browser. The app **compresses it on the phone** (max 1600 px JPEG, usually ~300 KB) so it uploads quickly even on 3G.
2. `POST /api/explain` → CloudFront → API Gateway → Lambda.
3. Lambda sends the image plus a carefully engineered system prompt to **Amazon Nova Pro** via the Bedrock **Converse API** (forced tool use, so the answer is always valid structured JSON). The prompt makes the model:
   - write for a person with primary-school education, in the chosen language and its native script;
   - never invent facts that are not on the paper;
   - return a strict **JSON schema** (summary, urgency, key points, amounts, deadlines with ISO dates, steps, documents, contact, glossary, original text);
   - perform a **fraud check** using known Indian scam patterns (digital arrest, personal UPI IDs, OTP requests, WhatsApp-only contact, hours-long deadlines, non-.gov.in links).
4. Lambda **parses and normalises** the JSON (types, enums, date formats), so the UI never breaks, then increments an anonymous counter in DynamoDB.
5. The UI renders cards: the scam banner, a summary, a deadline countdown with a calendar reminder, money, steps, a checklist and a glossary. **Listen** calls `/api/speak` (Polly). **Ask** calls `/api/ask` with the document context. **Share** stores the explanation (not the image) in DynamoDB and opens WhatsApp.

## 4. Interactive features and the client-side Scam X-ray

- **Scam X-ray runs fully in the browser** (no extra AWS cost or latency): regex-based entity extraction of URLs, UPI IDs, e-mails, phone numbers, helplines and amounts. Each one is classified against an allow-list of official Indian domains and helplines plus look-alike and pressure-phrase heuristics, then highlighted with a tap-to-explain reason.
- **Step checklist with progress**, **live deadline countdown**, **My papers** history with upcoming deadlines (localStorage only), a **live jargon → plain-language demo** on the landing page, scroll-reveal animations and count-up figures. All vanilla JS, no framework.

## 5. Design decisions

- **Mobile-first, no app install, no login.** Our users are on low-end Android phones with limited storage. A web link that opens instantly is the lowest barrier.
- **One multimodal model call instead of OCR → translate → summarise.** This means fewer moving parts, lower latency and better understanding of layout, stamps and tables.
- **Structured output, not chat.** Deadlines become countdowns and calendar events, and documents become a tick-list. This turns an AI answer into actions.
- **Privacy:** images are never written to disk or S3. Shared links drop the original text and expire after 30 days. The app tells users never to share OTP/PIN.
- **Cost control:** API throttling, client-side image compression, Lambda arm64, on-demand DynamoDB and short log retention. The estimated cost of a single explanation is a fraction of a rupee.
- **Accessibility:** large touch targets, high contrast, Devanagari-friendly fonts, voice in and voice out, and right-to-left layout for Urdu.

## 6. Development process

1. **Problem discovery:** we listed the official papers our own families and neighbours bring to us to "read and explain". The same 5 types kept repeating: electricity bills, scholarship letters, bank/KYC letters, ration/welfare letters and scary "police" messages.
2. **Prompt and schema design:** we iterated on the system prompt against real-style samples (bill, scholarship, scam) until the output was simple, accurate and consistently structured.
3. **Backend:** a single Lambda with routing, input validation, size limits, defensive JSON parsing and friendly error messages. A local dev server and a **mock mode** let us build the UI offline.
4. **Frontend:** vanilla HTML/CSS/JS (no framework, ~30 KB) for fast loading on slow networks, with bilingual UI (English/Hindi) and 12 output languages.
5. **Infrastructure as code:** `template.yaml` (SAM), validated with `cfn-lint`, plus `deploy.sh` that builds, deploys, uploads the site and prints the live URL.
6. **Testing:** automated Playwright end-to-end test on a mobile viewport (upload sample → explanation → ask a question → shared link), and unit tests of the AI-output normaliser with malformed model responses.

## 7. Running it yourself

```
# in AWS CloudShell (region ap-south-1)
git clone {{REPO_URL}} && cd AWS
./deploy.sh          # prints the live URL
```
Local development without AWS: `MOCK_MODE=1 python3 tools/dev_server.py` → http://localhost:8080

## 8. What's next

WhatsApp bot channel (Amazon End User Messaging), an offline-capable PWA, Amazon Translate for more of the 22 scheduled languages, Amazon Bedrock Guardrails for an extra safety layer, an anonymous scam-trend dashboard (Amazon QuickSight) for cyber-cells, and pilots with CSC centres and college scholarship cells.
