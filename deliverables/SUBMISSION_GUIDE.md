# Kagaz Saathi: submission guide (deadline 30 Nov 2026, 11:59 PM IST)

## A. Before you submit (Team Leader)
- [ ] Every team member: AWS Builder Center profile created, alias noted, **student verification done** (required to qualify to win)
- [ ] Team registered on techfest.org (you have a Team ID)

## B. Go live on AWS (~15 min): see README "Deploy"
- [ ] AWS account → **AWS Console** → region **Asia Pacific (Mumbai) ap-south-1**
- [ ] CloudShell: Bedrock test command works
- [ ] CloudShell: `git clone https://github.com/ronraheja00-gif/AWS.git kagaz-saathi && cd kagaz-saathi && ./deploy.sh`
- [x] Live at https://dq7yka1tc1ogl.cloudfront.net
- [ ] Open the URL on a phone and test all 3 samples **plus one real paper of your own**
- [ ] Make the GitHub repo **public** (Settings → General → Danger zone → Change visibility)
- [ ] Do not delete the stack: the URL must stay live **through Demo Day (17 Dec)**

## C. Demo video
- [x] `Kagaz_Saathi_Demo_Video.mp4`: 1920x1080, 2:22, narrated, new design, both USPs. Ready to upload.
- [ ] Also upload it to YouTube as *Unlisted* and put that link in 00_LINKS.txt as a backup
- (Optional) Once the app is live, Claude can re-record the same video against the live AWS URL (tools/video/)

## D. Google Drive folder: ready-made in `Kagaz_Saathi_Submission.zip` (unzip and upload the folder) (share as "Anyone with the link → Viewer")
```
Kagaz Saathi - <Team name>/
  00_LINKS.txt            <- live URL, repo URL, video YouTube link, team + Builder Center aliases
  01_Idea_Brief.pdf
  02_Build_Summary.pdf
  03_Demo_Video.mp4        <- deliverables/Kagaz_Saathi_Demo_Video.mp4
  04_Architecture_Diagram.png
  05_Screenshots/         (optional, from deliverables/screenshots)
  06_Demo_Video_Script.pdf (optional)
```
00_LINKS.txt template:
```
Project: Kagaz Saathi (कागज़ साथी) - understand any official paper in your own language
Live prototype (AWS): https://xxxx.cloudfront.net
Code repository: https://github.com/ronraheja00-gif/AWS
Demo video: <Drive file link> | backup: <YouTube unlisted link>
Team: <Team ID> - <names>
AWS Builder Center aliases: <alias1>, <alias2>, ...
```
After deploying, regenerate the PDFs with the live URL filled in: `tools/build_docs.sh https://xxxx.cloudfront.net` (or ask Claude to do it).

## E. Submit
- [ ] **Team Leader only** pastes the Drive folder link (plus Builder Center alias, idea and live URL) into the techfest.org **Submission Link** field
- [ ] Open the Drive link in an incognito window to check that it is viewable
