#!/usr/bin/env bash
# One-command deploy. Run inside AWS CloudShell (it already has the AWS CLI and SAM CLI):
#   git clone <this repo> && cd <repo> && ./deploy.sh
set -euo pipefail

STACK="${STACK:-kagaz-saathi}"
REGION="${AWS_REGION:-ap-south-1}"   # Mumbai

echo "==> Building and deploying backend + infrastructure to $REGION (stack: $STACK)"
sam build --template template.yaml
sam deploy \
  --stack-name "$STACK" \
  --region "$REGION" \
  --resolve-s3 \
  --capabilities CAPABILITY_IAM \
  --no-confirm-changeset \
  --no-fail-on-empty-changeset

out() {
  aws cloudformation describe-stacks --stack-name "$STACK" --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}
BUCKET=$(out SiteBucketName)
DIST=$(out DistributionId)
URL=$(out WebsiteURL)

echo "==> Uploading website to s3://$BUCKET"
aws s3 sync frontend/ "s3://$BUCKET/" --delete --region "$REGION"
aws cloudfront create-invalidation --distribution-id "$DIST" --paths "/*" >/dev/null

echo
echo "Live prototype URL: $URL"
echo "(A brand-new CloudFront distribution can take a few minutes before the URL starts working.)"
