# AzureKit

Open index.html directly or run python3 -m http.server 8080 and visit http://localhost:8080. No packages or keys required.

## Vercel

Unzip and push this directory to a GitHub repository with index.html at its root. Import the repo at https://vercel.com/new and choose Other. Leave the build command empty and use the repository root as output. Deploy. No server or environment variables needed.

## Using the toolkit

- Start with a resource or starter template. Select Editing resource to review every component. Replace example names and IDs. Central India is the initial region. For a location outside the list, edit the downloaded parameters file. Custom resources use their own JSON. The key vault starter creates three independent resources without granting access or connecting logs.
- Download template.json and parameters.json from their respective tabs into one directory. Use the Azure CLI or PowerShell tab for validation and what-if in an existing resource group. Confirm the intended subscription and costs. The deployment line is commented out. Azure deployments can modify existing resources. Never run untrusted scripts or templates.
- Search with Ctrl+K. Each command generator includes 72 tasks. For others, select Custom command and paste help from az ... --help or Get-Help ... -Syntax. Extraction is heuristic. Check the command name, required arguments, switches, installed extensions and parameter sets. Generated field values are quoted strings. Use raw arguments only for trusted syntax. Check your installed version before running.
- Data stays in the browser. Save uses unencrypted local storage scoped to this origin. Never paste secrets. Export work before clearing browser storage. No Azure requests or subscriptions are managed by this app.
- The checker covers classic ARM JSON structure only. It cannot validate API versions, provider rules, dependencies, permissions, network connectivity, quotas, availability or global names. Storage and Key Vault presets disable public network access. Plan private connectivity before use. The VM needs a compatible available NIC in the same region and a valid SSH public key.

## References

https://learn.microsoft.com/azure/templates/
https://learn.microsoft.com/azure/azure-resource-manager/templates/deploy-what-if
https://learn.microsoft.com/cli/azure/reference-index
https://learn.microsoft.com/powershell/azure/
https://vercel.com/docs/builds/configure-a-build
