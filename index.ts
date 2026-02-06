import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";

// =============================================================================
// S3 STATIC WEBSITE - Demonstrating Pulumi Concepts
// =============================================================================

// -----------------------------------------------------------------------------
// CONCEPT 1: Resources
// -----------------------------------------------------------------------------
// Resources are the fundamental building blocks in Pulumi. Each resource
// represents a piece of cloud infrastructure. Here we create an S3 bucket.
// The first argument is the "logical name" - Pulumi uses this to track the
// resource across deployments. Pulumi auto-generates a unique physical name.

const bucket = new aws.s3.Bucket("website-bucket", {
    // Configure the bucket for static website hosting
    website: {
        indexDocument: "index.html",
        errorDocument: "error.html",
    },
});

// -----------------------------------------------------------------------------
// CONCEPT 2: Inputs and Outputs
// -----------------------------------------------------------------------------
// Resource properties come in two flavors:
// - Inputs: Values you provide when creating a resource
// - Outputs: Values that come back from the cloud provider after creation
//
// Outputs are like promises - they may not be known until deployment.
// You can pass outputs as inputs to other resources, and Pulumi handles
// the dependency ordering automatically.

// Disable the "block public access" settings so we can make the bucket public.
// Notice how we pass `bucket.id` (an Output) as an input to this resource.
// Pulumi automatically creates a dependency: this resource waits for the bucket.
const publicAccessBlock = new aws.s3.BucketPublicAccessBlock("public-access-block", {
    bucket: bucket.id,  // <-- Output from bucket becomes input here
    blockPublicAcls: false,
    blockPublicPolicy: false,
    ignorePublicAcls: false,
    restrictPublicBuckets: false,
});

// -----------------------------------------------------------------------------
// CONCEPT 3: Resource Options
// -----------------------------------------------------------------------------
// The third argument to a resource constructor is "resource options".
// These control Pulumi-specific behavior like dependencies, providers,
// protection, and more.
//
// Here we use `dependsOn` to ensure the bucket policy is created AFTER
// the public access block is configured. Without this, the policy might
// fail because public access is still blocked.

// Create a bucket policy to allow public read access
const bucketPolicy = new aws.s3.BucketPolicy("bucket-policy", {
    bucket: bucket.id,
    policy: bucket.arn.apply(arn => JSON.stringify({
        Version: "2012-10-17",
        Statement: [{
            Sid: "PublicReadGetObject",
            Effect: "Allow",
            Principal: "*",
            Action: ["s3:GetObject"],
            Resource: [`${arn}/*`],
        }],
    })),
}, { dependsOn: [publicAccessBlock] });  // <-- Resource option!

// -----------------------------------------------------------------------------
// CONCEPT 4: Apply and Transformations
// -----------------------------------------------------------------------------
// Since Outputs are like promises, you can't directly use their values.
// The `.apply()` method lets you transform an Output's value once it's known.
//
// Above, we used `bucket.arn.apply(...)` to build the policy JSON.
// Below, we use it to construct the website URL.

const websiteUrl = pulumi.interpolate`http://${bucket.websiteEndpoint}`;

// -----------------------------------------------------------------------------
// CONCEPT 5: BucketObject - Uploading Content
// -----------------------------------------------------------------------------
// BucketObject resources represent files in S3. Here we create the HTML
// files for our static website directly in the Pulumi program.

const indexHtml = new aws.s3.BucketObject("index.html", {
    bucket: bucket.id,
    key: "index.html",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Pulumi S3 Static Website</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 800px;
            margin: 50px auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .card {
            background: white;
            border-radius: 12px;
            padding: 40px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        h1 { color: #333; margin-bottom: 10px; }
        .subtitle { color: #666; font-size: 1.2em; margin-bottom: 30px; }
        .concept { 
            background: #f8f9fa; 
            border-left: 4px solid #667eea;
            padding: 15px;
            margin: 15px 0;
            border-radius: 0 8px 8px 0;
        }
        .concept h3 { margin: 0 0 10px 0; color: #667eea; }
        .concept p { margin: 0; color: #555; }
        code { background: #e9ecef; padding: 2px 6px; border-radius: 4px; }
    </style>
</head>
<body>
    <div class="card">
        <h1>Hello from Pulumi!</h1>
        <p class="subtitle">This static website was deployed using Infrastructure as Code</p>
        
        <div class="concept">
            <h3>Resources</h3>
            <p>This page is served from an <code>aws.s3.Bucket</code> resource configured for static website hosting.</p>
        </div>
        
        <div class="concept">
            <h3>Inputs & Outputs</h3>
            <p>The bucket's <code>id</code> output was passed as an input to the <code>BucketObject</code> that contains this HTML.</p>
        </div>
        
        <div class="concept">
            <h3>Stack Exports</h3>
            <p>The website URL is exported so you can easily find it with <code>pulumi stack output</code>.</p>
        </div>
    </div>
</body>
</html>`,
    contentType: "text/html",
}, { dependsOn: [bucketPolicy] });

const errorHtml = new aws.s3.BucketObject("error.html", {
    bucket: bucket.id,
    key: "error.html",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>404 - Page Not Found</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .card {
            background: white;
            border-radius: 12px;
            padding: 40px;
            text-align: center;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
        }
        h1 { font-size: 72px; margin: 0; color: #667eea; }
        p { color: #666; font-size: 1.2em; }
        a { color: #667eea; text-decoration: none; }
        a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="card">
        <h1>404</h1>
        <p>Oops! The page you're looking for doesn't exist.</p>
        <p><a href="/">Return to homepage</a></p>
    </div>
</body>
</html>`,
    contentType: "text/html",
}, { dependsOn: [bucketPolicy] });

// -----------------------------------------------------------------------------
// CONCEPT 6: Stack Exports
// -----------------------------------------------------------------------------
// Exports make values available outside your Pulumi program. After deployment,
// you can retrieve these with `pulumi stack output`. They're also visible in
// the Pulumi Cloud console and can be referenced by other stacks.

export const bucketName = bucket.id;
export const bucketArn = bucket.arn;
export const websiteEndpoint = websiteUrl;
