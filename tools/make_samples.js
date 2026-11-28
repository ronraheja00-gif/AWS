// Renders the three fictional sample documents used by the "Try a sample" buttons.
const { chromium } = require("playwright");
const path = require("path");
const paper = (body) => `<html><body style="margin:0;background:#cfc6b4;padding:28px;font-family:'Times New Roman',serif">
<div style="background:#fffef8;width:700px;padding:42px 48px;box-shadow:0 6px 18px rgba(0,0,0,.35);transform:rotate(-0.8deg);color:#111;font-size:17px;line-height:1.45">${body}</div></body></html>`;
const docs = {
  electricity: paper(`
    <div style="text-align:center;border-bottom:3px double #000;padding-bottom:8px">
      <div style="font-size:24px;font-weight:bold">NAGAR VIDYUT VITARAN NIGAM LTD.</div>
      <div>Sub-Division: Pune East &nbsp;|&nbsp; CIN U40109MH2005SGC000000</div></div>
    <p style="text-align:right">Ref: NVVN/PE/DN/2026/4471<br>Date: 25/11/2026</p>
    <p style="text-align:center;font-weight:bold;text-decoration:underline;font-size:19px">NOTICE OF DISCONNECTION<br>u/s 56 of the Electricity Act, 2003</p>
    <p>To,<br>Shri Ramesh Kale<br>Flat 12, Shivneri Chawl, Hadapsar, Pune 411028</p>
    <p>Consumer No.: <b>170234998812</b> &nbsp;&nbsp; Tariff: LT-I Residential</p>
    <p>It is observed that arrears amounting to <b>Rs. 2,340/-</b> (Rupees Two Thousand Three Hundred Forty only) towards electricity charges for the billing months Sep-2026 and Oct-2026 are outstanding against the above consumer number.</p>
    <p>You are hereby informed to clear the arrears on or before <b>12/12/2026</b>, failing which the supply will be disconnected without further notice as per provisions of Sec. 56(1). Reconnection charges of <b>Rs. 250/-</b> shall be levied in addition to the arrears.</p>
    <p>Payment may be made at the sub-divisional collection centre or through the official website / mobile app of the Nigam. Kindly ignore if already paid.</p>
    <p style="margin-top:36px;text-align:right">Sd/-<br>Assistant Engineer<br>Sub-Division Pune East</p>
    <p style="font-size:13px;color:#444;border-top:1px solid #999;padding-top:6px">Toll free complaints: 1912 &nbsp;&nbsp; SAMPLE DOCUMENT - FICTIONAL - FOR DEMONSTRATION ONLY</p>`),
  scholarship: paper(`
    <div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px">
      <div style="font-size:21px;font-weight:bold">DIRECTORATE OF SOCIAL WELFARE</div>
      <div style="font-size:17px">Post-Matric Scholarship Cell</div></div>
    <p style="text-align:right">Date: 22.11.2026</p>
    <p><b>Subject:</b> Status of Post-Matric Scholarship application for A.Y. 2026-27</p>
    <table style="border-collapse:collapse;width:100%;font-size:16px" border="1" cellpadding="6">
      <tr><td>Application ID</td><td><b>MH2026PMS0045821</b></td></tr>
      <tr><td>Applicant</td><td>Kum. Pooja Sunil Jadhav</td></tr>
      <tr><td>Course / Institute</td><td>B.Sc. (II Yr), Shri Shivaji College</td></tr>
      <tr><td>Eligible Amount</td><td>Rs. 18,000 per annum</td></tr>
      <tr><td>Status</td><td><b>RETURNED FOR CORRECTION</b></td></tr></table>
    <p><b>Remarks by verifying officer:</b><br>
    (1) Income certificate validity expired (certificate issued for F.Y. 2024-25). Upload income certificate of current year.<br>
    (2) Bank A/c not Aadhaar seeded for DBT. Applicant to ensure Aadhaar seeding with bank and NPCI mapper.</p>
    <p>The applicant is directed to rectify the deficiencies and re-submit the application on the portal on or before <b>15.12.2026</b>, failing which the application will be auto-rejected.</p>
    <p style="margin-top:30px;text-align:right">Scholarship Verifying Officer</p>
    <p style="font-size:13px;color:#444;border-top:1px solid #999;padding-top:6px">SAMPLE DOCUMENT - FICTIONAL - FOR DEMONSTRATION ONLY</p>`),
  scam: paper(`
    <div style="text-align:center;color:#a00"><div style="font-size:23px;font-weight:bold">CENTRAL CYBER CRIME INVESTIGATION BUREAU</div>
      <div>Mumbai Head Quater &nbsp;|&nbsp; Goverment of India</div></div>
    <p style="text-align:center;font-weight:bold;font-size:22px;color:#a00;border:3px solid #a00;padding:6px">URGENT : DIGITAL ARREST WARRANT</p>
    <p>Case No.: CC/2026/7781 &nbsp;&nbsp; Date: 27-11-2026</p>
    <p>Dear Citizen,<br>Your Aadhar number is found linked with <b>Money Laundring</b> and illegal parcel case. A FIR has been registered against you. You are under <b>DIGITAL ARREST</b> from now and you must stay on video call with the investigating officer.</p>
    <p>To verify your innocence you must deposit security amount of <b>Rs 49,999/-</b> to the RBI verification account UPI ID: <b>verify.case@ybl</b> within <b>2 HOURS</b>. Amount will be refunded after investigation.</p>
    <p>Contact Inspector Vikram Rathod on WhatsApp only: <b>+91 98XXX XXX21</b></p>
    <p style="font-weight:bold">Do not inform any family member or local police, otherwise immediate physical arrest will be done.</p>
    <p style="margin-top:20px">(Seal) &nbsp; Sd/- Deputy Commisioner</p>
    <p style="font-size:13px;color:#444;border-top:1px solid #999;padding-top:6px">SAMPLE OF A SCAM - FICTIONAL - FOR DEMONSTRATION ONLY</p>`),
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 860, height: 1000 }, deviceScaleFactor: 1.3 });
  for (const [k, html] of Object.entries(docs)) {
    await p.setContent(html);
    const out = path.join(process.argv[2], k + ".jpg");
    await p.screenshot({ path: out, type: "jpeg", quality: 82, fullPage: true });
    console.log("wrote", out);
  }
  await b.close();
})();
