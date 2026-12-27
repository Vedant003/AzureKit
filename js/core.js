const $ = (q) => document.querySelector(q),
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;"),
  json = (x) => JSON.stringify(x, null, 2);
const paths = [
  "M8 3H4V21H8 M16 3H20V21H16 M10 9L7 12L10 15 M14 9L17 12L14 15",
  "M3 5L10 12L3 19 M12 19H21",
  "M3 5H21L18 19H1Z M7 9L11 12L6 15 M12 15H16",
  "M9 2H15V8H9Z M2 16H8V22H2Z M16 16H22V22H16Z M12 8V12H5V16 M12 12H19V16",
  "M12 2L21 6V12Q20 18 12 22Q4 18 3 12V6Z M8 12L11 15L16 9",
  "M5 3H19V22L12 17L5 22Z",
  "M14 3H21V10 M21 3L11 13 M11 5H4V20H19V13",
  "M10 3A7 7 0 1 0 10.1 3 M15 15L21 21",
  "M8 8H21V21H8Z M4 16H3V3H16V5",
  "M12 3V16 M6 10L12 16L18 10 M3 16V21H21V16",
  "M3 9V3H9 M15 3H21V9 M21 15V21H15 M9 21H3V15",
  "M3 7H21 M3 17H21 M8 4V10 M16 14V20",
  "M8 6L2 12L8 18 M16 6L22 12L16 18 M14 3L10 21",
  "M4 10A8 8 0 1 1 5 17 M4 4V10H10",
  "M12 5V19 M5 12H19",
  "M3 6H11L13 8H21V20H3Z",
];
const icon = (i) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[i] +
  '"/></svg>';
const titles = [
    "ARM Template Builder",
    "Azure CLI",
    "PowerShell",
    "Subnet Calculator",
    "Template Checker",
    "Saved Items",
  ],
  learn = "https://learn.microsoft.com/en-us/";
$("nav").innerHTML = titles
  .map(
    (x, i) =>
      (i == 0
        ? "<small>GENERATORS</small>"
        : i == 3
          ? "<small>UTILITIES</small>"
          : i == 5
            ? "<small>LIBRARY</small>"
            : "") +
      '<button onclick="go(' +
      i +
      ')">' +
      icon(i) +
      (i ? x : "ARM Templates") +
      "</button>",
  )
  .join("");
$("#links").innerHTML = [
  ["Azure Portal", "https://portal.azure.com"],
  ["Cloud Shell", "https://shell.azure.com"],
  ["Microsoft Learn", learn + "azure/"],
]
  .map(
    ([x, u]) =>
      '<a target=_blank rel=noopener href="' + u + '">' + x + icon(6) + "</a>",
  )
  .join("");
$("#search").innerHTML = icon(7) + "Search　Ctrl K";
$("#save").innerHTML = icon(5) + "Save";
let page = 0,
  tab = 0,
  items = [],
  idx = 0,
  files = {},
  data = {},
  cmd = 0,
  custom = {},
  timer;
function toast(s) {
  $("#toast").hidden = false;
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").hidden = true), 2300);
}
const regions =
  "centralindia southindia westindia eastus eastus2 westus westus2 westus3 centralus northeurope westeurope uksouth southeastasia eastasia japaneast australiaeast canadacentral francecentral germanywestcentral brazilsouth".split(
    " ",
  );
const types = {
  "Storage account": [
    "Microsoft.Storage/storageAccounts",
    "2023-05-01",
    "stazurekit01",
    {
      Replication: [
        "Standard_LRS",
        "Standard_GRS",
        "Standard_ZRS",
        "Standard_RAGRS",
        "Standard_GZRS",
      ],
      "Access tier": ["Hot", "Cool"],
      "Public network access": ["Disabled", "Enabled"],
    },
    (v) => ({
      kind: "StorageV2",
      sku: { name: v.Replication },
      properties: {
        accessTier: v["Access tier"],
        supportsHttpsTrafficOnly: true,
        minimumTlsVersion: "TLS1_2",
        allowBlobPublicAccess: false,
        publicNetworkAccess: v["Public network access"],
      },
    }),
  ],
  "Virtual network": [
    "Microsoft.Network/virtualNetworks",
    "2023-11-01",
    "vnet-core",
    {
      "Address space": "10.0.0.0/16",
      "Subnet name": "default",
      "Subnet prefix": "10.0.1.0/24",
    },
    (v) => ({
      properties: {
        addressSpace: { addressPrefixes: [v["Address space"]] },
        subnets: [
          {
            name: v["Subnet name"],
            properties: { addressPrefix: v["Subnet prefix"] },
          },
        ],
      },
    }),
  ],
  "Network security group": [
    "Microsoft.Network/networkSecurityGroups",
    "2023-11-01",
    "nsg-app",
    {},
    () => ({ properties: { securityRules: [] } }),
  ],
  "Public IP address": [
    "Microsoft.Network/publicIPAddresses",
    "2023-11-01",
    "pip-app",
    {},
    () => ({
      sku: { name: "Standard" },
      properties: { publicIPAllocationMethod: "Static" },
    }),
  ],
  "Route table": [
    "Microsoft.Network/routeTables",
    "2023-11-01",
    "rt-core",
    {},
    () => ({ properties: { routes: [] } }),
  ],
  "Key vault": [
    "Microsoft.KeyVault/vaults",
    "2023-07-01",
    "kv-azurekit01",
    {},
    () => ({
      properties: {
        tenantId: "[subscription().tenantId]",
        sku: { family: "A", name: "standard" },
        enableRbacAuthorization: true,
        enableSoftDelete: true,
        publicNetworkAccess: "Disabled",
        accessPolicies: [],
      },
    }),
  ],
  "Managed identity": [
    "Microsoft.ManagedIdentity/userAssignedIdentities",
    "2023-01-31",
    "id-app",
    {},
    () => ({}),
  ],
  "Managed disk": [
    "Microsoft.Compute/disks",
    "2023-10-02",
    "disk-data",
    {
      "Disk size (GiB)": "64",
      SKU: ["StandardSSD_LRS", "Premium_LRS", "Standard_LRS"],
    },
    (v) => ({
      sku: { name: v.SKU },
      properties: {
        diskSizeGB: +v["Disk size (GiB)"],
        creationData: { createOption: "Empty" },
      },
    }),
  ],
  "Container registry": [
    "Microsoft.ContainerRegistry/registries",
    "2023-07-01",
    "acrazurekit01",
    { SKU: ["Basic", "Standard", "Premium"] },
    (v) => ({ sku: { name: v.SKU }, properties: { adminUserEnabled: false } }),
  ],
  "Log Analytics workspace": [
    "Microsoft.OperationalInsights/workspaces",
    "2022-10-01",
    "law-app",
    { "Retention days": "30" },
    (v) => ({
      properties: {
        sku: { name: "PerGB2018" },
        retentionInDays: +v["Retention days"],
      },
    }),
  ],
  "App Service plan": [
    "Microsoft.Web/serverfarms",
    "2023-12-01",
    "plan-app",
    { Size: ["B1", "B2", "B3"] },
    (v) => ({
      sku: { name: v.Size, tier: "Basic", capacity: 1 },
      properties: { reserved: true },
      kind: "linux",
    }),
  ],
  "Linux virtual machine": [
    "Microsoft.Compute/virtualMachines",
    "2023-09-01",
    "vm-app",
    {
      "Existing unused NIC resource ID": "",
      "Admin username": "azureuser",
      "SSH public key": "",
      Size: ["Standard_B2s", "Standard_D2s_v5"],
    },
    (v) => ({
      properties: {
        hardwareProfile: { vmSize: v.Size },
        storageProfile: {
          imageReference: {
            publisher: "Canonical",
            offer: "0001-com-ubuntu-server-jammy",
            sku: "22_04-lts-gen2",
            version: "latest",
          },
          osDisk: {
            createOption: "FromImage",
            managedDisk: { storageAccountType: "StandardSSD_LRS" },
          },
        },
        osProfile: {
          computerName: v.name,
          adminUsername: v["Admin username"],
          linuxConfiguration: {
            disablePasswordAuthentication: true,
            ssh: {
              publicKeys: [
                {
                  path:
                    "/home/" + v["Admin username"] + "/.ssh/authorized_keys",
                  keyData: v["SSH public key"],
                },
              ],
            },
          },
        },
        networkProfile: {
          networkInterfaces: [{ id: v["Existing unused NIC resource ID"] }],
        },
      },
    }),
  ],
  "Custom ARM resource": [
    "",
    "",
    "",
    {
      "Resource JSON":
        '{\n  "type": "",\n  "apiVersion": "",\n  "name": "",\n  "properties": {}\n}',
    },
    (v) => JSON.parse(v["Resource JSON"]),
  ],
};
extendTypes(types);
const keys = Object.keys(types),
  fresh = (t) => ({
    type: t,
    name: types[t][2],
    ...Object.fromEntries(
      Object.entries(types[t][3]).map(([k, v]) => [
        k,
        Array.isArray(v) ? v[0] : v,
      ]),
    ),
  });
let group = "rg-azurekit-dev",
  region = regions[0],
  tags = "environment=dev";
const options = (a, x) =>
  a
    .map(
      (v, i) =>
        "<option " +
        (v === x || i === x ? "selected" : "") +
        ">" +
        esc(v) +
        "</option>",
    )
    .join("");
function field(k, v, a, change, area = false) {
  return (
    "<label>" +
    esc(k) +
    (a
      ? '<select onchange="' + change + '">' + options(a, v) + "</select>"
      : area
        ? '<textarea spellcheck=false oninput="' +
          change +
          '">' +
          esc(v) +
          "</textarea>"
        : '<input autocomplete=off value="' +
          esc(v) +
          '" oninput="' +
          change +
          '">') +
    "</label>"
  );
}
const link = (s, url) =>
  '<a target=_blank rel=noopener href="' + url + '">' + s + icon(6) + "</a>";
function panel(title, html) {
  $("#work").innerHTML =
    "<div class=grid><div class=card><div class=bar>" +
    icon(11) +
    "<h2>" +
    title +
    '</h2><button class="push muted" onclick="resetPage()">' +
    icon(13) +
    "Reset</button></div><div class=pad>" +
    html +
    "</div></div><div><div class=code><div class=bar>" +
    icon(12) +
    '<h2>Live preview</h2><button class=push title="Copy" onclick="copyCode()">' +
    icon(8) +
    'Copy</button><button title="Download" onclick="download()">' +
    icon(9) +
    "</button><button title=\"Expand\" onclick=\"this.closest('.code').classList.toggle('full')\">" +
    icon(10) +
    '</button></div><div class=tabs></div><pre></pre><div class="foot row"></div></div><div class=note id=hint></div></div></div>';
  update();
}
function arm() {
  let r = items[idx],
    t = types[r.type];
  panel(
    generators[page]
      ? generators[page].name + " configuration"
      : "Configuration",
    builderBar() +
      '<div class="row" style="margin-bottom:17px"><button class="badge" onclick="starters()">' +
      icon(15) +
      'Starter templates</button><button class="push badge" onclick="addResource()">' +
      icon(14) +
      "Resource</button></div>" +
      (items.length > 1
        ? field(
            "Editing resource",
            idx,
            items.map((v, i) => i + 1 + " · " + v.type),
            "idx=this.selectedIndex;arm()",
          )
        : "") +
      field(
        "Resource type",
        r.type,
        keys,
        "items[idx]={...fresh(this.value),uid:items[idx].uid,pos:items[idx].pos,after:items[idx].after,flows:items[idx].flows,notes:items[idx].notes,monthly:items[idx].monthly};arm()",
      ) +
      (t[0]
        ? field(
            "Resource name",
            r.name,
            null,
            "items[idx].name=this.value;update()",
          )
        : "") +
      field("Resource group", group, null, "group=this.value;update()") +
      field("Location", region, regions, "region=this.value;update()") +
      "<div class=section>" +
      esc(r.type) +
      " settings</div>" +
      Object.entries(t[3])
        .map(([k, v]) =>
          field(
            k,
            r[k],
            Array.isArray(v) ? v : null,
            "items[idx]['" + k + "']=this.value;update()",
            k == "Resource JSON" || k == "Properties JSON",
          ),
        )
        .join("") +
      field(
        "Tags (key=value, comma separated)",
        tags,
        null,
        "tags=this.value;update()",
      ) +
      '<div class=row><button class="btn" onclick="addResource()">' +
      icon(14) +
      "Add resource</button>" +
      (items.length > 1
        ? '<button onclick="removeResource()">Remove</button>'
        : "") +
      "</div>",
  );
}
function starters() {
  modal(
    "Starter templates",
    "<p class=note>Choosing a starter replaces the current builder resources. Save any work you want to keep first.</p>" +
      [
        "Linux App Service + hosting plan",
        "Virtual network + subnet security group",
        "Storage account + private blob container",
        "Key vault + managed identity + logs",
      ]
        .map(
          (v, i) =>
            '<button class=pick onclick="starter(' +
            i +
            ')">' +
            icon(12) +
            v +
            "</button>",
        )
        .join(""),
  );
}
function starter(n) {
  baseTemplate = null;
  importValues = {};
  let customResource = (x) => ({
    ...fresh(keys[12]),
    "Resource JSON": json(x),
  });
  let ref = (type, k) =>
    "[resourceId('" + type + "', parameters('resource" + k + "Name'))]";
  let location = "[parameters('location')]";
  if (n == 0) {
    let plan = ref(types[keys[10]][0], 1);
    items = [
      fresh(keys[10]),
      customResource({
        type: "Microsoft.Web/sites",
        apiVersion: "2023-12-01",
        name: "app-azurekit-replace-me",
        kind: "app,linux",
        location,
        dependsOn: [plan],
        properties: {
          serverFarmId: plan,
          httpsOnly: true,
          siteConfig: { minTlsVersion: "1.2", ftpsState: "Disabled" },
        },
      }),
    ];
  }
  if (n == 1) {
    let nsg = ref(types[keys[2]][0], 1);
    items = [
      fresh(keys[2]),
      customResource({
        type: types[keys[1]][0],
        apiVersion: "2023-11-01",
        name: "vnet-core",
        location,
        dependsOn: [nsg],
        properties: {
          addressSpace: { addressPrefixes: ["10.0.0.0/16"] },
          subnets: [
            {
              name: "default",
              properties: {
                addressPrefix: "10.0.1.0/24",
                networkSecurityGroup: { id: nsg },
              },
            },
          ],
        },
      }),
    ];
  }
  if (n == 2)
    items = [
      fresh(keys[0]),
      customResource({
        type: "Microsoft.Storage/storageAccounts/blobServices/containers",
        apiVersion: "2023-05-01",
        name: "[concat(parameters('resource1Name'), '/default/data')]",
        dependsOn: [ref(types[keys[0]][0], 1)],
        properties: { publicAccess: "None" },
      }),
    ];
  if (n == 3) items = [5, 6, 9].map((i) => fresh(keys[i]));
  dialog.close();
  idx = 0;
  go(generators[page] ? page : 0);
}
function addResource() {
  items.push(fresh(keys[1]));
  idx = items.length - 1;
  arm();
}
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
function subnet(s) {
  let m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  check(
    m && +m[5] <= 32 && m.slice(1, 5).every((n) => +n < 256 && String(+n) == n),
    "Enter IPv4 CIDR such as 10.0.1.0/24",
  );
  let n = m.slice(1, 5).reduce((a, b) => a * 256 + +b, 0),
    size = 2 ** (32 - m[5]),
    start = Math.floor(n / size) * size,
    end = start + size - 1;
  return { start, end, size, n };
}
const ip = (n) => [24, 16, 8, 0].map((i) => (n >>> i) & 255).join(".");
function makeArm() {
  verifyGraph();
  check(
    /^[\w.()-]{1,90}$/.test(group) && !group.endsWith("."),
    "Check the resource group name",
  );
  let tagMap = Object.fromEntries(
    tags
      .split(",")
      .filter((x) => x.trim())
      .map((x) => {
        let i = x.indexOf("=");
        check(i > 0 && x.slice(0, i).trim(), "Use key=value for each tag");
        return [x.slice(0, i).trim(), x.slice(i + 1).trim()];
      }),
  );
  let parameters = { ...baseTemplate?.parameters },
    values = { ...importValues };
  if (
    !baseTemplate ||
    items.some((r) => types[r.type][0]) ||
    parameters.location
  ) {
    parameters.location ??= { type: "string", defaultValue: region };
    if (
      !baseTemplate?.parameters?.location ||
      importValues.location ||
      !String(parameters.location.defaultValue).startsWith("[")
    )
      values.location = { value: region };
  }
  if (
    tagMap.environment &&
    items.some((r) => types[r.type][0]) &&
    !parameters.azureKitEnvironment
  ) {
    parameters.azureKitEnvironment = {
      type: "string",
      defaultValue: tagMap.environment,
    };
    values.azureKitEnvironment = { value: tagMap.environment };
    tagMap.environment = "[parameters('azureKitEnvironment')]";
  }
  let seen = new Set(),
    resources = items.map((r, i) => {
      let [type, apiVersion, , , build] = types[r.type],
        x = build(r);
      if (r.type == "Application Gateway")
        x = JSON.parse(
          json(x).replaceAll("gatewayName", "resource" + (i + 1) + "Name"),
        );
      if (type) {
        check(
          r.type == "SQL Database"
            ? /^[\w-]+\/[\w-]+$/.test(r.name)
            : /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(r.name),
          "Check name for resource " + (i + 1),
        );
        if (r.type == keys[0])
          check(
            /^[a-z0-9]{3,24}$/.test(r.name),
            "Storage names need 3–24 lowercase letters or digits",
          );
        if (r.type == keys[1]) {
          let a = subnet(r["Address space"]),
            b = subnet(r["Subnet prefix"]);
          check(
            a.n == a.start &&
              b.n == b.start &&
              b.start >= a.start &&
              b.end <= a.end &&
              b.size >= 8 &&
              r["Subnet name"],
            "Use aligned networks and a named subnet within the VNet with at least 8 addresses",
          );
        }
        if (r.type == keys[5])
          check(
            /^[a-z][a-z0-9-]{1,22}[a-z0-9]$/i.test(r.name) &&
              !r.name.includes("--"),
            "Check Key Vault name",
          );
        if (r.type == keys[8])
          check(
            /^[a-z0-9]{5,50}$/i.test(r.name),
            "Registry names need 5–50 letters or digits",
          );
        if (r.type == keys[7])
          check(
            Number.isInteger(x.properties.diskSizeGB) &&
              x.properties.diskSizeGB > 0,
            "Enter a positive whole disk size",
          );
        if (r.type == keys[9])
          check(
            Number.isInteger(x.properties.retentionInDays) &&
              x.properties.retentionInDays >= 30 &&
              x.properties.retentionInDays <= 730,
            "Use 30–730 days",
          );
        if (r.type == keys[11])
          check(
            /^\/subscriptions\/.+\/networkInterfaces\/[^/]+$/i.test(
              r["Existing unused NIC resource ID"],
            ) &&
              /^ssh-(rsa|ed25519) /.test(r["SSH public key"]) &&
              /^[a-z][a-z0-9_-]+$/.test(r["Admin username"]),
            "Enter an existing NIC ID and valid username and SSH public key",
          );
        x = {
          type,
          apiVersion,
          name: r.name,
          location: "[parameters('location')]",
          tags: tagMap,
          ...x,
        };
      }
      check(
        x?.name && x.type && x.apiVersion,
        "Resource needs name, type and apiVersion",
      );
      if (r.after?.length)
        x.dependsOn = [
          ...new Set([
            ...(x.dependsOn || []),
            ...r.after.map((id) => dependency(id)),
          ]),
        ];
      let id = (x.type + "/" + x.name).toLowerCase();
      check(!seen.has(id), "Duplicate resource " + x.name);
      seen.add(id);
      if (type) {
        let k = "resource" + (i + 1) + "Name";
        check(!Object.hasOwn(parameters, k), "Parameter name collision: " + k);
        parameters[k] = {
          type: "string",
          defaultValue: r.name,
          metadata: { description: r.type + " name" },
        };
        values[k] = { value: r.name };
        x.name = "[parameters('" + k + "')]";
        if (r.type == keys[11]) x.properties.osProfile.computerName = x.name;
        if (r.type == "SQL Database") {
          let parent = items.findIndex(
            (a) => a.type == "SQL server" && r.after?.includes(a.uid),
          );
          if (parent >= 0) {
            x.name =
              "[concat(parameters('resource" +
              (parent + 1) +
              "Name'), '/', last(split(parameters('" +
              k +
              "'), '/')))]";
          }
        }
      }
      return x;
    });
  let schema = "https://schema.management.azure.com/schemas/",
    contentVersion = "1.0.0.0",
    base =
      " --resource-group '" +
      group +
      "' --template-file template.json --parameters @parameters.json",
    ps =
      " -ResourceGroupName '" +
      group +
      "' -TemplateFile ./template.json -TemplateParameterFile ./parameters.json";
  for (let x of resources)
    for (let match of json(x).matchAll(/parameters\('([^']+)'\)/gi))
      check(
        Object.hasOwn(parameters, match[1]),
        "Missing parameter " + match[1] + ". Check resource dependencies.",
      );
  return {
    "template.json": json({
      ...baseTemplate,
      $schema: schema + "2019-04-01/deploymentTemplate.json#",
      contentVersion,
      parameters,
      resources,
    }),
    "parameters.json": json({
      $schema: schema + "2019-04-01/deploymentParameters.json#",
      contentVersion,
      parameters: values,
    }),
    "Azure CLI":
      "# Bash • Existing resource group\naz account show\naz deployment group validate" +
      base +
      "\naz deployment group what-if" +
      base +
      "\n\n# After review, uncomment to deploy\n# az deployment group create" +
      base,
    PowerShell:
      "Get-AzContext\nTest-AzResourceGroupDeployment" +
      ps +
      "\nNew-AzResourceGroupDeployment" +
      ps +
      " -WhatIf\n\n# After review, uncomment to deploy\n# New-AzResourceGroupDeployment" +
      ps,
  };
}
const catalog = [[], []];
function pair(title, a, b) {
  catalog[0].push([title, "az " + a]);
  catalog[1].push([title, b]);
}
pair("Sign in", "login", "Connect-AzAccount");
pair("List subscriptions", "account list", "Get-AzSubscription");
pair("Current subscription", "account show", "Get-AzContext");
pair(
  "Select subscription",
  "account set --subscription {Subscription}",
  "Set-AzContext -Subscription {Subscription}",
);
pair("List locations", "account list-locations", "Get-AzLocation");
pair("List resource groups", "group list", "Get-AzResourceGroup");
pair(
  "Create resource group",
  "group create --name {Group} --location {Location}",
  "New-AzResourceGroup -Name {Group} -Location {Location}",
);
pair(
  "Show resource group",
  "group show --name {Group}",
  "Get-AzResourceGroup -Name {Group}",
);
const rg = " --resource-group {Group}",
  pg = " -ResourceGroupName {Group}",
  nm = " --name {Name}",
  pn = " -Name {Name}",
  loc = " --location {Location}",
  pl = " -Location {Location}";
for (let [title, a, b, c = "Name"] of [
  ["virtual machine", "vm", "VM"],
  ["virtual network", "network vnet", "VirtualNetwork"],
  ["network security group", "network nsg", "NetworkSecurityGroup"],
  ["public IP", "network public-ip", "PublicIpAddress"],
  ["network interface", "network nic", "NetworkInterface"],
  ["route table", "network route-table", "RouteTable"],
  ["load balancer", "network lb", "LoadBalancer"],
  ["application gateway", "network application-gateway", "ApplicationGateway"],
  ["managed disk", "disk", "Disk", "DiskName"],
  ["snapshot", "snapshot", "Snapshot", "SnapshotName"],
  ["storage account", "storage account", "StorageAccount"],
  ["key vault", "keyvault", "KeyVault", "VaultName"],
  ["web app", "webapp", "WebApp"],
  ["App Service plan", "appservice plan", "AppServicePlan"],
  ["AKS cluster", "aks", "AksCluster"],
  ["container registry", "acr", "ContainerRegistry"],
  [
    "Log Analytics workspace",
    "monitor log-analytics workspace",
    "OperationalInsightsWorkspace",
  ],
  ["SQL server", "sql server", "SqlServer", "ServerName"],
  ["managed identity", "identity", "UserAssignedIdentity"],
  ["DNS zone", "network dns zone", "DnsZone"],
  ["private endpoint", "network private-endpoint", "PrivateEndpoint"],
  ["recovery services vault", "backup vault", "RecoveryServicesVault"],
]) {
  pair("List " + title + "s", a + " list" + rg, "Get-Az" + b + pg);
  pair(
    "Show " + title,
    a + " show" + rg + nm,
    "Get-Az" + b + pg + " -" + c + " {Name}",
  );
}
for (let [a, b] of [
  ["start", "Start"],
  ["restart", "Restart"],
  ["deallocate", "Stop"],
])
  pair(
    b + " VM" + (a == "deallocate" ? " and deallocate" : ""),
    "vm " + a + rg + nm,
    b + "-AzVM" + pg + pn,
  );
for (let a of ["Start", "Restart", "Stop"])
  pair(
    a + " web app",
    "webapp " + a.toLowerCase() + rg + nm,
    a + "-AzWebApp" + pg + pn,
  );
pair(
  "Create virtual network",
  "network vnet create" + rg + nm + loc + " --address-prefixes {CIDR}",
  "New-AzVirtualNetwork" + pg + pn + pl + " -AddressPrefix {CIDR}",
);
pair(
  "Create storage account",
  "storage account create" +
    rg +
    nm +
    loc +
    " --sku Standard_LRS --kind StorageV2 --allow-blob-public-access false",
  "New-AzStorageAccount" +
    pg +
    pn +
    pl +
    " -SkuName Standard_LRS -Kind StorageV2 -AllowBlobPublicAccess $false",
);
pair(
  "Create network security group",
  "network nsg create" + rg + nm + loc,
  "New-AzNetworkSecurityGroup" + pg + pn + pl,
);
pair("List resources", "resource list" + rg, "Get-AzResource" + pg);
pair(
  "List role assignments",
  "role assignment list --scope {Scope}",
  "Get-AzRoleAssignment -Scope {Scope}",
);
pair("List role definitions", "role definition list", "Get-AzRoleDefinition");
pair(
  "List policy assignments",
  "policy assignment list --scope {Scope}",
  "Get-AzPolicyAssignment -Scope {Scope}",
);
pair(
  "List activity logs",
  "monitor activity-log list" + rg,
  "Get-AzActivityLog" + pg,
);
pair(
  "List deployments",
  "deployment group list" + rg,
  "Get-AzResourceGroupDeployment" + pg,
);
pair("List resource locks", "lock list" + rg, "Get-AzResourceLock" + pg);
pair("List VM sizes", "vm list-sizes" + loc, "Get-AzVMSize" + pl);
pair("List Entra users", "ad user list", "Get-AzADUser");
pair("List Entra groups", "ad group list", "Get-AzADGroup");
pair(
  "List resource providers",
  "provider list",
  "Get-AzResourceProvider -ListAvailable",
);
let help = "",
  manual = "",
  cidr = "10.0.1.0/24",
  raw = "",
  result = "";
const current = () => catalog[page - 1][cmd]?.[1] || "";
function commands() {
  let ps = page == 2,
    list = catalog[page - 1],
    entry = current();
  panel(
    ps ? "PowerShell command" : "Azure CLI command",
    commandBar() +
      field(
        "Task",
        cmd < 0 ? list.length : cmd,
        [...list.map((x) => x[0]), "Custom command / paste help"],
        "cmd=this.selectedIndex==catalog[page-1].length?-1:this.selectedIndex;data={};commands()",
      ) +
      (cmd < 0
        ? field("Command name", manual, null, "manual=this.value;update()") +
          field(
            "Paste help or syntax (optional)",
            help,
            null,
            "help=this.value",
            true,
          ) +
          '<button class=btn onclick="parseHelp()">Extract options</button><p class=note>Paste ' +
          (ps ? "Get-Help Verb-AzNoun -Syntax" : "az … --help") +
          ". Review the options and required values. Use the arguments box for switches and arrays.</p>" +
          Object.keys(custom)
            .map((k, i) =>
              field(
                k + " (optional)",
                custom[k],
                null,
                "custom[Object.keys(custom)[" + i + "]]=this.value;update()",
              ),
            )
            .join("")
        : [...entry.matchAll(/\{(\w+)\}/g)]
            .map(([, k]) =>
              field(
                k == "Group" ? "Resource group" : k,
                (data[k] ??=
                  k == "Group"
                    ? group
                    : k == "Location"
                      ? region
                      : k == "CIDR"
                        ? "10.0.0.0/16"
                        : ""),
                null,
                "data." + k + "=this.value;update()",
              ),
            )
            .join("")) +
      field(
        "Additional arguments (raw syntax)",
        data.extra || "",
        null,
        "data.extra=this.value;update()",
      ) +
      '<button class="btn wide" onclick="cmd=-1;data={};commands()">' +
      icon(14) +
      "Custom command</button><p class=note>Use trusted arguments only. Never paste credentials. Review commands before running in your selected subscription.</p>" +
      link(
        "Microsoft command reference",
        learn + (ps ? "powershell/azure/" : "cli/azure/reference-index"),
      ),
  );
}
function parseHelp() {
  let ps = page == 2,
    found = help.match(ps ? /\b[A-Za-z]+-Az[\w]+/i : /\baz(?: [a-z0-9-]+)+/),
    flags = help.match(ps ? /(?<![\w-])-[A-Z][\w-]*/gi : /--[a-z][a-z0-9-]*/gi);
  if (found) manual = found[0].trim();
  custom = Object.fromEntries((flags || []).map((k) => [k, ""]));
  commands();
  toast(Object.keys(custom).length + " options found • verify against help");
}
function makeCommand() {
  let ps = page == 2,
    q = (v) => "'" + v.replaceAll("'", ps ? "''" : "'\\''") + "'";
  let line =
    cmd < 0
      ? manual.trim() +
        Object.entries(custom)
          .filter(([k, v]) => v)
          .map(([k, v]) => " " + k + " " + q(v))
          .join("")
      : current().replace(/\{(\w+)\}/g, (_, k) =>
          data[k] ? q(data[k]) : "<" + k + ">",
        );
  if (cmd < 0)
    check(
      (ps ? /^[a-z]+-Az\w+$/i : /^az( [\w-]+)+$/).test(manual.trim()),
      ps
        ? "Enter a cmdlet such as Get-AzVM"
        : "Enter a command such as az vm list",
    );
  return {
    [ps ? "command.ps1" : "command.sh"]:
      line + (data.extra ? " " + data.extra : ""),
  };
}
function validate() {
  try {
    let x = JSON.parse(raw),
      e = [];
    if (!x?.$schema) e.push("Missing $schema");
    if (!x?.contentVersion) e.push("Missing contentVersion");
    if (!Array.isArray(x?.resources))
      e.push("Expected a classic ARM resources array");
    else {
      let seen = new Set();
      x.resources.forEach((r, i) => {
        for (let k of ["name", "type", "apiVersion"])
          if (!r?.[k]) e.push("Resource " + (i + 1) + " missing " + k);
        let id = (r?.type + "/" + r?.name).toLowerCase();
        if (seen.has(id)) e.push("Duplicate " + id);
        seen.add(id);
      });
    }
    result =
      e.join("\n") ||
      "Basic structure passed\n" +
        x.resources.length +
        " resources\n\nNext run Azure validation and what-if.";
  } catch (e) {
    result = e.message;
  }
}
function update() {
  let error = "",
    status = "Generated locally",
    hint = "";
  try {
    if (generators[page]) {
      files = generatorFiles();
      status =
        generators[page].name +
        " · " +
        items.length +
        (items.length === 1 ? " resource" : " resources");
      hint =
        (files["Review.txt"].startsWith("Complete")
          ? files["Review.txt"].split("\n")[0] + " • "
          : "") + generators[page].hint;
    } else if (page >= 6) {
      files = toolOutput();
      hint = toolHint();
    } else if (!page) {
      files = exportsForProject();
      status =
        items.length +
        " resource" +
        (items.length > 1 ? "s" : "") +
        " · JSON generated";
      hint =
        (files["Review.txt"].startsWith("Complete")
          ? files["Review.txt"].split("\n")[0] + " • "
          : "") +
        "Download both JSON files to the same folder. Verify unique names, costs, regional availability and access settings. Run validation and what-if before deploying. Custom resources keep their own tags and location. Review dependencies after changing or removing resources.";
    } else if (page < 3) {
      files = commandFiles();
      status = Object.values(files)[0].match(/<\w+>/)
        ? "Fill in placeholders"
        : "Review before running";
      hint =
        "Generated for " +
        (page == 1 ? "Bash with Azure CLI" : "PowerShell with the Az modules") +
        ". Commands never execute here.";
    } else if (page == 3) {
      let { start, end, size } = subnet(cidr);
      files = {
        "subnet.txt":
          "Network         " +
          ip(start) +
          "/" +
          cidr.split("/")[1] +
          "\nSubnet mask     " +
          ip(2 ** 32 - size) +
          "\nLast address    " +
          ip(end) +
          "\nTotal addresses " +
          size +
          "\n\n" +
          (size < 8
            ? "Too small for an Azure IPv4 subnet"
            : "Azure usable    " +
              (size - 5) +
              "\nFirst usable    " +
              ip(start + 4) +
              "\nLast usable     " +
              ip(end - 1)),
      };
      hint =
        "Standard Azure IPv4 subnets reserve the first four addresses and the last address. Individual services may need larger subnets.";
    } else {
      validate();
      analyze();
      files = { Checks: result, "template.json": raw };
      hint =
        "Local structural checks for classic ARM JSON only. Provider schemas, expressions and permissions require Azure validation.";
    }
  } catch (e) {
    error = e.message;
    files = { "Input required": error };
  }
  let names = Object.keys(files);
  if (tab >= names.length) tab = 0;
  let selected = error ? 0 : tab,
    body = Object.values(files)[selected];
  $(".tabs").innerHTML = names
    .map(
      (x, i) =>
        '<button class="' +
        (i == selected ? "on" : "") +
        '" onclick="tab=' +
        i +
        ';update()">' +
        x +
        "</button>",
    )
    .join("");
  $("pre").innerHTML = body
    .split("\n")
    .map(
      (l, i) =>
        "<div><span>" +
        (i + 1) +
        "</span>" +
        l
          .split(/("(?:[^"\\]|\\.)*")/g)
          .map((s, j, a) =>
            j % 2
              ? '<b class="' +
                (a[j + 1]?.startsWith(":") ? "k" : "v") +
                '">' +
                esc(s) +
                "</b>"
              : esc(s).replace(/\b(true|false|null)\b/g, "<em>$1</em>"),
          )
          .join("") +
        "</div>",
    )
    .join("");
  $(".foot").innerHTML =
    '<i class=dot style="background:' +
    (error ? "orange" : "") +
    '"></i>' +
    (error ? "Check inputs" : status) +
    "<span class=push>" +
    body.split("\n").length +
    " lines</span>";
  $("#hint").textContent = hint;
  if (page == 1 || page == 2) {
    let view = $("#compare");
    if (view)
      view.innerHTML = Object.entries(files)
        .filter(([k]) => k.startsWith("command."))
        .map(
          ([k, v]) =>
            "<div><strong>" + k + "</strong><code>" + esc(v) + "</code></div>",
        )
        .join("");
  }
  if (!page && items.length > 1)
    $("#hint").textContent +=
      " This template contains " +
      items.map((x) => x.type).join(", ") +
      ". Use Editing resource to configure each one.";
  if (!page && items[idx].type == keys[12])
    $("#hint").textContent +=
      " Edit custom JSON directly. Use unique service names.";
  $(".code button[title=Download]").disabled = !!error;
  $(".code button[title=Copy]").disabled = !!error;
}
function download() {
  recordCommand();
  let name = Object.keys(files)[tab],
    a = document.createElement("a");
  a.download =
    {
      "Azure CLI": "deploy.sh",
      PowerShell: "deploy.ps1",
      Checks: "checks.txt",
    }[name] || name;
  a.href = URL.createObjectURL(new Blob([files[name]], { type: "text/plain" }));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
async function copyCode() {
  recordCommand();
  let s = Object.values(files)[tab];
  try {
    await navigator.clipboard.writeText(s);
    toast("Copied");
  } catch {
    let t = document.createElement("textarea");
    t.value = s;
    document.body.append(t);
    t.select();
    toast(document.execCommand("copy") ? "Copied" : "Clipboard unavailable");
    t.remove();
  }
}
function resetPage() {
  if (page >= 6 && !generators[page]) return resetTool();
  if (!page || generators[page]) {
    baseTemplate = null;
    importValues = {};
    items = [fresh(keys[0])];
    region = regions[0];
    tags = "environment=dev";
    group = "rg-azurekit-dev";
    idx = 0;
  } else if (page < 3) {
    cmd = 0;
    data = {};
    manual = help = "";
    custom = {};
  } else if (page == 3) cidr = "10.0.1.0/24";
  else raw = "";
  go(page);
}
function go(p, restore = false) {
  if (!restore && page != p && p > 0 && p < 3) {
    data = {};
    manual = help = "";
    custom = {};
    cmd = 0;
  }
  if (p === 7 && page !== 7) resetDesigner();
  if (p !== 7) document.body.classList.remove("widePlan");
  page = p;
  tab = 0;
  $("aside").classList.remove("show");
  $("h1").textContent = $("#crumb").textContent = titles[p];
  $("#desc").textContent = [
    "Configure Azure resources and generate ARM template JSON.",
    "Build Bash commands for Azure CLI.",
    "Build scripts with Azure PowerShell cmdlets.",
    "Plan IPv4 address ranges for Azure virtual networks.",
    "Check syntax and required fields before Azure validation.",
    "Saved in this browser on this device.",
  ][p];
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.classList.toggle("active", i == p));
  $("#save").style.display = p == 5 ? "none" : "";
  if (generators[p]) arm();
  else if (p >= 6) renderTool();
  else if (!p) arm();
  else if (p < 3) commands();
  else if (p == 3)
    panel(
      "IPv4 network",
      field("Address / prefix", cidr, null, "cidr=this.value.trim();update()"),
    );
  else if (p == 4)
    panel(
      "ARM JSON",
      policyFields() +
        field("Paste template", raw, null, "raw=this.value;update()", true) +
        '<button class=btn onclick="useBuilder()">Load from builder</button><button onclick="formatJSON()">Format JSON</button>',
    );
  else library();
  decorate();
  window.scrollTo(0, 0);
}
function useBuilder() {
  try {
    raw = makeArm()["template.json"];
    go(4);
  } catch (e) {
    toast(e.message);
  }
}
function formatJSON() {
  try {
    raw = json(JSON.parse(raw));
    go(4);
  } catch (e) {
    toast("Fix JSON first");
  }
}
const dialog = $("dialog");
function modal(title, html) {
  dialog.innerHTML =
    "<div class=row><h2>" +
    title +
    '</h2><button class=push onclick="dialog.close()">✕</button></div>' +
    html;
  dialog.showModal();
}
let choices = [
  ...titles.map((x, i) => [x, i]),
  ...keys.map((x, i) => ["ARM · " + x, 0, i]),
  ...catalog.flatMap((c, i) =>
    c.map(([x, v], j) => [
      titles[i + 1] + " · " + x + " · " + v.split(/ -/)[0],
      i + 1,
      j,
    ]),
  ),
];
function searchAll() {
  modal(
    "Search workspace",
    '<input id=q placeholder="Find resources, tasks or commands" oninput="filterWorkspaceChoices(this.value)"><div id=results></div>',
  );
  filterWorkspaceChoices("");
  $("#q").focus();
}
function filterWorkspaceChoices(s) {
  $("#results").innerHTML =
    choices
      .map(([x], i) =>
        x.toLowerCase().includes(s.toLowerCase())
          ? '<button class=pick onclick="choose(' +
            i +
            ')">' +
            esc(x) +
            "</button>"
          : "",
      )
      .join("") || "<p>No matches. Try Custom command.</p>";
}
function choose(i) {
  dialog.close();
  let [, p, j] = choices[i];
  if (j != null) {
    if (!p) {
      if (
        items.length == 1 &&
        JSON.stringify(items[0]) == JSON.stringify(fresh(keys[0]))
      )
        items = [];
      idx = items.push(fresh(keys[j])) - 1;
    } else {
      data = {};
      cmd = j;
    }
  }
  go(p, true);
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() == "k") {
    e.preventDefault();
    searchAll();
  }
  if (e.key == "Escape") $(".full")?.classList.remove("full");
});
document.addEventListener("click", (e) => {
  if (!e.target.closest("aside,#menu")) $("aside").classList.remove("show");
});
function saved() {
  return JSON.parse(localStorage.getItem("azurekit1") || "[]");
}
function saveItem() {
  modal(
    "Save to this browser",
    '<p>Only save non-sensitive data. Local storage is unencrypted.</p><input id=title maxlength=90 value="' +
      esc(!page ? items[idx].name : titles[page]) +
      '"><br><button class=primary onclick="persist()">Save item</button>',
  );
}
function persist() {
  try {
    let name = $("#title").value.trim();
    if (!name) return toast("Enter a name");
    let state =
      page == 7 || generators[page]
        ? { project: projectState() }
        : page >= 6
          ? { tool: tools[page] }
          : !page
            ? projectState()
            : page < 3
              ? { cmd, data, manual, custom, steps }
              : page == 3
                ? { cidr }
                : { raw };
    localStorage.setItem(
      "azurekit1",
      JSON.stringify([{ name, page, state }, ...saved()]),
    );
    dialog.close();
    toast("Saved locally");
  } catch {
    toast("Storage unavailable or full");
  }
}
function library() {
  try {
    $("#work").innerHTML =
      '<div class="card pad stack">' +
      (saved()
        .map(
          ({ name, page }, i) =>
            "<div class=row><span class=badge>" +
            titles[page] +
            "</span>" +
            esc(name) +
            '<button class="push btn" onclick="openItem(' +
            i +
            ')">Open</button><button onclick="removeItem(' +
            i +
            ')">Delete</button></div>',
        )
        .join("") || "Use Save in any tool to keep your work here.") +
      "</div>";
  } catch {
    $("#work").textContent = "Browser storage unavailable";
  }
}
function removeItem(i) {
  if (confirm("Delete saved item?")) {
    let a = saved();
    a.splice(i, 1);
    localStorage.setItem("azurekit1", JSON.stringify(a));
    library();
  }
}
function openItem(i) {
  let { page: p, state: s } = saved()[i];
  if (p == 7 || generators[p]) restoreProject(s.project);
  else if (p >= 6) tools[p] = s.tool;
  else if (!p) restoreProject(s);
  else if (p < 3) ({ cmd, data, manual, custom, steps = [] } = s);
  else if (p == 3) cidr = s.cidr;
  else raw = s.raw;
  go(p, true);
}
