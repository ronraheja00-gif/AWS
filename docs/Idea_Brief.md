# Kagaz Saathi (कागज़ साथी)
### Snap any official paper. Understand it in your own language. Know what to do next, and don't get scammed.

**Campus to Cloud Hackathon sponsored by AWS · Techfest 2026-27**

**Live prototype:** {{LIVE_URL}}  ·  **Code:** {{REPO_URL}}

---

## 1. The problem

Every Indian household regularly receives official paper: electricity disconnection notices, scholarship decisions, bank/KYC letters, ration-card and pension letters, property-tax demands, court and police notices. These papers decide whether the lights stay on, whether a student gets their scholarship, and whether a family keeps its benefits.

But they are written in **dense legal-administrative English or formal Hindi**, full of section numbers, abbreviations ("arrears", "DBT", "Aadhaar seeding", "u/s 56") and hidden deadlines.

- Only about **1 in 10 Indians speak English** at all (Census 2011), yet most notices, bank letters and portal messages are in English.
- About **1 in 4 Indians aged 7+ cannot read or write** (NSO 2017-18, literacy 77.7%). For them, *any* written notice is a barrier.
- People who *can* read still get stuck: the question is never "what does this word mean". It is **"What does this mean for me, by when, and what exactly do I do?"**

What happens today: people queue at the office, pay an agent or "cyber-café wala" to read it, ask a relative in another city over the phone, or simply ignore it. They miss deadlines and lose money, power connections and scholarships.

**And criminals exploit exactly this confusion.** Fake "police/CBI digital-arrest" notices, fake electricity-disconnection SMSes and fake KYC letters look official and work because people cannot judge them.

| The scale, from Government of India data given to Parliament | |
|---|---|
| Lost by Indian citizens to cyber fraud in **2024** | **₹22,845 crore**, up ~206% from ₹7,465 crore in 2023 |
| Cyber financial-fraud incidents reported in 2024 (NCRP + CFCFRMS) | **36.37 lakh** |
| "Digital arrest" scam cases in 2024 | **1,23,672**, with ~₹1,935 crore lost |

The Prime Minister warned the nation about "digital arrest" scams in *Mann Ki Baat* (October 2024). Most of these frauds begin with exactly what Kagaz Saathi reads: an official-looking notice, letter or message that the victim cannot verify.

## 2. Who it is for

| User | Their everyday paper |
|---|---|
| Daily-wage workers, farmers, domestic workers | Electricity/water bills, ration card, PM-KISAN / welfare letters, land records |
| Elderly citizens and pensioners | Bank/KYC letters, pension life-certificate notices, and the most-targeted group for scams |
| Students (often first-generation learners) | Scholarship "returned for correction" letters, fee and hostel notices, exam board circulars |
| Migrant workers | Letters in a language that isn't theirs (a Tamil worker in Pune receiving a Marathi notice) |
| Their family members | Receive the explanation on WhatsApp and can help from far away |

## 3. The solution

**Kagaz Saathi** is a mobile web app (no install, works on any cheap Android phone browser). You take a photo of the paper, or upload a PDF or paste an SMS, and choose one of **12 Indian languages**. In a few seconds you get:

1. **A 2-4 sentence explanation in simple words**, written like a kind, educated neighbour would explain it.
2. **🔊 Listen**: the explanation read aloud (Amazon Polly neural Hindi/Indian-English voice; device voice for other languages), so people who cannot read are included too.
3. **⏰ Deadlines with a countdown** ("15 days left"), plus a one-tap **calendar reminder**.
4. **💰 Money**: what is owed, penalties, or what you will receive.
5. **✅ Step-by-step actions**, plus a **📁 checklist of documents** to carry, so the first trip to the office is the only trip.
6. **⚠️ Scam check**: red-flag detection (personal UPI IDs, "digital arrest", WhatsApp-only contact, 2-hour deadlines, spelling mistakes), with a big red warning and a one-tap call to **1930**.
7. **💬 Ask follow-up questions** by typing or *speaking* ("Can I pay in instalments?").
8. **🟢 Share on WhatsApp**: sends the simplified explanation and a link to a son, daughter or neighbour who can help.
9. **📖 Difficult words** explained (e.g. *Aadhaar seeding* = linking Aadhaar to the bank so government money comes directly).
10. **🗂️ My papers**: every explained paper is saved on the phone with an "upcoming deadlines" list. Nothing is stored on our servers.
11. **One-tap language switch, Save as PDF, Copy and Large-text mode**, for the elderly and for sharing with offices.

Every answer opens with a **verdict** (Looks genuine / Be careful / Likely a scam), a one-line **headline** and a single **"Do this next"** action, so the essentials take five seconds to read.

<table style="border:0"><tr>
<td style="border:0;background:#fff"><img src="../deliverables/screenshots/2-electricity-hindi.png" style="width:100%"><br><small>Electricity notice explained in Hindi</small></td>
<td style="border:0;background:#fff"><img src="../deliverables/screenshots/3-scam-hindi.png" style="width:100%"><br><small>Fake "digital arrest" notice caught</small></td>
<td style="border:0;background:#fff"><img src="../deliverables/screenshots/4-scholarship-english.png" style="width:100%"><br><small>Scholarship letter: what to fix, by when</small></td>
</tr></table>

**Privacy by design:** the photo is processed once and **never stored**. Only an anonymous counter (document type and language) is kept. Shared links store only the explanation, not the original document, and expire after 30 days. The app never asks for an OTP, PIN or password, and tells users not to share them.

## 4. Our USPs: what nobody else does

**① "Write my reply": understanding is only half the problem.** After reading a notice, people still have to *respond*: ask for instalments, dispute a bill they already paid, request a correction, or file a cyber-fraud complaint. Today they pay an agent or a cyber-café to write that letter. Kagaz Saathi drafts it in **one tap**, in the user's language. It uses the reference numbers, dates and amounts from their own paper, leaves clear blanks for anything missing, and is editable, printable and shareable on WhatsApp or e-mail. **No translator or chatbot goes from "photo of a notice" to "letter ready to submit".**

**② Scam X-ray: show the evidence, not just a verdict.** Every link, phone number, UPI ID, e-mail and amount in the paper is highlighted. Official ones (.gov.in / .nic.in domains, 1930, 1912 and other helplines) are marked green. Unknown ones are marked "verify first". Look-alike websites, personal UPI IDs, WhatsApp-only numbers and pressure phrases ("digital arrest", "within 2 hours") are marked red. Tap any highlight to see *why*. The check runs instantly on the phone and teaches people to spot the next scam themselves.

**③ Built for Bharat, not adapted for it:** voice in and out, 12 languages, family sharing on WhatsApp, a "do this next" line instead of paragraphs, and a step checklist with progress plus a live deadline countdown.

| | Translation apps | Agent / cyber café | **Kagaz Saathi** |
|---|---|---|---|
| Explains what it means *for you* | — | ✓ | **✓** |
| Next step, deadline & reminder | — | Sometimes | **✓** |
| Scam X-ray | — | — | **✓** |
| Writes your reply letter | — | Paid | **✓ Free** |
| 12 Indian languages, by voice | Partly | — | **✓** |
| Private, 24×7, no queue | ✓ | — | **✓** |

## 5. How it works

Phone browser → **Amazon CloudFront** (one HTTPS URL, India edges) → **S3** (web app) and **API Gateway → AWS Lambda** → **Amazon Bedrock (Amazon Nova Pro, multimodal)**. One model call reads the photo, transcribes it, understands it, translates it into the chosen language, extracts structured dates/amounts/steps and runs the scam check. **Amazon Polly** speaks it. **DynamoDB** stores share links and impact counters. The whole system is serverless, so it costs ~₹0 when idle and scales automatically. *(Details in the Build Summary.)*

## 6. Impact: why it matters

- **Saves lakhs of trips, deadlines and rupees.** A missed electricity deadline means disconnection plus reconnection charges. A missed scholarship correction can mean losing ₹10,000-₹50,000 for the year. Kagaz Saathi turns "I'll get someone to read it next week" into "I know what to do, today".
- **Stops fraud before money moves.** The moment of greatest risk is when a frightened person is looking at a scary "official" paper. That is exactly when Kagaz Saathi tells them "**STOP - this is a scam, call 1930**".
- **Inclusion for those excluded by text.** Voice output, 12 languages and voice questions put the 1-in-4 who cannot read, and the 9-in-10 who do not speak English, on equal footing with the system.
- **Restores dignity and independence.** No more paying an agent ₹50-₹100 or waiting for a relative to read your own letter.
- **Measurable:** the app counts documents explained by type and language (anonymously), and we will track scam warnings shown, deadlines saved to calendars and WhatsApp shares as impact metrics.

## 7. What makes it new

- Not a translator and not a chatbot. It is an **action engine for official paper**: structured deadlines, money, steps, checklists, reminders and fraud checks, from a single photo.
- **Scam detection built into everyday document reading**, the place where people actually meet the fraud.
- **Family-in-the-loop via WhatsApp**, matching how help really works in Indian households.
- **Voice-first and language-first**: 12 Indian languages including Urdu (right-to-left), with no app install.

## 8. Roadmap

1. **WhatsApp bot** (forward a photo to a number, get the explanation back), for users who never open a browser.
2. **Offline-tolerant PWA** and an ultra-low-bandwidth mode for 2G areas.
3. **Partnerships with CSC / Seva Kendras, NGOs and college scholarship cells**, so operators can serve 5x more people per day.
4. **Verified-source check**: match notice formats and helpline numbers against official directories to strengthen scam detection.
5. **Anonymous scam-trend dashboard** for cyber-cells: which fake notices are spreading, and where.

*Kagaz Saathi gives guidance, not legal advice. It always points users to the official issuing office and the 1930 helpline.*

**Sources:** Ministry of Home Affairs replies in the Lok Sabha (2025) on cyber-fraud losses and digital-arrest cases, as reported by [Scroll](https://scroll.in/latest/1084796/indians-lost-rs-22845-crore-to-cyber-fraud-in-2024-a-206-rise-from-previous-year-centre), [YourStory](https://yourstory.com/2025/07/citizens-lost-over-rs-22845-cr-to-cyber-criminals-in-2024) and [Inc42](https://inc42.com/buzz/indians-lost-inr-1935-cr-to-digital-arrest-scams-in-2024-govt); Census of India 2011 (C-17 bilingualism/trilingualism tables: ~10.6% English speakers); NSO, *Household Social Consumption: Education*, NSS 75th round 2017-18 (literacy 77.7%, age 7+); Mann Ki Baat, 27 October 2024 (digital-arrest warning); National Cyber Crime Reporting Portal (cybercrime.gov.in) and helpline 1930.
