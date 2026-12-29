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
