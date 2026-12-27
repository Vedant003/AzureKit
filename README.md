# AzureKit

Open **index.html** directly, or run `python3 -m http.server 8080` in this directory and visit http://localhost:8080. Keep index.html, js, css and vendor together. The browser app has no build step and requires no Azure sign-in.

## Plan and build

1. Start in Project Templates or ARM Template Builder. The dashboard opens a sample storage account initially. Templates replace the current resource list. Save work first.
2. In Architecture Designer, drag nodes to move them. Select a resource and choose prerequisites under Deploy after. Edit selected opens the builder. Explicit links control deployment ordering. You must also configure network, access, DNS, service IDs and other properties. Inferred references may only be removed in the resource configuration.
3. Choose from 29 resource presets or supply custom ARM JSON. Advanced presets expose raw properties. Replace examples and angle-bracket values. The Linux VM requires an existing unused NIC and SSH public key. Storage and vault presets disable public networking. A backup vault alone does not protect any workloads. Blueprint prerequisites appear in the library. These are starting points and require environment-specific configuration.
4. Import supports classic resource group templates with a resources array. Imported resources remain editable JSON. Use plain parameter values without secrets. Check parameter defaults, resource references and dependencies manually, especially after changing resource types. Arbitrary ARM expressions, copy loops and nested scopes are outside the diagram resolver.
5. Use Analyze to check syntax, literal credentials, common exposure settings, simple dependencies, tag and naming rules, and API years. These local heuristics can miss issues or flag valid expressions. The year threshold does not check current provider versions.
6. Download the ZIP and read Review.txt. Keep template.json and parameters.json beside the scripts. The dev, test and prod files adjust generated resource names and environment tags where applicable. Review name length, uniqueness, references and resource group before substituting one for parameters.json. Custom names and IDs stay unchanged.

## Architecture Designer

Click or drag a service from the palette. Select a node to edit its settings, add planning notes or enter a monthly USD estimate. Focus expands the work area. Use Fit to see the whole diagram, drag empty space to pan and use Auto layout to arrange deployment stages.

- Select a prerequisite, choose Dependency and click the resource that should follow it. Solid arrows feed the deployment template. Remove manual links in Deploy after. Edit inferred references in the builder.
- Select a source, choose Traffic and click its destination. Edit the label on the source. Dashed arrows illustrate intended communication only. Configure actual access, routing and service connections separately.
- Plan shows stages, missing inputs and the total of manually entered estimates. The plan JSON download includes notes. The deployment template excludes notes and manual prices. Traffic labels appear in diagram exports. Use Save to reopen the editable project.
- The designer uses [Microsoft Azure architecture icons](https://learn.microsoft.com/azure/architecture/icons/) from the V25 package for architecture diagrams. Microsoft reserves all rights. Use these assets only as permitted by Microsoft.

## Bicep Generator

Choose **Workspace → Bicep Generator** or use Ctrl+K. The live preview opens on main.bicep. Select **Bicep ZIP** and extract all files together. The generated Bicep entry point uses template.json as a local module and reads parameters.json at compile time. Run `bicep build main.bicep` to check the result.

## Terraform Generator

Choose **Workspace → Terraform Generator** or search with Ctrl+K. This view shares the active project with the ARM builder. Edit the resources, review main.tf and choose **Terraform ZIP** to download the configuration with its two JSON inputs and review notes.

## Validate outside the app

Choose one deployment workflow. The generated CLI and PowerShell scripts show the active context and run validation and what-if for an existing resource group. Deployment is commented out. Inspect code, permissions, subscription, cost and the changes before running anything.

- Bicep uses the generated ARM template as a local module and loads parameter values at compile time. Supply missing parameters before running `bicep build main.bicep`. Never put secrets in the input files.
- Terraform uses AzureRM 4 and a resource group template deployment. It manages the deployment as a unit. Individual resources are defined in ARM. Use `terraform init`, `terraform validate` and review a plan with the intended subscription. Protect local state and review deletion behavior before any destroy operation.
- AzureKit does not provision resources, validate provider schemas, check quotas or determine permissions.

## Other tools

- Plan IPv4 subnets with one name and CIDR per line. A prefix such as /24 requests automatic placement. Keep each NSG rule before configuring another. Send the completed network or security group to the builder and configure associations separately.
- Cost Estimator accepts manual hourly rates. Select a project resource to prefill details, check service and SKU, choose a meter and add a line. Only included lines count. Lookup checks the first page of public USD hourly consumption prices. Browser restrictions may require the direct pricing link or the optional Vercel function. Non-hourly charges, discounts, tax and usage variations require separate estimates.
- Ctrl+K searches tasks, tools and resources. CLI and PowerShell share 72 paired tasks. Enter $group or $region to reuse project values. Add step builds separate shell scripts. Raw arguments and custom commands apply only to their own shell. Check help extraction, flags, parameter sets, placeholders and installed tool versions. History records task identities on copy or download.
- RBAC, zone and error lookups are curated samples. Region Explorer accepts provider JSON. Confirm real availability and access in the target subscription. KQL depends on the workspace schema. Cron supports numeric fields. The converter handles JSON-compatible YAML without aliases.

## Privacy and hosting

Local saves, preferences, favorites and task history use unencrypted origin-specific browser storage. Saved commands include entered values and script steps. Never paste credentials. Back up project exports before clearing storage. Price lookup sends region, service and SKU to Microsoft and may route through the hosting endpoint on HTTPS. External links open third-party sites.

On Vercel, use the repository root with no build command. The optional api/prices.js function forwards constrained queries to the Microsoft retail endpoint. Other static hosts support the browser app without the function.

## Development

The page loads classic scripts so local files work without a server. js/core.js handles the original builder and command catalog. js/resources.js holds presets. js/project.js handles import, exports and diagrams. js/tools.js contains utility logic and js/studio.js handles navigation, analysis and workflows. Third-party files are js-yaml 4.1.1 and JSZip 3.10.1 with licenses under vendor.

With Playwright available to Node and Chrome installed, run `node tests/smoke.cjs`. Set CHROME to override /usr/bin/google-chrome. Tests use an isolated browser profile and sample values. They do not deploy to Azure.

## References

- [Azure resource templates](https://learn.microsoft.com/azure/templates/)
- [Deployment what-if](https://learn.microsoft.com/azure/azure-resource-manager/templates/deploy-what-if)
- [Retail Prices API](https://learn.microsoft.com/rest/api/cost-management/retail-prices/azure-retail-prices)
- [Built-in roles](https://learn.microsoft.com/azure/role-based-access-control/built-in-roles)
- [Azure regions](https://learn.microsoft.com/azure/reliability/regions-list)
- [Deployment error reference](https://learn.microsoft.com/azure/azure-resource-manager/troubleshooting/common-deployment-errors)
- [Azure CLI](https://learn.microsoft.com/cli/azure/reference-index) and [Azure PowerShell](https://learn.microsoft.com/powershell/azure/)
