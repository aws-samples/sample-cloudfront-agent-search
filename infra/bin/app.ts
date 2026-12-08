#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { DemoStack } from '../lib/demo-stack';

const app = new cdk.App();

// -c siteOrigin=docs.example.com puts the distribution in front of an existing site.
// Without it the stack deploys the sample site in site/.
new DemoStack(app, app.node.tryGetContext('stackName') ?? 'AgentSearchDemo', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' },
  siteOrigin: app.node.tryGetContext('siteOrigin'),
  contentRateLimit: Number(app.node.tryGetContext('contentRateLimit') ?? 2000),
});

cdk.Tags.of(app).add('project', 'sample-cloudfront-agent-search');
// Optional extra tags on every resource: -c tags='{"team":"edge"}', or "tags" in cdk.json or ~/.cdk.json.
const extraTags = app.node.tryGetContext('tags') as Record<string, string> | string | undefined;
for (const [key, value] of Object.entries(typeof extraTags === 'string' ? JSON.parse(extraTags) : extraTags ?? {})) {
  cdk.Tags.of(app).add(key, String(value));
}
