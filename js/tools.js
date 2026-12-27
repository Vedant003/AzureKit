const environments = ["dev", "test", "prod"];
const errors = {
  AuthorizationFailed: [
    "Check the signed-in identity, scope and role assignments. Refresh the session after a role change.",
    "az account show",
  ],
  ResourceNotFound: [
    "Verify subscription, group, resource type and name.",
    "az resource list -o table",
  ],
  ResourceGroupNotFound: [
    "Check spelling and the active subscription.",
    "az group list -o table",
  ],
  InvalidTemplate: [
    "Inspect nested error details. Check parameter types, expressions and dependencies.",
    "az deployment group validate -g <group> -f template.json -p @parameters.json",
  ],
  SkuNotAvailable: [
    "Check restrictions for the SKU, region and zone.",
    "az vm list-skus -l <region> --all -o table",
  ],
  RequestDisallowedByPolicy: [
    "Find the policy assignment in the error and compare the resource settings with it.",
    "az policy assignment list -o table",
  ],
  MissingSubscriptionRegistration: [
    "Check the provider namespace and registration state.",
    "az provider list -o table",
  ],
  QuotaExceeded: [
    "Compare usage with the applicable regional quota. Request capacity if needed.",
    "az vm list-usage -l <region> -o table",
  ],
  DeploymentFailed: [
    "Inspect failed deployment operations for the underlying error.",
    "az deployment operation group list -g <group> -n <deployment>",
  ],
  StorageAccountAlreadyTaken: [
    "Choose a globally unique storage name.",
    "az storage account check-name -n <name>",
  ],
};
const roles = {
  Reader: "Read control plane resources",
  Contributor: "Manage resources, excluding role assignments",
  Owner: "Manage resources and role assignments",
  "Network Contributor": "Manage network resources",
  "Virtual Machine Contributor": "Manage VMs and related operations",
  "Storage Blob Data Reader": "Read containers and blob data",
  "Storage Blob Data Contributor":
    "Read, write and delete containers and blob data",
  "Key Vault Secrets User": "Read secret contents with vault RBAC",
  "Monitoring Reader": "Read monitoring data",
  AcrPull: "Pull registry images under registry RBAC",
};
const zoneSamples = [
  "centralindia",
  "eastus",
  "eastus2",
  "westus2",
  "westus3",
  "centralus",
  "northeurope",
  "westeurope",
  "uksouth",
  "southeastasia",
  "eastasia",
  "japaneast",
  "australiaeast",
  "canadacentral",
  "francecentral",
  "germanywestcentral",
  "brazilsouth",
];
const specs = {
  9: [
    "VNet Planner",
    { Network: "10.0.0.0/16", Subnets: "web /24\napp /24\ndata 10.0.4.0/26" },
    "One name and prefix per line. Use /24 to allocate automatically or specify a complete CIDR.",
  ],
  10: [
    "NSG Rules",
    {
      Name: "allow-https",
      Direction: ["Inbound", "Outbound"],
      Action: ["Allow", "Deny"],
      Protocol: ["Tcp", "Udp", "Icmp", "*"],
      Priority: "100",
      Source: "10.0.0.0/16",
      Destination: "*",
      Port: "443",
    },
    "Build one rule at a time. Add a rule to keep it while editing the next one. Review effective access before deployment.",
  ],
  11: [
    "Cost Estimator",
    {
      Region: regions,
      Service: "Virtual Machines",
      SKU: "Standard_B2s",
      "USD per hour": "",
      Quantity: "1",
      "Hours per month": "730",
    },
    "Use a manual hourly rate or request public USD consumption prices. Check the meter, OS and region. Excludes taxes, discounts and unlisted usage.",
  ],
  12: [
    "Naming Generator",
    {
      Organization: "acme",
      Workload: "shop",
      Environment: environments,
      Region: regions,
      Instance: "01",
    },
    "Suggested names only. Verify uniqueness and provider rules.",
  ],
  13: [
    "Tag Generator",
    {
      Environment: environments,
      Owner: "platform",
      "Cost center": "engineering",
      Project: "azurekit",
    },
    "Apply these tags to the project to replace its tag settings.",
  ],
  14: [
    "Resource ID Parser",
    {
      "Resource ID":
        "/subscriptions/example/resourceGroups/rg-dev/providers/Microsoft.Network/virtualNetworks/core/subnets/web",
    },
    "Parse a resource group scoped Azure resource ID locally.",
  ],
  15: [
    "JSON ↔ YAML",
    { Document: "name: azurekit\ntags:\n  environment: dev" },
    "Converts JSON-compatible values. Comments and formatting are discarded.",
  ],
  16: [
    "Cron Builder",
    { Minute: "0", Hour: "9", "Day of month": "*", Month: "*", Weekday: "1-5" },
    "Five-field cron and six-field timer syntax. Use numbers, lists, ranges, wildcards and steps. Verify scheduler timezone.",
  ],
  17: [
    "KQL Builder",
    {
      Table: [
        "AzureActivity",
        "Heartbeat",
        "SecurityEvent",
        "AzureDiagnostics",
        "AppRequests",
        "SigninLogs",
      ],
      "Lookback hours": "24",
      Column: "",
      Equals: "",
      "Group by": "",
      Limit: "100",
    },
    "Choose columns that exist in your workspace. Blank filters show recent rows.",
  ],
  18: [
    "Error Decoder",
    { Message: "AuthorizationFailed" },
    "Offline matching by error code. Remove sensitive information first.",
  ],
  19: [
    "RBAC Explorer",
    { Search: "", "Role A": Object.keys(roles), "Role B": Object.keys(roles) },
    "Offline role summaries. Use the generated commands to compare current permission definitions.",
  ],
  20: [
    "Region Explorer",
    {
      "Region A": regions,
      "Region B": regions,
      Provider: [
        "Microsoft.Compute",
        "Microsoft.Storage",
        "Microsoft.Network",
        "Microsoft.Web",
        "Microsoft.Sql",
      ],
      "Provider data": "",
    },
    "Paste the JSON output of the provider command to compare advertised resource types. Verify zone support for your SKU.",
  ],
};
let tools = {};
function defaults(p) {
  return Object.fromEntries(
    Object.entries(specs[p][1]).map(([k, v]) => [
      k,
      Array.isArray(v) ? v[0] : v,
    ]),
  );
}
const state = () => (tools[page] ??= defaults(page));
function resetTool() {
  delete tools[page];
  go(page);
}
function toolHint() {
  return specs[page][2];
}
function utility() {
  let s = state(),
    fields = Object.entries(specs[page][1])
      .map(([k, v]) =>
        field(
          k,
          s[k],
          Array.isArray(v) ? v : null,
          "state()['" + k + "']=this.value;update()",
          ["Message", "Document", "Subnets", "Provider data"].includes(k),
        ),
      )
      .join("");
  let actions = {
    9: button("Add VNet to builder", "attempt(sendNetwork)"),
    10:
      button("Keep rule", "attempt(keepRule)") +
      button("Add NSG to builder", "attempt(sendNetwork)"),
    11:
      costPicker() +
      button("Look up rates", "rates()") +
      button("Add line", "attempt(addCost)") +
      "<div id=rates></div>",
    13: button("Apply tags", "attempt(applyTags)"),
    18: link(
      "Deployment errors",
      learn +
        "azure/azure-resource-manager/troubleshooting/common-deployment-errors",
    ),
    19: link(
      "Built-in roles",
      learn + "azure/role-based-access-control/built-in-roles",
    ),
    20: link("Region list", learn + "azure/reliability/regions-list"),
  };
  panel(
    "Inputs",
    fields +
      "<div class=row>" +
      (actions[page] || "") +
      "</div><div id=meter></div>" +
      (s.rows || [])
        .map((r, i) =>
          button("× " + r.name, "state().rows.splice(" + i + ",1);utility()"),
        )
        .join(""),
  );
}
function plan(s) {
  let root = subnet(s.Network),
    used = [],
    names = new Set();
  check(root.start == root.n, "Align the network address");
  let rows = s.Subnets.trim()
    .split(/\n/)
    .map((line) => {
      let [name, prefix, extra] = line.trim().split(/\s+/);
      check(
        name && prefix && !extra && !names.has(name.toLowerCase()),
        "Use unique names and one prefix per row",
      );
      names.add(name.toLowerCase());
      return { name, prefix };
    });
  for (let auto of [false, true])
    for (let r of rows.filter((x) => x.prefix.startsWith("/") == auto)) {
      let a = subnet((auto ? "0.0.0.0" : "") + r.prefix);
      check(
        a.size >= 8 && a.n == a.start,
        "Align subnets and use at least eight addresses",
      );
      let start = auto ? root.start : a.start;
      if (auto)
        for (let u of used.sort((x, y) => x.start - y.start))
          if (start <= u.end && start + a.size > u.start)
            start = Math.ceil((u.end + 1) / a.size) * a.size;
      let end = start + a.size - 1;
      check(
        start >= root.start &&
          end <= root.end &&
          !used.some((u) => start <= u.end && end >= u.start),
        "Overlap or out of space at " + r.name,
      );
      used.push({ start, end });
      r.cidr = ip(start) + "/" + r.prefix.split("/")[1];
      r.size = a.size;
    }
  let total = rows.reduce((n, r) => n + r.size, 0);
  $("#meter").innerHTML =
    "<p>" +
    total +
    " / " +
    root.size +
    ' addresses allocated</p><progress max="' +
    root.size +
    '" value="' +
    total +
    '"></progress>';
  return {
    report:
      rows
        .map((r) => r.name + "   " + r.cidr + "   " + (r.size - 5) + " usable")
        .join("\n") +
      "\n\nRemaining: " +
      (root.size - total),
    properties: {
      addressSpace: { addressPrefixes: [s.Network] },
      subnets: rows.map((r) => ({
        name: r.name,
        properties: { addressPrefix: r.cidr },
      })),
    },
  };
}
function rules(s) {
  let rows = [...(s.rows || [])];
  if (s.Name) {
    check(
      /^\d+$/.test(s.Priority) && +s.Priority >= 100 && +s.Priority <= 4096,
      "Priority must be 100–4096",
    );
    check(
      s.Port == "*" ||
        (/^\d+(-\d+)?$/.test(s.Port) &&
          s.Port.split("-").every((x) => +x <= 65535) &&
          !(+s.Port.split("-")[0] > +s.Port.split("-")[1])),
      "Expected *, port or port range",
    );
    check(
      s.Source &&
        s.Destination &&
        !rows.some(
          (r) =>
            r.name.toLowerCase() == s.Name.toLowerCase() ||
            (r.properties.priority == s.Priority &&
              r.properties.direction == s.Direction),
        ),
      "Check addresses, unique name and direction priority",
    );
    rows.push({
      name: s.Name,
      properties: {
        protocol: s.Protocol,
        sourcePortRange: "*",
        destinationPortRange: s.Port,
        sourceAddressPrefix: s.Source,
        destinationAddressPrefix: s.Destination,
        access: s.Action,
        priority: +s.Priority,
        direction: s.Direction,
      },
    });
  }
  check(rows.length, "Enter a rule name");
  return rows;
}
function keepRule() {
  let s = state();
  s.rows = rules(s);
  s.Name = "";
  s.Priority = String(+s.Priority + 10);
  utility();
}
function sendNetwork() {
  let s = state(),
    v = page == 9,
    x = {
      type: types[keys[v ? 1 : 2]][0],
      name: v ? "vnet-core" : "nsg-app",
      apiVersion: "2023-11-01",
      location: "[parameters('location')]",
      properties: v ? plan(s).properties : { securityRules: rules(s) },
    };
  idx = items.push(asCustom(x)) - 1;
  go(0);
}
function costPicker() {
  return (
    '<label>Use a project resource<select onchange="pickCost(this.selectedIndex-1)"><option>Choose resource…</option>' +
    items
      .map((r) => "<option>" + esc(r.name + " · " + r.type) + "</option>")
      .join("") +
    "</select></label>"
  );
}
function pickCost(i) {
  if (i < 0) return;
  let s = state(),
    r = items[i];
  s.Region = region;
  s.Service =
    {
      "Linux virtual machine": "Virtual Machines",
      "Storage account": "Storage",
      "App Service plan": "Azure App Service",
      "SQL Database": "SQL Database",
    }[r.type] || r.type;
  s.SKU = r.Size || r.SKU || r.Replication || "";
  s["USD per hour"] = "";
  s.Quantity = "1";
  utility();
}
function cost(s) {
  let rate = s["USD per hour"],
    q = +s.Quantity,
    h = +s["Hours per month"];
  check(
    rate.trim() &&
      Number.isFinite(+rate) &&
      +rate >= 0 &&
      Number.isInteger(q) &&
      q > 0 &&
      h > 0 &&
      h <= 744,
    "Enter an hourly price, positive quantity and 1–744 hours",
  );
  return {
    name: s.Service + " " + s.SKU + " · " + s.Region + " × " + q,
    hour: +rate * q,
    month: +rate * q * h,
  };
}
function addCost() {
  let s = state();
  (s.rows ??= []).push(cost(s));
  s["USD per hour"] = "";
  utility();
}
async function rates() {
  let s = state(),
    target = $("#rates");
  target.textContent = "Fetching retail prices…";
  let filter = ["armRegionName", "serviceName", "armSkuName", "priceType"]
    .map(
      (k, i) =>
        k +
        " eq '" +
        [s.Region, s.Service, s.SKU, "Consumption"][i].replaceAll("'", "''") +
        "'",
    )
    .join(" and ");
  let url =
    "https://prices.azure.com/api/retail/prices?" +
    new URLSearchParams({ $filter: filter });
  try {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(10000) });
    } catch (e) {
      if (location.protocol != "https:") throw e;
      response = await fetch(
        "/api/prices?" +
          new URLSearchParams({
            region: s.Region,
            service: s.Service,
            sku: s.SKU,
          }),
        { signal: AbortSignal.timeout(10000) },
      );
    }
    let list = (await response.json()).Items.filter(
      (x) => x.unitOfMeasure == "1 Hour",
    );
    if (
      !list.every(
        (x) =>
          x.armRegionName === s.Region &&
          x.armSkuName === s.SKU &&
          x.serviceName === s.Service,
      )
    )
      return (target.textContent = "Selections changed. Look up rates again.");
    target.textContent = list.length
      ? "Select a meter"
      : "No matching hourly meters on first page";
    for (let x of list) {
      let b = document.createElement("button");
      b.textContent =
        x.productName + " · " + x.meterName + " $" + x.retailPrice;
      b.onclick = () => {
        if (
          x.armRegionName !== s.Region ||
          x.armSkuName !== s.SKU ||
          x.serviceName !== s.Service
        )
          return toast("Look up rates again");
        s["USD per hour"] = String(x.retailPrice);
        utility();
      };
      target.append(b);
    }
  } catch {
    target.innerHTML =
      "Lookup unavailable. " +
      link("Open retail prices", url) +
      " and enter the hourly rate manually.";
  }
}
function tagMap(s) {
  return Object.fromEntries(
    Object.entries(s).map(([k, v]) => [k.toLowerCase().replace(" ", ""), v]),
  );
}
function applyTags() {
  let t = tagMap(state());
  check(
    Object.values(t).every((v) => v && !v.includes(",")),
    "Enter values without commas",
  );
  tags = Object.entries(t)
    .map((a) => a.join("="))
    .join(",");
  go(0);
}
function toolOutput() {
  let s = state(),
    text = (t) => ({ "Result.txt": t });
  if (page == 9) {
    $("#meter").innerHTML = "";
    let a = plan(s);
    return { ...text(a.report), "properties.json": json(a.properties) };
  }
  if (page == 10)
    return { "properties.json": json({ securityRules: rules(s) }) };
  if (page == 11) {
    let rows = [...(s.rows || [])];
    if (!rows.length || s["USD per hour"]) rows.push(cost(s));
    let sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    return text(
      rows.map((r) => r.name + "   $" + r.month.toFixed(2) + "/mo").join("\n") +
        "\n\nHourly    $" +
        sum("hour").toFixed(4) +
        "\nMonthly   $" +
        sum("month").toFixed(2) +
        "\nAnnual    $" +
        (sum("month") * 12).toFixed(2),
    );
  }
  if (page == 12) {
    let suffix = Object.values(s)
      .join("-")
      .toLowerCase()
      .replace(/[^a-z0-9-]/g, "");
    return text(
      [
        "rg",
        "vnet",
        "nsg",
        "vm",
        "app",
        "plan",
        "law",
        "pip",
        "nic",
        "sql",
        "aks",
        "kv",
        "st",
        "acr",
      ]
        .map((k) =>
          ["st", "acr"].includes(k)
            ? (k + suffix.replaceAll("-", "")).slice(0, k == "st" ? 24 : 50)
            : k == "kv"
              ? ("kv-" + suffix).slice(0, 24).replace(/-+$/, "")
              : k + "-" + suffix,
        )
        .join("\n"),
    );
  }
  if (page == 13) return { "tags.json": json(tagMap(s)) };
  if (page == 14) {
    let a = s["Resource ID"].trim().replace(/\/$/, "").split("/");
    check(
      /^\/subscriptions\/[^/]+\/resourcegroups\/[^/]+\/providers\//i.test(
        a.join("/"),
      ) &&
        a.length >= 9 &&
        a.length % 2 &&
        a.slice(1).every(Boolean),
      "Expected a full resource ID",
    );
    return {
      "id.json": json({
        subscription: a[2],
        group: a[4],
        provider: a[6],
        type: a
          .slice(7)
          .filter((_, i) => !(i % 2))
          .join("/"),
        name: a.at(-1),
        parents: a.slice(8, -1).filter((_, i) => !(i % 2)),
      }),
    };
  }
  if (page == 15) {
    check(
      s.Document.length < 200000 &&
        !/(?:^|[\s,\[{])[&*][\w-]+/.test(s.Document),
      "Use a smaller document without YAML aliases",
    );
    let obj = jsyaml.load(s.Document, { schema: jsyaml.JSON_SCHEMA });
    check(obj !== undefined, "Enter a document");
    return {
      "document.json": json(obj),
      "document.yaml": jsyaml.dump(obj, { noRefs: true }),
    };
  }
  if (page == 16) {
    let a = Object.values(s);
    let info = a.map((v, i) => {
      let min = [0, 0, 1, 1, 0][i],
        max = [59, 23, 31, 12, 6][i];
      return (
        Object.keys(s)[i] +
        ": " +
        v
          .split(",")
          .map((part) => {
            let m = part.match(/^(\*|\d+)(?:-(\d+))?(?:\/(\d+))?$/);
            check(
              m &&
                (m[1] == "*" ? !m[2] : +m[1] >= min && +m[1] <= max) &&
                (!m[2] || (+m[2] >= +m[1] && +m[2] <= max)) &&
                (!m[3] || +m[3] > 0),
              "Invalid " + Object.keys(s)[i],
            );
            return (
              (m[1] == "*" ? "any" : m[1]) +
              (m[2] ? " through " + m[2] : "") +
              (m[3] ? " in steps of " + m[3] : "")
            );
          })
          .join(", ")
      );
    });
    return text(
      a.join(" ") +
        "\nTimer: 0 " +
        a.join(" ") +
        "\n\n" +
        info.join("\n") +
        "\nWeekday 0 = Sunday",
    );
  }
  if (page == 17) {
    let h = s["Lookback hours"],
      g = s["Group by"];
    check(
      [h, s.Limit].every((x) => /^[1-9]\d*$/.test(x)) &&
        [g, s.Column].every((x) => !x || /^[a-z_]\w*$/i.test(x)),
      "Check numeric limits and column names",
    );
    return {
      "query.kql":
        s.Table +
        "\n| where TimeGenerated >= ago(" +
        h +
        "h)" +
        (s.Column
          ? "\n| where " + s.Column + " == " + JSON.stringify(s.Equals)
          : "") +
        (g
          ? "\n| summarize count() by " + g
          : "\n| order by TimeGenerated desc") +
        "\n| take " +
        s.Limit,
    };
  }
  if (page == 18)
    return text(
      Object.entries(errors)
        .filter(
          ([k]) =>
            s.Message && s.Message.toLowerCase().includes(k.toLowerCase()),
        )
        .map(([k, v]) => [k, ...v].join("\n"))
        .join("\n\n") || "Supported codes:\n" + Object.keys(errors).join("\n"),
    );
  if (page == 19)
    return text(
      [s["Role A"], s["Role B"]]
        .map(
          (k) =>
            k +
            " • " +
            roles[k] +
            '\naz role definition list --name "' +
            k +
            '" --query "[].permissions"',
        )
        .join("\n\n") +
        "\n\nSearch results\n" +
        Object.entries(roles)
          .filter((a) =>
            a.join(" ").toLowerCase().includes(s.Search.toLowerCase()),
          )
          .map((a) => a.join(" — "))
          .join("\n"),
    );
  let data = JSON.parse(s["Provider data"] || "{}");
  return text(
    "az provider show --namespace " +
      s.Provider +
      " -o json\n\n" +
      [s["Region A"], s["Region B"]]
        .map(
          (r) =>
            r +
            " · Zones: " +
            (zoneSamples.includes(r) ? "listed (verify service)" : "verify") +
            "\n" +
            (data.resourceTypes || [])
              .filter((t) =>
                t.locations?.some(
                  (l) => l.toLowerCase().replaceAll(" ", "") == r,
                ),
              )
              .map((t) => t.resourceType)
              .join(", "),
        )
        .join("\n\n"),
  );
}
