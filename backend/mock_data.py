"""Canned responses used only when MOCK_MODE=1 (local development / offline demos).
In production every response comes from Amazon Bedrock."""
import copy

SAMPLES = {
    "electricity": {
        "en": {
            "doc_type": "utility_bill",
            "headline": 'Pay Rs. 2,340 by 12 Dec or power gets cut',
            "next_step": 'Pay Rs. 2,340 before 12 December using the official app, website or office.',
            "title": "Electricity disconnection notice",
            "issued_by": "Nagar Vidyut Vitaran Nigam Ltd., Sub-Division Pune East",
            "summary": "Your electricity bill of Rs. 2,340 for September and October is not paid. If you do not pay by 12 December 2026, the company can cut your power connection. Paying on time avoids an extra reconnection charge of Rs. 250.",
            "urgency": "high",
            "key_points": [
                "Unpaid amount: Rs. 2,340 (2 months).",
                "Last date to pay: 12 December 2026.",
                "After that, power can be disconnected without another notice.",
                "Reconnection will cost Rs. 250 extra.",
            ],
            "amounts": [{"label": "Pending bill", "value": "Rs. 2,340"}, {"label": "Reconnection charge (if cut)", "value": "Rs. 250"}],
            "deadlines": [{"label": "Pay electricity bill", "date": "2026-12-12", "text": "12/12/2026"}],
            "action_steps": [
                "Pay Rs. 2,340 before 12 December at the official counter, the company's app/website, or any UPI app using 'Pay bill' (not to a personal UPI ID).",
                "Keep the payment receipt or screenshot.",
                "If you already paid, visit the sub-division office with the receipt.",
                "If you cannot pay full amount, ask the office about paying in instalments.",
            ],
            "documents_needed": ["Consumer number: 170234998812", "Last bill or this notice", "Payment receipt (if already paid)"],
            "contact": "Sub-Division office, Pune East, or toll-free 1912 (electricity complaints).",
            "scam_risk": "low",
            "red_flags": [],
            "safety_advice": "Pay only through the official website, app, office or the 'Pay bill' option in UPI apps - never to a person's mobile number.",
            "glossary": [{"term": "Arrears", "meaning": "Old bill money that is still unpaid"}, {"term": "Disconnection", "meaning": "Cutting your electricity line"}],
            "original_language": "English",
            "original_text": "NOTICE OF DISCONNECTION u/s 56 of Electricity Act 2003. Consumer No. 170234998812. Arrears Rs. 2,340 (Sep-Oct 2026). Pay by 12/12/2026 failing which supply will be disconnected without further notice. Reconnection charges Rs. 250.",
        },
        "hi": {
            "doc_type": "utility_bill",
            "headline": '12 दिसंबर तक ₹2,340 भरें, वरना बिजली कटेगी',
            "next_step": '12 दिसंबर से पहले ₹2,340 सरकारी ऐप, वेबसाइट या दफ़्तर से भरें।',
            "title": "बिजली कनेक्शन काटने का नोटिस",
            "issued_by": "Nagar Vidyut Vitaran Nigam Ltd., Sub-Division Pune East",
            "summary": "आपका सितंबर और अक्टूबर का ₹2,340 का बिजली बिल जमा नहीं हुआ है। अगर आप 12 दिसंबर 2026 तक पैसे नहीं भरते, तो कंपनी आपकी बिजली काट सकती है। समय पर भरने से ₹250 का दोबारा जोड़ने का चार्ज नहीं लगेगा।",
            "urgency": "high",
            "key_points": [
                "बाकी रकम: ₹2,340 (2 महीने का बिल)।",
                "पैसे भरने की आखिरी तारीख: 12 दिसंबर 2026।",
                "उसके बाद बिना दूसरे नोटिस के बिजली काटी जा सकती है।",
                "बिजली दोबारा जुड़वाने पर ₹250 अलग से लगेंगे।",
            ],
            "amounts": [{"label": "बाकी बिल", "value": "Rs. 2,340"}, {"label": "दोबारा कनेक्शन चार्ज (अगर कटा)", "value": "Rs. 250"}],
            "deadlines": [{"label": "बिजली बिल भरें", "date": "2026-12-12", "text": "12/12/2026"}],
            "action_steps": [
                "12 दिसंबर से पहले ₹2,340 भरें - बिजली दफ़्तर के काउंटर पर, कंपनी की ऐप/वेबसाइट से, या UPI ऐप में 'बिल भरें' से (किसी के निजी नंबर पर नहीं)।",
                "पैसे भरने की रसीद या स्क्रीनशॉट संभाल कर रखें।",
                "अगर आप पहले ही भर चुके हैं, तो रसीद लेकर सब-डिवीज़न दफ़्तर जाएँ।",
                "अगर पूरा पैसा एक साथ नहीं दे सकते, तो दफ़्तर में किस्तों के बारे में पूछें।",
            ],
            "documents_needed": ["उपभोक्ता नंबर: 170234998812", "पिछला बिल या यह नोटिस", "भुगतान की रसीद (अगर भर दिया है)"],
            "contact": "सब-डिवीज़न दफ़्तर, पुणे ईस्ट, या टोल-फ्री 1912 (बिजली शिकायत)।",
            "scam_risk": "low",
            "red_flags": [],
            "safety_advice": "पैसे सिर्फ़ सरकारी वेबसाइट, ऐप, दफ़्तर या UPI ऐप के 'बिल भरें' विकल्प से ही भरें - किसी व्यक्ति के मोबाइल नंबर पर कभी नहीं।",
            "glossary": [{"term": "Arrears (बकाया)", "meaning": "पुराना बिल जो अभी तक नहीं भरा"}, {"term": "Disconnection", "meaning": "बिजली की लाइन काट देना"}],
            "original_language": "English",
            "original_text": "NOTICE OF DISCONNECTION u/s 56 of Electricity Act 2003. Consumer No. 170234998812. Arrears Rs. 2,340 (Sep-Oct 2026). Pay by 12/12/2026 failing which supply will be disconnected without further notice. Reconnection charges Rs. 250.",
        },
    },
    "scholarship": {
        "en": {
            "doc_type": "scholarship",
            "headline": 'Fix 2 things in your scholarship form by 15 Dec',
            "next_step": 'Get a new income certificate and link Aadhaar to your bank account.',
            "title": "Scholarship application sent back for correction",
            "issued_by": "Directorate of Social Welfare - Post-Matric Scholarship Cell",
            "summary": "Your scholarship form is NOT rejected - it has been sent back because two things need fixing. Your income certificate is too old, and your bank account is not linked with Aadhaar. Fix both and submit again by 15 December 2026, otherwise you may miss this year's scholarship.",
            "urgency": "high",
            "key_points": [
                "Form status: Returned for correction (not rejected).",
                "Problem 1: Income certificate is older than allowed (issued 2024).",
                "Problem 2: Bank account is not Aadhaar-seeded for direct payment (DBT).",
                "Re-submit on the portal by 15 December 2026.",
            ],
            "amounts": [{"label": "Scholarship amount (if approved)", "value": "Rs. 18,000 per year"}],
            "deadlines": [{"label": "Re-submit corrected scholarship form", "date": "2026-12-15", "text": "15.12.2026"}],
            "action_steps": [
                "Apply for a new income certificate at your Tehsil office or online on the state service portal / CSC centre.",
                "Go to your bank branch and ask them to 'seed' (link) your Aadhaar with your account for DBT. Ask for a confirmation slip.",
                "Log in to the scholarship portal, open your application, upload the new income certificate and update bank details.",
                "Click 'Final Submit' and download the acknowledgement.",
                "Show the acknowledgement to your college scholarship desk.",
            ],
            "documents_needed": ["New income certificate (2026-27)", "Aadhaar card", "Bank passbook", "Application ID: MH2026PMS0045821", "College fee receipt"],
            "contact": "Your college scholarship desk or the district Social Welfare office.",
            "scam_risk": "low",
            "red_flags": [],
            "safety_advice": "The scholarship portal never charges a fee to fix your form - do not pay any agent who promises 'fast approval'.",
            "glossary": [{"term": "Aadhaar seeding", "meaning": "Linking your Aadhaar number to your bank account so government money comes directly"}, {"term": "DBT", "meaning": "Direct Benefit Transfer - government sends money straight to your bank"}],
            "original_language": "English",
            "original_text": "Application ID MH2026PMS0045821 - Status: Returned for Correction. Remarks: (1) Income certificate validity expired (issued 2024). (2) Bank A/c not Aadhaar seeded (DBT). Re-submit on or before 15.12.2026 failing which application will be auto-rejected.",
        },
        "hi": {
            "doc_type": "scholarship",
            "headline": '15 दिसंबर तक छात्रवृत्ति फ़ॉर्म की 2 गलतियाँ ठीक करें',
            "next_step": 'नया आय प्रमाण पत्र बनवाएँ और बैंक खाते को आधार से जोड़ें।',
            "title": "छात्रवृत्ति फ़ॉर्म सुधार के लिए वापस भेजा गया",
            "issued_by": "Directorate of Social Welfare - Post-Matric Scholarship Cell",
            "summary": "आपका छात्रवृत्ति फ़ॉर्म रद्द नहीं हुआ है - इसे दो गलतियाँ ठीक करने के लिए वापस भेजा गया है। आपका आय प्रमाण पत्र पुराना है, और आपका बैंक खाता आधार से जुड़ा नहीं है। दोनों ठीक करके 15 दिसंबर 2026 तक दोबारा जमा करें, नहीं तो इस साल की छात्रवृत्ति छूट सकती है।",
            "urgency": "high",
            "key_points": [
                "फ़ॉर्म की स्थिति: सुधार के लिए वापस (रद्द नहीं)।",
                "समस्या 1: आय प्रमाण पत्र पुराना है (2024 का)।",
                "समस्या 2: बैंक खाता सीधे पैसे (DBT) के लिए आधार से जुड़ा नहीं है।",
                "15 दिसंबर 2026 तक पोर्टल पर दोबारा जमा करें।",
            ],
            "amounts": [{"label": "छात्रवृत्ति रकम (मंज़ूर होने पर)", "value": "Rs. 18,000 per year"}],
            "deadlines": [{"label": "सुधरा हुआ छात्रवृत्ति फ़ॉर्म दोबारा जमा करें", "date": "2026-12-15", "text": "15.12.2026"}],
            "action_steps": [
                "तहसील दफ़्तर या CSC सेंटर / राज्य सेवा पोर्टल से नया आय प्रमाण पत्र बनवाएँ।",
                "अपने बैंक जाएँ और कहें कि DBT के लिए आपका आधार खाते से 'सीड' (जोड़) दें। पुष्टि की पर्ची ज़रूर लें।",
                "छात्रवृत्ति पोर्टल पर लॉग-इन करें, नया आय प्रमाण पत्र अपलोड करें और बैंक जानकारी अपडेट करें।",
                "'Final Submit' दबाएँ और रसीद (acknowledgement) डाउनलोड करें।",
                "यह रसीद अपने कॉलेज की छात्रवृत्ति डेस्क पर दिखाएँ।",
            ],
            "documents_needed": ["नया आय प्रमाण पत्र (2026-27)", "आधार कार्ड", "बैंक पासबुक", "आवेदन नंबर: MH2026PMS0045821", "कॉलेज फ़ीस की रसीद"],
            "contact": "आपके कॉलेज की छात्रवृत्ति डेस्क या ज़िला समाज कल्याण कार्यालय।",
            "scam_risk": "low",
            "red_flags": [],
            "safety_advice": "फ़ॉर्म सुधारने के लिए पोर्टल कोई फ़ीस नहीं लेता - 'जल्दी मंज़ूरी' का वादा करने वाले किसी एजेंट को पैसे न दें।",
            "glossary": [{"term": "आधार सीडिंग", "meaning": "बैंक खाते को आधार से जोड़ना ताकि सरकारी पैसा सीधे आए"}, {"term": "DBT", "meaning": "सरकार सीधे आपके बैंक खाते में पैसा भेजती है"}],
            "original_language": "English",
            "original_text": "Application ID MH2026PMS0045821 - Status: Returned for Correction. Remarks: (1) Income certificate validity expired (issued 2024). (2) Bank A/c not Aadhaar seeded (DBT). Re-submit on or before 15.12.2026 failing which application will be auto-rejected.",
        },
    },
    "scam": {
        "en": {
            "doc_type": "legal_police",
            "headline": 'This is a SCAM - do not pay',
            "next_step": 'Do not pay or call. Report it on 1930 or cybercrime.gov.in.',
            "title": "Fake 'Cyber Crime' arrest notice - likely a SCAM",
            "issued_by": "Claims to be 'Central Cyber Crime Investigation Bureau, Mumbai'",
            "summary": "This paper says your Aadhaar is linked to money laundering and asks you to pay Rs. 49,999 to a UPI ID to avoid 'digital arrest'. This is a very common scam. Real police never arrest anyone on a video call and never ask for money to close a case. Do not pay and do not call the number.",
            "urgency": "high",
            "key_points": [
                "It threatens 'digital arrest' within 2 hours - police do not work this way.",
                "It asks for money to a personal UPI ID - government never does this.",
                "Contact is only a WhatsApp number, no official office address or phone.",
                "Report it on 1930 or cybercrime.gov.in.",
            ],
            "amounts": [{"label": "Money demanded (do NOT pay)", "value": "Rs. 49,999"}],
            "deadlines": [],
            "action_steps": [
                "Do not pay any money and do not share OTP, PIN or Aadhaar photos.",
                "Do not join any video call with people claiming to be police/CBI.",
                "Call the National Cyber Crime Helpline 1930 or report at cybercrime.gov.in.",
                "Block the number and tell your family - scammers target elderly people.",
                "If you already paid, call 1930 immediately - quick reporting can freeze the money.",
            ],
            "documents_needed": ["Screenshot of this message/notice", "The phone number and UPI ID used by the scammer"],
            "contact": "National Cyber Crime Helpline: 1930, or www.cybercrime.gov.in. You can also visit your nearest police station.",
            "scam_risk": "high",
            "red_flags": [
                "'Digital arrest' does not exist in Indian law.",
                "Payment demanded to a personal UPI ID (verify.case@ybl).",
                "Extreme urgency: 'within 2 hours'.",
                "Only a WhatsApp number given for contact.",
                "Spelling mistakes and an agency name that does not exist.",
            ],
            "safety_advice": "When anyone threatens you and asks for money in a hurry, stop, hang up, and talk to a family member or call 1930.",
            "glossary": [{"term": "Money laundering", "meaning": "Hiding illegal money - scammers use this scary word to frighten you"}],
            "original_language": "English",
            "original_text": "CENTRAL CYBER CRIME INVESTIGATION BUREAU. Your Aadhar is linked with Money Laundring case no. CC/2026/7781. You are under DIGITAL ARREST. To verify innocence deposit Rs 49,999 to UPI verify.case@ybl within 2 hours. Contact Inspector on WhatsApp +91 9XXXXXXXXX. Do not inform anyone.",
        },
        "hi": {
            "doc_type": "legal_police",
            "headline": 'यह धोखा (SCAM) है - पैसे न भेजें',
            "next_step": 'पैसे न भेजें, फ़ोन न करें। 1930 या cybercrime.gov.in पर शिकायत करें।',
            "title": "नकली 'साइबर क्राइम' गिरफ़्तारी नोटिस - यह धोखा (SCAM) है",
            "issued_by": "खुद को 'Central Cyber Crime Investigation Bureau, Mumbai' बताता है",
            "summary": "इस कागज़ में लिखा है कि आपका आधार मनी लॉन्ड्रिंग से जुड़ा है और 'डिजिटल अरेस्ट' से बचने के लिए ₹49,999 एक UPI ID पर भेजें। यह बहुत आम धोखा है। असली पुलिस कभी वीडियो कॉल पर गिरफ़्तार नहीं करती और केस बंद करने के लिए पैसे नहीं माँगती। पैसे न भेजें और उस नंबर पर फ़ोन न करें।",
            "urgency": "high",
            "key_points": [
                "2 घंटे में 'डिजिटल अरेस्ट' की धमकी - पुलिस ऐसे काम नहीं करती।",
                "निजी UPI ID पर पैसे माँगे गए हैं - सरकार ऐसा कभी नहीं करती।",
                "संपर्क सिर्फ़ WhatsApp नंबर है, कोई सरकारी पता या फ़ोन नहीं।",
                "1930 पर या cybercrime.gov.in पर शिकायत करें।",
            ],
            "amounts": [{"label": "माँगी गई रकम (बिल्कुल न दें)", "value": "Rs. 49,999"}],
            "deadlines": [],
            "action_steps": [
                "कोई पैसा न भेजें और OTP, PIN या आधार की फ़ोटो किसी को न दें।",
                "पुलिस/CBI बनकर आने वाले किसी भी वीडियो कॉल में न जुड़ें।",
                "राष्ट्रीय साइबर क्राइम हेल्पलाइन 1930 पर कॉल करें या cybercrime.gov.in पर शिकायत करें।",
                "नंबर ब्लॉक करें और परिवार को बताएँ - धोखेबाज़ बुज़ुर्गों को निशाना बनाते हैं।",
                "अगर पैसे भेज चुके हैं, तो तुरंत 1930 पर कॉल करें - जल्दी शिकायत से पैसा रोका जा सकता है।",
            ],
            "documents_needed": ["इस मैसेज/नोटिस का स्क्रीनशॉट", "धोखेबाज़ का फ़ोन नंबर और UPI ID"],
            "contact": "राष्ट्रीय साइबर क्राइम हेल्पलाइन: 1930, या www.cybercrime.gov.in। आप नज़दीकी पुलिस थाने भी जा सकते हैं।",
            "scam_risk": "high",
            "red_flags": [
                "भारतीय कानून में 'डिजिटल अरेस्ट' जैसी कोई चीज़ नहीं है।",
                "निजी UPI ID (verify.case@ybl) पर पैसे माँगे गए।",
                "बहुत ज़्यादा जल्दबाज़ी: '2 घंटे के अंदर'।",
                "संपर्क के लिए सिर्फ़ WhatsApp नंबर।",
                "स्पेलिंग की गलतियाँ और ऐसी एजेंसी का नाम जो है ही नहीं।",
            ],
            "safety_advice": "जब कोई डराकर जल्दी पैसे माँगे, तो रुकें, फ़ोन काटें, और परिवार से बात करें या 1930 पर कॉल करें।",
            "glossary": [{"term": "मनी लॉन्ड्रिंग", "meaning": "गैर-कानूनी पैसा छिपाना - धोखेबाज़ डराने के लिए यह शब्द इस्तेमाल करते हैं"}],
            "original_language": "English",
            "original_text": "CENTRAL CYBER CRIME INVESTIGATION BUREAU. Your Aadhar is linked with Money Laundring case no. CC/2026/7781. You are under DIGITAL ARREST. To verify innocence deposit Rs 49,999 to UPI verify.case@ybl within 2 hours. Contact Inspector on WhatsApp +91 9XXXXXXXXX. Do not inform anyone.",
        },
    },
}

ANSWERS = {
    "en": "Based on this paper: you can pay at the official office counter, on the company's app or website, or through the 'Pay bill' option in any UPI app. Keep the receipt safe. If you are unsure, visit the office mentioned in the paper.",
    "hi": "इस कागज़ के अनुसार: आप सरकारी दफ़्तर के काउंटर पर, कंपनी की ऐप या वेबसाइट से, या किसी भी UPI ऐप के 'बिल भरें' विकल्प से भुगतान कर सकते हैं। रसीद संभाल कर रखें। अगर कोई शक हो, तो कागज़ में लिखे दफ़्तर में जाएँ।",
}


def mock_explain(sample, lang):
    doc = SAMPLES.get(sample) or SAMPLES["electricity"]
    result = copy.deepcopy(doc.get(lang) or doc["hi" if lang != "en" else "en"])
    result["language"] = lang
    return result


def mock_ask(question, lang):
    return ANSWERS.get(lang, ANSWERS["hi"])


def mock_draft(kind, doc, me, lang):
    name = me.get("name") or "[Your full name]"
    addr = me.get("address") or "[Your address]"
    phone = me.get("phone") or "[Mobile number]"
    issuer = doc.get("issued_by") or "[Office name]"
    if kind == "scam_report":
        return f"""{addr}
Date: [Date]

To,
The Officer In-charge, Cyber Crime Cell / National Cyber Crime Reporting Portal

Subject: Complaint about a fraud "digital arrest" notice demanding Rs. 49,999

Respected Sir/Madam,

I received a notice claiming to be from "Central Cyber Crime Investigation Bureau, Mumbai" (Case No. CC/2026/7781). It says I am under "digital arrest" and demands Rs. 49,999 to UPI ID verify.case@ybl within 2 hours. It gives only a WhatsApp number for contact and tells me not to inform my family or the police.

I believe this is a fraud attempt. I have not paid any money and have not shared any OTP or bank details. I request you to take action against the persons using the above UPI ID and phone number, and to block them.

A screenshot of the notice is attached.

Yours faithfully,
{name}
Mobile: {phone}"""
    return f"""{addr}
Date: [Date]

To,
The Assistant Engineer,
{issuer}

Subject: Request for time to pay electricity dues - Consumer No. 170234998812

Respected Sir/Madam,

I have received your notice dated 25/11/2026 regarding arrears of Rs. 2,340 for September-October 2026, payable by 12/12/2026.

Due to a temporary financial difficulty, I am unable to pay the full amount at once. I kindly request you to allow me to pay in two instalments, the first of Rs. 1,170 by 12/12/2026 and the second by 12/01/2027, and not to disconnect my supply in the meantime.

I will keep all payment receipts and am ready to visit the office if required.

Thanking you,
Yours faithfully,
{name}
Mobile: {phone}"""
