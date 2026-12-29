# CampusCare • Study space repairs

A student can record an issue with a study space, check it after a refresh, correct details, mark it resolved and remove it. Try a faulty reading lamp at Library desk B12. Use fictional locations and no personal details.

## Task 1 • Proposed architecture

```mermaid
flowchart LR
  G[Private GitHub main] -->|frontend build| A[Amplify Hosting]
  A -->|HTML CSS JS via HTTPS| B[Student browser]
  B <-->|HTTPS JSON and private access key| P[API Gateway HTTP API]
  P <-->|request and response| L[Python Lambda]
  I[IAM execution role] -->|table permissions| L
  L <-->|query and conditional writes| D[(DynamoDB)]
  L -->|operational logs| C[CloudWatch Logs]
```

Each browser generates a random 256-bit access key. Lambda hashes it to select the student's partition. A report ID identifies one item within that partition. The API never accepts a caller-supplied partition ID. This is a small demonstration of possession-based access. Anyone with the key can manage that set of reports. Clearing site data loses access. There is no staff queue or account recovery. Use a dedicated browser profile and clear test records before leaving a shared machine.

## Design choices to evaluate

Amplify integrates frontend deployment with GitHub while S3 with CloudFront gives more control over caching. API Gateway handles HTTP routing and throttling without operating an EC2 reverse proxy. Lambda suits intermittent submissions but a persistent EC2 process can avoid cold starts. DynamoDB supports owner-based queries without database administration. RDS would make cross-facility reporting easier. IAM scopes the function to one table without embedding AWS keys. Short-lived CloudWatch logs simplify troubleshooting compared with running a log server, at the cost of limited history. Compare these assumptions with measurements during deployment.

## Preview and checks

Open frontend/index.html in Chrome. The **Local preview** label means data is stored in this browser. GitHub Actions runs tests/test_api.py against Moto, checks the SAM template and JavaScript, and runs tests/browser.cjs using Chrome. These checks cannot establish AWS deployment.

## Deployment plan

1. Check account, region, course restrictions and potential charges. Set a budget alert. Both hosting and backend resources can incur charges.
2. In Amplify Hosting connect this private repository using the GitHub app with access limited to this repository. Select main, use the repository root, no build command, and publish frontend with file pattern **/*. Confirm the preview works. Copy the exact HTTPS origin without a trailing slash.
3. With a compatible AWS SAM CLI and authorised profile, run `sam deploy --guided --stack-name campuscare --parameter-overrides SiteOrigin=https://YOUR-AMPLIFY-HOST` in this directory. Review the proposed resources and IAM changes before accepting. Record the Endpoint output.
4. Set API in frontend/config.js to that HTTPS endpoint without a trailing slash. Commit and push. Confirm the Amplify build succeeded, the label reads AWS and the network requests reach the expected API. No AWS credentials belong in the frontend.
5. Complete docs/assessment.md. Remove demonstration reports afterwards. When no longer needed, delete the Amplify app and SAM stack, then check retained backups, packaging storage and billing.

The API accepts self-generated keys. It restricts access by report owner but anyone can create a new partition. Restrict the demo period and use real authentication before wider release.

## Direct deployment option

Run `python3 scripts/package.py` to embed the Lambda source in evidence/campuscare.yaml for CloudFormation. Use the exact Amplify branch HTTPS origin for SiteOrigin. After the stack completes, run `python3 scripts/package.py https://YOUR-ID.execute-api.eu-west-2.amazonaws.com` with the actual Endpoint output. Upload evidence/frontend.zip to the matching manual Amplify branch. This flow keeps the endpoint out of Git and needs a fresh upload after changes. GitHub Actions checks the code separately.

The live API validates category and priority as well as description, location and status. Sample reports are limited to local previews. The public API uses self-issued browser keys, so use fictional data only. The owner should monitor traffic and credits while the demonstration remains available.

## Live demonstration

[CampusCare in London](https://main.dx68wpko3j3fm.amplifyapp.com) was published on 29 December 2026 using the direct deployment option above. This Amplify branch uses manual uploads. A push runs tests only. The repository's empty API setting enables the local preview. The uploaded ZIP includes the live endpoint.

A Chrome test created a fictional library lamp report, reloaded the page, marked the report resolved and deleted it. Separate API tests verified the database state after each change, rejected missing authentication and blank locations, and prevented updates from a second browser key. Test records were removed.
