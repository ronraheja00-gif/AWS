# Kagaz Saathi (कागज़ साथी)

**Snap any official paper. Understand it in your own language. Know what to do next, and don't get scammed.**

Built for the *Campus to Cloud Hackathon sponsored by AWS* (Techfest 2026-27, IIT Bombay).

**USPs:** ① **Write my reply**: one tap drafts the formal letter you need (instalments, already paid, correction, scam complaint). ② **Scam X-ray**: every link, number and UPI ID is highlighted as official, verify-first or suspicious, with the reason.

Kagaz Saathi is a mobile web app. Take a photo of an electricity notice, scholarship letter, bank/KYC letter, government or "police" notice. In seconds you get:

- a simple explanation in **12 Indian languages**, **read aloud** (Amazon Polly)
- **deadlines** with countdowns and one-tap **calendar reminders**
- money owed or due, **step-by-step actions** and a **documents checklist**
- a **scam check** (digital-arrest, fake KYC and fake disconnection notices) with a one-tap call to **1930**
- **voice follow-up questions** and **WhatsApp sharing** with family
- **My papers** history with upcoming deadlines (stored only on the device), one-tap language switch, Save as PDF, Copy and large-text mode
- drag-and-drop / Ctrl+V paste on desktop, camera capture on mobile

**Live:** https://dq7yka1tc1ogl.cloudfront.net

| Home | Explanation (Hindi) | Scam warning |
|---|---|---|
| ![](deliverables/screenshots/1-home.png) | ![](deliverables/screenshots/2-electricity-hindi.png) | ![](deliverables/screenshots/3-scam-hindi.png) |

![Desktop](deliverables/screenshots/desktop-scam.png)

## Architecture

![Architecture](deliverables/Architecture_Diagram.png)

CloudFront → S3 (web app) + API Gateway → Lambda → **Amazon Bedrock (Amazon Nova Pro, multimodal)**, **Amazon Polly**, **DynamoDB**. Everything is serverless, on the Free Tier, and defined in [`template.yaml`](template.yaml) (AWS SAM).

```
backend/app.py         Lambda: /api/explain /api/ask /api/draft /api/speak /api/share /api/stats
frontend/features.js   Scam X-ray engine, live demo, typewriter, reveal animations
backend/mock_data.py   canned answers for offline mock mode
frontend/              static web app (no build step)
template.yaml          all AWS infrastructure (SAM/CloudFormation)
deploy.sh              one-command deploy
tests/                 backend unit tests
tools/                 local dev server, screenshot/E2E script, sample-document generator
docs/                  Idea Brief, Build Summary, Demo Video Script (sources)
deliverables/          PDFs, architecture diagram, screenshots for submission
```

## Deploy (about 10 minutes, nothing to install)

1. Sign in to the AWS Console and switch the region to **Asia Pacific (Mumbai) ap-south-1**.
2. *(Recommended)* **Billing → Budgets → Create budget → Zero spend budget** so you get an email if anything ever costs money.
3. Check that Bedrock works from your account. Open **CloudShell** (the `>_` icon in the top bar) and run:
   ```bash
   aws bedrock-runtime converse --region us-east-1 --model-id amazon.nova-lite-v1:0 --messages '[{"role":"user","content":[{"text":"Say namaste"}]}]' --query 'output.message.content[0].text'
   ```
   If it prints a reply, you're good. If you get *AccessDenied / model access*, open **Amazon Bedrock → Model access** in **us-east-1**, enable **Amazon Nova Pro** and **Amazon Nova Lite**, and retry.
4. In the same CloudShell:
   ```bash
   git clone https://github.com/ronraheja00-gif/AWS.git kagaz-saathi
   cd kagaz-saathi && chmod +x deploy.sh && ./deploy.sh
   ```
5. It prints `Live prototype URL: https://xxxx.cloudfront.net`. Wait 3-5 minutes for CloudFront, open it on your phone and tap a sample.

To update the live site after a code change, open CloudShell and run `cd kagaz-saathi && git pull && ./deploy.sh`. To delete everything: `sam delete --stack-name kagaz-saathi --region ap-south-1` (empty the S3 bucket first).

## Run locally

```bash
MOCK_MODE=1 python3 tools/dev_server.py     # offline, canned answers -> http://localhost:8080
python3 tools/dev_server.py                 # real Bedrock + Polly with your AWS credentials (pip install boto3)
python3 tests/test_app.py                   # unit tests
```

## Privacy and safety

- Document photos are processed in memory and **never stored**.
- Share links keep only the explanation (not the original text) and **expire after 30 days** (DynamoDB TTL).
- Only anonymous counters (document type, language) are kept.
- The AI is instructed never to invent facts and always to point to the official office or the 1930 helpline. The app gives guidance, not legal advice.
