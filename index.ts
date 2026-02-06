import * as pulumi from "@pulumi/pulumi";
import * as resources from "@pulumi/azure-native/resources";
import * as storage from "@pulumi/azure-native/storage";

// Create an Azure Resource Group
const resourceGroup = new resources.ResourceGroup("resourceGroup");

// Create an Azure Storage Account with static website support
const storageAccount = new storage.StorageAccount("sa", {
    resourceGroupName: resourceGroup.name,
    sku: {
        name: storage.SkuName.Standard_LRS,
    },
    kind: storage.Kind.StorageV2,
});

// Enable static website hosting on the storage account
const staticWebsite = new storage.StorageAccountStaticWebsite("staticWebsite", {
    accountName: storageAccount.name,
    resourceGroupName: resourceGroup.name,
    indexDocument: "index.html",
    error404Document: "404.html",
});

// Upload the index.html file to the static website container
const indexHtml = new storage.Blob("index.html", {
    accountName: storageAccount.name,
    resourceGroupName: resourceGroup.name,
    containerName: staticWebsite.containerName,
    contentType: "text/html",
    source: new pulumi.asset.StringAsset(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
        }
        .container {
            text-align: center;
            padding: 2rem;
        }
        h1 {
            font-size: 3rem;
            margin-bottom: 1rem;
        }
        p {
            font-size: 1.25rem;
            opacity: 0.9;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Hello from Azure!</h1>
        <p>This static website is hosted on Azure Blob Storage and deployed with Pulumi.</p>
    </div>
</body>
</html>`),
});

// Upload a custom 404 page
const notFoundHtml = new storage.Blob("404.html", {
    accountName: storageAccount.name,
    resourceGroupName: resourceGroup.name,
    containerName: staticWebsite.containerName,
    contentType: "text/html",
    source: new pulumi.asset.StringAsset(`<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page Not Found</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
            margin: 0;
            background: #1a1a2e;
            color: white;
        }
        .container {
            text-align: center;
            padding: 2rem;
        }
        h1 {
            font-size: 6rem;
            margin: 0;
            color: #e94560;
        }
        p {
            font-size: 1.5rem;
            margin-top: 1rem;
        }
        a {
            color: #667eea;
            text-decoration: none;
        }
        a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>404</h1>
        <p>Page not found. <a href="/">Go back home</a></p>
    </div>
</body>
</html>`),
});

// Export the static website URL
export const staticWebsiteUrl = storageAccount.primaryEndpoints.apply(
    (endpoints) => endpoints.web
);
export const storageAccountName = storageAccount.name;
