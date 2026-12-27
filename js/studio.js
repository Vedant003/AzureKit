titles[4] = "Template Analyzer";
titles.push(
  "Dashboard",
  "Architecture Designer",
  "Project Templates",
  ...Object.values(specs).map((a) => a[0]),
  "Favorites & History",
  "Settings",
  "Terraform Generator",
  "Bicep Generator",
);
const terraformPage = titles.indexOf("Terraform Generator");
const bicepPage = titles.indexOf("Bicep Generator");
const generators = {
  [bicepPage]: {
    name: "Bicep",
    file: "main.bicep",
    hint: "Download the Bicep ZIP, extract all files together and run bicep build main.bicep. The ARM template is a local module. Keep secrets out of parameters.json.",
  },
  [terraformPage]: {
    name: "Terraform",
    file: "main.tf",
    hint: "Download the Terraform ZIP and extract all files together. Run terraform init and terraform validate, then review terraform plan in the intended subscription.",
  },
};
const groups = {
  Workspace: [6, 7, 0, bicepPage, terraformPage, 8, 5, 21],
  Commands: [1, 2, 17],
  Networking: [9, 10, 3],
  Governance: [4, 19, 18],
  Utilities: [11, 12, 13, 14, 15, 16, 20, 22],
};
const symbols = [
  0, 1, 2, 3, 4, 5, 12, 11, 15, 3, 4, 12, 0, 0, 7, 0, 3, 1, 7, 4, 3, 5, 11, 0,
  0,
];
const navButton = (i) =>
  '<button data-page="' +
  i +
  '" onclick="go(' +
  i +
  ')">' +
  icon(symbols[i]) +
  titles[i] +
  "</button>";
$("nav").innerHTML = Object.entries(groups)
  .map(
    ([k, v]) =>
      "<small>" + k.toUpperCase() + "</small>" + v.map(navButton).join(""),
  )
  .join("");
choices.push(...titles.slice(6).map((t, i) => [t, i + 6]));
function read(k, f) {
  try {
    return JSON.parse(localStorage.getItem("ak-" + k)) ?? f;
  } catch {
    return f;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("ak-" + k, JSON.stringify(v));
  } catch {
    toast("Storage unavailable");
  }
}
let favorites = read("favorites", []),
  historyList = read("history", []),
  steps = [],
  policy = { tags: "environment", year: "2022", prefix: "" };
function decorate() {
  document.body.classList.toggle("planning", page === 7);
  document
    .querySelectorAll("nav button")
    .forEach((b) => b.classList.toggle("active", +b.dataset.page == page));
  $("#save").style.display = [5, 6, 8, 21, 22].includes(page) ? "none" : "";
  $("#desc").textContent =
    specs[page]?.[2] ||
    {
      0: "Configure once for ARM, Bicep and Terraform.",
      4: "Inspect classic ARM JSON against local checks and your naming and tag policies.",
      6: "Plan, generate and review your Azure infrastructure.",
      7: "Arrange resources, map traffic and plan deployment order.",
      8: "Starting points for your project. Opening a blueprint replaces the builder contents.",
      21: "Pinned tasks and recently copied or downloaded commands. Values stay out of history.",
      [bicepPage]:
        "Generate main.bicep with your ARM template as a local module.",
      [terraformPage]:
        "Generate an AzureRM template deployment for the current project. Terraform manages the stack as a unit.",
      22: "Personalize this browser.",
    }[page] ||
    $("#desc").textContent;
}
function cards(ids) {
  return (
    "<div class=tiles>" +
    ids
      .map(
        (i) =>
          '<button class="card tile" onclick="go(' +
          i +
          ')">' +
          icon(symbols[i]) +
          "<strong>" +
          titles[i] +
          "</strong><p>" +
          esc(
            specs[i]?.[2] ||
              {
                0: "ARM, Bicep and Terraform files",
                [bicepPage]:
                  "Preview main.bicep and download its template and parameters",
                [terraformPage]:
                  "Preview main.tf and download its ARM template and parameters",
                7: "Arrange resources and connect dependencies",
                8: "Start from a reference architecture",
                1: "Generate Bash scripts",
                2: "Build Az cmdlet scripts",
                4: "Check dependencies, tags and exposure",
                5: "Reopen local projects",
                3: "Calculate address ranges",
                21: "Revisit command tasks",
              }[i] ||
              "Open tool",
          ) +
          "</p></button>",
      )
      .join("") +
    "</div>"
  );
}
function dashboard() {
  $("#work").innerHTML =
    '<div class="banner"><div><div>ACTIVE PROJECT</div><h2>' +
    esc(group) +
    "</h2>" +
    items.length +
    " resources · " +
    esc(region) +
    "</div>" +
    button("Open builder →", "go(0)", "btn push") +
    "</div><h2>Build and review</h2>" +
    cards([7, 0, bicepPage, terraformPage, 8, 4, 9]) +
    "<h2>Quick tools</h2>" +
    cards([11, 1, 2, 17, 10, 18, 19, 12, 13, 14, 15, 16, 20, 3, 5, 21]);
}
function renderTool() {
  if (page == 6) return dashboard();
  if (page == 7) return designer();
  if (page == 8) return templates();
  if (page == 21) return recent();
  if (page == 22) {
    $("#work").innerHTML =
      '<div class="card pad">' +
      button("Toggle dark mode", "toggleTheme()") +
      button("Clear command history", "historyList=[];write('history',[])") +
      "<p>Saved projects use unencrypted browser storage. Avoid sensitive values. Price lookup sends the selected region, service and SKU to Microsoft.</p></div>";
    return;
  }
  utility();
}
function toggleTheme() {
  write("dark", document.documentElement.classList.toggle("dark"));
}
document.documentElement.classList.toggle("dark", read("dark", false));
function policyFields() {
  return (
    field(
      "Required tags",
      policy.tags,
      null,
      "policy.tags=this.value;update()",
    ) +
    field(
      "Name prefix",
      policy.prefix,
      null,
      "policy.prefix=this.value;update()",
    ) +
    field(
      "Flag API years before",
      policy.year,
      null,
      "policy.year=this.value;update()",
    )
  );
}
function analyze() {
  let x;
  try {
    x = JSON.parse(raw);
  } catch {
    return;
  }
  if (!Array.isArray(x?.resources)) return;
  let messages = [],
    params = x.parameters || {},
    refs = new Set(),
    names = new Set(x.resources.map((r) => r?.name));
  const emit = (level, name, msg) =>
    messages.push(level + " · " + name + " — " + msg);
  for (let [, k] of raw.matchAll(/parameters\(\s*'([^']+)'\s*\)/gi)) {
    refs.add(k);
    if (!Object.hasOwn(params, k)) emit("Error", k, "Define this parameter");
  }
  for (let [k, p] of Object.entries(params)) {
    if (!refs.has(k)) emit("Info", k, "Remove unused parameter");
    if (/secure/i.test(p?.type) && p.defaultValue)
      emit("High", k, "Remove the secure default");
  }
  for (let [i, r] of x.resources.entries()) {
    if (!r) continue;
    let n = String(r.name || i + 1),
      v = json(r),
      resolved =
        params[n.match(/^\[parameters\('([^']+)'\)\]$/)?.[1]]?.defaultValue ||
        n;
    if (
      policy.prefix &&
      !String(resolved).startsWith(policy.prefix) &&
      !String(resolved).startsWith("[")
    )
      emit("Warning", resolved, "Use prefix " + policy.prefix);
    for (let tag of policy.tags
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean))
      if (
        !Object.keys(r.tags || {}).some(
          (k) => k.toLowerCase() == tag.toLowerCase(),
        )
      )
        emit("Warning", n, "Add tag " + tag);
    if (+String(r.apiVersion).slice(0, 4) < +policy.year)
      emit(
        "Review",
        n,
        "Compare " + r.apiVersion + " with current provider versions",
      );
    if (
      /"(?:adminPassword|password|clientSecret|accountKey|connectionString)"\s*:\s*"[^"[]/i.test(
        v,
      )
    )
      emit("High", n, "Replace literal credentials with secure references");
    if (
      /"publicNetworkAccess": "Enabled"|"allowBlobPublicAccess": true|"external": true/i.test(
        v,
      ) ||
      /publicIPAddresses$/i.test(r.type) ||
      (r.properties?.securityRules || []).some?.(
        (a) =>
          a?.properties?.access == "Allow" &&
          a.properties.direction == "Inbound" &&
          ["*", "Internet", "0.0.0.0/0"].includes(
            a.properties.sourceAddressPrefix,
          ),
      )
    )
      emit("Review", n, "Check public exposure and restrict access");
    for (let d of Array.isArray(r.dependsOn) ? r.dependsOn : []) {
      let match = String(d).match(
        /resourceId\('([^']+)',\s*(?:'([^']+)'|(parameters\('[^']+'\)))\)/i,
      );
      if (
        match
          ? !x.resources.some(
              (a) =>
                a?.type == match[1] &&
                a.name == (match[2] || "[" + match[3] + "]"),
            )
          : !String(d).startsWith("[") && !names.has(d)
      )
        emit("Error", n, "Check missing dependency " + d);
    }
    if (/<[^<>\n"]+>|replace-me/.test(v))
      emit("Error", n, "Replace angle-bracket placeholders");
  }
  result = (messages.length ? messages.join("\n\n") + "\n\n" : "") + result;
}
function commandBar() {
  return (
    '<div class="row actions">' +
    (cmd >= 0
      ? button(
          favorites.some((a) => a.p == page && a.c == cmd)
            ? "★ Pinned"
            : "☆ Favorite",
          "pin()",
        )
      : "") +
    button("Add step", "attempt(addStep)") +
    button("Clear steps (" + steps.length + ")", "steps=[];commands()") +
    "</div><p>Use $group or $region in a field to reuse builder values. Raw arguments apply only to the selected shell.</p><div id=compare></div>"
  );
}
function commandFiles() {
  let old = data;
  try {
    data = Object.fromEntries(
      Object.entries(data).map(([k, v]) => [
        k,
        v == "$group" ? group : v == "$region" ? region : v,
      ]),
    );
    let out = makeCommand();
    if (cmd >= 0) {
      let other = catalog[2 - page][cmd]?.[1];
      if (other)
        out[page == 1 ? "command.ps1" : "command.sh"] = other.replace(
          /\{(\w+)\}/g,
          (_, k) =>
            data[k]
              ? "'" + data[k].replaceAll("'", page == 1 ? "''" : "'\\''") + "'"
              : "<" + k + ">",
        );
      out["Arguments.txt"] =
        [...new Set([...current().matchAll(/\{(\w+)\}/g)].map((m) => m[1]))]
          .map(
            (k) =>
              k +
              " — " +
              {
                Group: "Target resource group",
                Name: "Resource name",
                Location: "Azure region code",
                Subscription: "Subscription name or ID",
                Scope: "Resource scope ID",
                CIDR: "Network address and prefix length",
              }[k],
          )
          .map((t) =>
            t.replace(
              "undefined",
              "Value for this task. Verify with the command reference.",
            ),
          )
          .join("\n") || "No generated arguments.";
    }
    for (let ext of ["sh", "ps1"]) {
      let lines = steps.filter((r) => r.ext == ext).map((r) => r.line);
      if (lines.length) out["steps." + ext] = lines.join("\n");
    }
    return out;
  } finally {
    data = old;
  }
}
function addStep() {
  let out = commandFiles();
  for (let ext of ["sh", "ps1"])
    if (out["command." + ext]) steps.push({ ext, line: out["command." + ext] });
  commands();
  tab = Object.keys(files).findIndex(
    (k) => k == "steps." + (page == 1 ? "sh" : "ps1"),
  );
  update();
}
function pin() {
  let i = favorites.findIndex((a) => a.p == page && a.c == cmd);
  if (i < 0) favorites.push({ p: page, c: cmd });
  else favorites.splice(i, 1);
  write("favorites", favorites);
  commands();
}
function recordCommand() {
  if ((page == 1 || page == 2) && cmd >= 0) {
    historyList = [
      { p: page, c: cmd },
      ...historyList.filter((a) => a.p != page || a.c != cmd),
    ].slice(0, 25);
    write("history", historyList);
  }
}
function recent() {
  $("#work").innerHTML = [favorites, historyList]
    .map(
      (a, i) =>
        '<div class="card pad"><h2>' +
        (i ? "History" : "Favorites") +
        "</h2>" +
        (a
          .map(({ p, c }) =>
            button(
              titles[p] + " · " + catalog[p - 1][c][0],
              "cmd=" + c + ";data={};go(" + p + ",true)",
              "pick",
            ),
          )
          .join("") || "<p>No tasks yet.</p>") +
        "</div>",
    )
    .join("");
}
function asCustom(x) {
  return { ...fresh(keys[12]), name: x.name, "Resource JSON": json(x) };
}
const blueprints = [
  [
    "Three-tier web application",
    "Virtual network|App Service plan|Web app|SQL server|SQL Database",
    "Configure database administration, app connectivity and network integration.",
  ],
  [
    "Hub and spoke",
    "Virtual network|Virtual network|Azure Firewall",
    "Add peering, firewall policy and routes.",
  ],
  [
    "Linux VM with Bastion",
    "Virtual network|Public IP address|Bastion|Linux virtual machine",
    "Supply a compatible NIC and SSH key for the VM.",
  ],
  [
    "Private storage",
    "Storage account|Private Endpoint",
    "Supply a subnet and configure private DNS.",
  ],
  [
    "AKS with registry",
    "Container registry|AKS",
    "Grant the kubelet identity pull access.",
  ],
  [
    "Static website",
    "Static Web App",
    "Choose a supported region and publish site content separately.",
  ],
  [
    "Web app with SQL",
    "App Service plan|Web app|SQL server|SQL Database",
    "Supply administrator details and configure private connectivity.",
  ],
  [
    "Central monitoring",
    "Log Analytics workspace|Application Insights",
    "Connect workloads and configure diagnostics.",
  ],
  [
    "Development environment",
    "App Service plan|Web app|Storage account",
    "Configure app settings and storage networking.",
  ],
  [
    "Disaster recovery",
    "Azure Backup vault|Storage account",
    "Configure redundancy, backup policies, protected items and failover separately.",
  ],
];
function templates() {
  $("#work").innerHTML =
    "<p>Configurable scaffolds. Review prerequisites, resource links and costs before validation.</p><div class=tiles>" +
    blueprints
      .map(
        ([name, list, note], i) =>
          '<button class="card tile" onclick="blueprint(' +
          i +
          ')"><strong>' +
          name +
          "</strong><p>" +
          list.split("|").join(" · ") +
          "</p><p>" +
          note +
          "</p></button>",
      )
      .join("") +
    "</div>";
}
function blueprint(i) {
  baseTemplate = null;
  importValues = {};
  idx = 0;
  items = blueprints[i][1].split("|").map(fresh);
  identify();
  if (i == 1) {
    items[1].name = "vnet-spoke";
    items[1]["Address space"] = "10.1.0.0/16";
    items[1]["Subnet prefix"] = "10.1.1.0/24";
  }
  if (i == 1 || i == 2) {
    items[0]["Subnet name"] =
      i == 1 ? "AzureFirewallSubnet" : "AzureBastionSubnet";
    items[0]["Subnet prefix"] = "10.0.0.0/26";
  }
  if (i == 1) items.push(fresh("Public IP address"));
  identify();
  if (i == 9) items[1].Replication = "Standard_GRS";
  for (let r of items) {
    if (["Bastion", "Azure Firewall"].includes(r.type)) {
      let ip = items.find((a) => a.type == "Public IP address"),
        props = JSON.parse(r["Properties JSON"]);
      r.after = [items[0].uid, ip.uid];
      props.ipConfigurations[0].properties = {
        subnet: {
          id:
            "[resourceId('Microsoft.Network/virtualNetworks/subnets',parameters('resource1Name'),'" +
            items[0]["Subnet name"] +
            "')]",
        },
        publicIPAddress: { id: dependency(ip.uid) },
      };
      r["Properties JSON"] = json(props);
    }
    let pair = {
      "Web app": ["App Service plan", "serverFarmId"],
      "Application Insights": [
        "Log Analytics workspace",
        "WorkspaceResourceId",
      ],
      "Private Endpoint": ["Storage account"],
      "SQL Database": ["SQL server"],
    }[r.type];
    if (pair) {
      let parent = items.find((a) => a.type == pair[0]);
      r.after = [parent.uid];
      let x = JSON.parse(r["Properties JSON"]),
        ref = dependency(parent.uid);
      if (pair[1]) x[pair[1]] = ref;
      if (r.type == "Private Endpoint")
        x.privateLinkServiceConnections[0].properties.privateLinkServiceId =
          ref;
      r["Properties JSON"] = json(x);
    }
  }
  go(7);
}
resetPage();
go(6);
