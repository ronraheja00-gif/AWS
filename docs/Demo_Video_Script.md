# Kagaz Saathi: Demo Video Script

**Final video:** `Kagaz_Saathi_Demo_Video.mp4`: 1920×1080, 2:18, narrated. Recorded on the redesigned web app.
**Live prototype:** {{LIVE_URL}}

| Scene | Narration |
|---|---|
| Hook: three real-looking notices | Every month, millions of Indian families receive official papers. Electricity notices. Scholarship decisions. Bank letters. Even police notices. Most are written in difficult, official English, and only about one in ten Indians speaks English. |
| Problem, with MHA cyber-fraud data | So people pay an agent to read their own letters. They miss deadlines, lose scholarships, and get their power cut. And criminals exploit the confusion. In twenty twenty four alone, Indians lost over twenty two thousand crore rupees to cyber fraud, including more than one lakh digital arrest scams. |
| Who it is for, home page, impact band, live jargon demo | Meet Kaagaz Saathi, built for daily wage workers, farmers, elderly parents and first generation students. Just open the link. No app, no login. It turns legal jargon into plain words, in twelve Indian languages. |
| Electricity notice: verdict, headline, do this next, countdown, checklist | Add a photo of the paper. In seconds, you get a verdict, a one line headline, and the one thing to do next. The deadline, with a live countdown. The amount. And the steps, as a checklist you can tick off. |
| USP 1: Write my reply (letter drafted in one tap) | And here is what makes Kaagaz Saathi different. Understanding a notice is only half the problem. You still have to respond. With one tap, Kaagaz Saathi writes the formal letter for you. Asking for instalments, disputing a bill you already paid, or requesting a correction, with your own reference numbers, ready to print or share. |
| USP 2: Scam X-ray on a fake police notice, call 1930, complaint letter | Now, a scary police notice. Kaagaz Saathi immediately says: likely a scam. And Scam X-ray shows the evidence. Every link, phone number and UPI ID is checked. Official ones in green, suspicious ones in red. Tap any of them to see why. One tap calls nineteen thirty, the national cyber fraud helpline. Another writes your police complaint. |
| Switch to Hindi, listen, ask by voice, WhatsApp | Prefer Hindi? Switch the language, and the whole explanation changes. Listen to it, ask questions by voice, and share it with family on WhatsApp. |
| AWS architecture | Kaagaz Saathi is fully serverless on A W S. CloudFront and S3 serve the app. API Gateway and Lambda run the logic. Amazon Bedrock, with Amazon Nova, reads the photo, explains it, checks it for fraud, and drafts your reply. Amazon Polly gives it a natural Indian voice. DynamoDB stores share links that expire automatically. And your photo is never stored. |
| Close | Kaagaz Saathi. More than a translator. Cheaper than an agent. So nobody misses a deadline, loses a benefit, or falls for a scam again. |
| Tagline | हर कागज़, आपकी भाषा में। |

**Demo Day (3-minute live demo) tip:** follow the same order live on the AWS URL. Start with a real paper from someone in your family, then the scam notice with Scam X-ray, then "Write my reply". Keep 20 seconds for the AWS architecture.
