# Kagaz Saathi: submission guide (deadline 30 Nov 2026, 11:59 PM IST)

## A. Before you submit (Team Leader)
- [ ] Every team member: AWS Builder Center profile created, alias noted, **student verification done** (required to qualify to win)
- [ ] Team registered on techfest.org (you have a Team ID)

## B. Go live on AWS (~15 min): see README "Deploy"
- [ ] AWS account → region **ap-south-1 (Mumbai)** → create a **Zero spend budget**
- [ ] CloudShell: Bedrock test command works
- [ ] CloudShell: `git clone https://github.com/ronraheja00-gif/AWS.git kagaz-saathi && cd kagaz-saathi && ./deploy.sh`
- [ ] Open the printed `https://xxxx.cloudfront.net` URL on a phone and test all 3 samples **plus one real paper of your own**
- [ ] Make the GitHub repo **public** (Settings → General → Danger zone → Change visibility)
- [ ] Do not delete the stack: the URL must stay live **through Demo Day (17 Dec)**

## C. Record the demo video (< 3 min)
- [ ] Follow `Demo_Video_Script.pdf`, recording on the **live** URL with your own voice; show a real family member if you can
- [ ] `Demo_Walkthrough_draft.mp4` is a silent captioned walkthrough you can use as B-roll or as a backup
- [ ] Export MP4, and also upload to YouTube as *Unlisted* as a backup

## D. Google Drive folder (share as "Anyone with the link → Viewer")
```
Kagaz Saathi - <Team name>/
  00_LINKS.txt            <- live URL, repo URL, video YouTube link, team + Builder Center aliases
  01_Idea_Brief.pdf
  02_Build_Summary.pdf
  03_Demo_Video.mp4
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
