let baseTemplate = null,
  importValues = {};
const button = (title, action, style = "btn") =>
  '<button class="' +
  style +
  '" onclick="' +
  action +
  '">' +
  esc(title) +
  "</button>";
const projectState = () => ({
  items,
  idx,
  region,
  group,
  tags,
  baseTemplate,
  importValues,
});
function restoreProject(s) {
  ({
    items,
    idx,
    region,
    group,
    tags,
    baseTemplate = null,
    importValues = {},
  } = s);
}
function attempt(fn) {
  try {
    return fn();
  } catch (e) {
    toast(e.message);
  }
}
function blobDownload(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function identify() {
  items.forEach((r) => (r.uid ??= Math.random().toString(36).slice(2)));
}
function dependency(uid) {
  let i = items.findIndex((r) => r.uid == uid);
  check(i >= 0, "Missing connected resource");
  let r = items[i],
    t = types[r.type][0];
  if (!t) {
    let x = JSON.parse(r["Resource JSON"]);
    let name = x.name.startsWith("[")
      ? x.name.slice(1, -1)
      : "'" + x.name.replaceAll("'", "''") + "'";
    return "[resourceId('" + x.type + "', " + name + ")]";
  }
  return "[resourceId('" + t + "', parameters('resource" + (i + 1) + "Name'))]";
}
function edges() {
  identify();
  return items.map((r, i) => {
    let ids = (r.after || []).map((u) => items.findIndex((a) => a.uid == u));
    if (r["Resource JSON"]) {
      let x;
      try {
        x = JSON.parse(r["Resource JSON"]);
      } catch {}
      if (Array.isArray(x?.dependsOn))
        for (let d of x.dependsOn) {
          let target = items.findIndex((a, j) => {
            if (j === i) return false;
            try {
              return (
                d === a.name ||
                String(d).replaceAll(", ", ",") ===
                  dependency(a.uid).replaceAll(", ", ",")
              );
            } catch {
              return false;
            }
          });
          if (target >= 0) ids.push(target);
        }
    }
    if (!baseTemplate)
      for (let [, n] of json(r).matchAll(/parameters\('resource(\d+)Name'\)/gi))
        if (+n != i + 1 && items[n - 1]) ids.push(n - 1);
    return [...new Set(ids)];
  });
}
function verifyGraph() {
  let graph = edges(),
    done = new Set();
  function visit(i, path) {
    if (done.has(i)) return;
    check(graph[i] && !path.includes(i), "Broken or circular dependency");
    graph[i].forEach((j) => visit(j, [...path, i]));
    done.add(i);
  }
  items.forEach((_, i) => visit(i, []));
}
function removeResource() {
  let n = idx + 1;
  if (edges().some((a, i) => i != idx && a.includes(idx)))
    return toast("Disconnect references to this resource first");
  items.splice(idx, 1);
  if (!baseTemplate)
    for (let r of items)
      for (let k of ["Resource JSON", "Properties JSON"])
        if (r[k])
          r[k] = r[k].replace(/parameters\('resource(\d+)Name'\)/g, (s, i) =>
            i > n ? "parameters('resource" + (i - 1) + "Name')" : s,
          );
  idx = 0;
  go(page);
}
function duplicate() {
  let r = structuredClone(items[idx]);
  delete r.uid;
  delete r.pos;
  r.name += "2";
  if (r["Resource JSON"]) {
    let x = JSON.parse(r["Resource JSON"]);
    check(!x.name.startsWith("["), "Duplicate literal names only");
    x.name += "2";
    r["Resource JSON"] = json(x);
  }
  idx = items.push(r) - 1;
  go(page);
}
function builderBar() {
  identify();
  return (
    '<div class="row actions">' +
    button("Designer", "go(7)") +
    button("Import", "importDialog()") +
    button("Duplicate", "attempt(duplicate)") +
    button("Analyze", "useBuilder()") +
    button("↓ ZIP", "bundle()", "primary") +
    "</div>"
  );
}
function importDialog() {
  modal(
    "Import classic ARM JSON",
    '<p>Replaces the current project with editable JSON resources. Save your project first. Omit secrets.</p><input type=file accept=".json" onchange="readTemplate(this)"><textarea id=paste placeholder="Paste template.json"></textarea><textarea id=params placeholder="Optional parameters.json"></textarea>' +
      button("Import project", "attempt(importProject)", "primary"),
  );
}
async function readTemplate(input) {
  if (input.files.length) $("#paste").value = await input.files[0].text();
}
function importProject() {
  let x = JSON.parse($("#paste").value),
    v = JSON.parse($("#params").value || "{}");
  check(
    Array.isArray(x.resources) &&
      x.resources.length &&
      x.resources.every((r) => r.name && r.type && r.apiVersion),
    "Expected classic ARM resources with names, types and API versions",
  );
  check(
    Object.keys(x.parameters || {}).every((k) =>
      /^[a-zA-Z_][a-zA-Z0-9_.-]*$/.test(k),
    ),
    "Use simple parameter names",
  );
  check(!x.languageVersion && !x.copy, "Use classic ARM JSON");
  let imported = x.resources.map((r) => ({
    ...fresh(keys[12]),
    name: r.name,
    "Resource JSON": json(r),
  }));
  check(
    Object.keys(v.parameters || {}).every((k) =>
      Object.hasOwn(x.parameters || {}, k),
    ),
    "Unexpected parameter in values file",
  );
  check(
    Object.values(v.parameters || {}).every(
      (p) => p && Object.hasOwn(p, "value"),
    ),
    "Supply plain parameter values only",
  );
  baseTemplate = x;
  importValues = v.parameters || {};
  items = imported;
  idx = 0;
  region =
    importValues.location?.value ||
    x.parameters?.location?.defaultValue ||
    regions[0];
  if (typeof region != "string" || region.startsWith("[")) region = regions[0];
  if (!regions.includes(region)) regions.push(region);
  dialog.close();
  go(0);
}
function exportsForProject() {
  let out = makeArm(),
    template = JSON.parse(out["template.json"]),
    values = JSON.parse(out["parameters.json"]);
  const params = Object.fromEntries(
    Object.entries(values.parameters).filter(([k]) => template.parameters[k]),
  );
  values.parameters = params;
  out["parameters.json"] = json(values);
  let missing = Object.entries(template.parameters)
    .filter(([k, v]) => !(k in params) && !("defaultValue" in v))
    .map(([k]) => k);
  const warning = missing.length
    ? "Supply required parameters: " + missing.join(", ")
    : "";
  let notes = [
    warning,
    ...new Set(out["template.json"].match(/<[^<>\n"]+>/g) || []),
  ].filter(Boolean);
  out["main.bicep"] =
    (warning ? "// " + warning + "\n" : "") +
    "var inputs = loadJsonContent('./parameters.json', 'parameters')\n\nmodule stack './template.json' = {\n  name: 'azurekit-stack'\n  params: {\n" +
    Object.keys(params)
      .map((k) =>
        /^[a-zA-Z_]\w*$/.test(k)
          ? "    " + k + ": inputs." + k + ".value"
          : "    '" +
            k.replaceAll("'", "\\'") +
            "': inputs['" +
            k.replaceAll("'", "\\'") +
            "'].value",
      )
      .join("\n") +
    "\n  }\n}";
  out["main.tf"] = `terraform {
  required_providers {
    azurerm = { source = "hashicorp/azurerm", version = "~> 4.0" }
  }
}
provider "azurerm" {
  features {}
}
resource "azurerm_resource_group_template_deployment" "stack" {
  name                = "azurekit-stack"
  resource_group_name = "${group}"
  deployment_mode     = "Incremental"
  template_content    = file("${"\${path.module}"}/template.json")
  parameters_content  = jsonencode(jsondecode(file("${"\${path.module}"}/parameters.json")).parameters)
}
`;
  for (let env of ["dev", "test", "prod"]) {
    let envValues = structuredClone(values);
    if (envValues.parameters.azureKitEnvironment)
      envValues.parameters.azureKitEnvironment.value = env;
    for (let [k, p] of Object.entries(envValues.parameters))
      if (/^resource\d+Name$/.test(k) && typeof p.value == "string") {
        let type = items[+k.match(/\d+/)[0] - 1]?.type;
        if (baseTemplate?.parameters?.[k] || !types[type]?.[0]) continue;
        let join = ["Storage account", "Container registry"].includes(type)
          ? ""
          : "-";
        let token = /(^|-)(dev|prod|test)(?=-|$)/i;
        p.value = p.value
          .split("/")
          .map((part) =>
            token.test(part)
              ? part.replace(token, "$1" + env)
              : part + join + env,
          )
          .join("/");
      }
    out[env + ".parameters.json"] = json(envValues);
  }
  out["Review.txt"] = [
    notes.length
      ? "Complete before validation: " + notes.join(", ")
      : "Review resource names and configuration.",
    "Environment files replace or append dev/test/prod in generated names. Custom resource names stay unchanged. Check unique names, tags and scopes before use. Copy the chosen file to parameters.json.",
    "Keep template.json and parameters.json alongside the Bicep and Terraform entry points. Use plain parameter values. Check your Azure context and review what-if or terraform plan.",
  ].join("\n");
  return out;
}
async function bundle() {
  try {
    let z = new JSZip();
    for (let [k, v] of Object.entries(exportsForProject()))
      z.file({ "Azure CLI": "deploy.sh", PowerShell: "deploy.ps1" }[k] || k, v);
    z.file("architecture.svg", diagram(false));
    blobDownload("azurekit.zip", await z.generateAsync({ type: "blob" }));
  } catch (e) {
    toast(e.message);
  }
}
function diagram(interactive = true) {
  const graph = edges(),
    pos = items.map(
      (r, i) => r.pos || [22 + (i % 3) * 230, 24 + Math.floor(i / 3) * 122],
    );
  let width = Math.max(704, ...pos.map((p) => p[0] + 214)),
    height = Math.max(310, ...pos.map((p) => p[1] + 94));
  let lines = graph
    .map((list, i) =>
      list
        .map((j) => {
          let [x, y] = pos[j],
            [a, b] = pos[i];
          return (
            '<path d="M' +
            (x + 94) +
            " " +
            (y + 32) +
            " L" +
            (a + 94) +
            " " +
            (b + 32) +
            '" stroke="#5285dd" stroke-width="2" marker-mid="url(#arrow)"/>'.replace(
              " L",
              " L" + ((x + a) / 2 + 94) + " " + ((y + b) / 2 + 32) + " L",
            )
          );
        })
        .join(""),
    )
    .join("");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '" viewBox="0 0 ' +
    width +
    " " +
    height +
    '"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="4" refY="3" orient="auto"><path fill="#5285dd" d="M0 0L6 3L0 6Z"/></marker></defs>' +
    lines +
    items
      .map(
        (r, i) =>
          "<g " +
          (interactive ? 'data-node="' + i + '"' : "") +
          ' transform="translate(' +
          pos[i].join(" ") +
          ')"><rect width="188" height="64" rx="11" fill="#fff" stroke="' +
          (i == idx ? "#225eea" : "#c2d3ec") +
          '" stroke-width="2"/><text x="12" y="24" font-family="Arial" font-weight="bold" font-size="13" fill="#174ec4">' +
          (i + 1) +
          " · " +
          esc(r.type.slice(0, 22)) +
          '</text><text x="12" y="46" font-family="monospace" font-size="12" fill="#374863">' +
          esc(r.name.slice(0, 22)) +
          "</text></g>",
      )
      .join("") +
    "</svg>"
  );
}
function designer() {
  identify();
  for (let r of items)
    if (r["Resource JSON"])
      try {
        let x = JSON.parse(r["Resource JSON"]);
        if (typeof x.name == "string") r.name = x.name;
      } catch {}
  let r = items[idx];
  $("#work").innerHTML =
    '<div class=card><div class="bar">' +
    button("Add resource", "addNode()", "primary") +
    "<select id=nodeType draggable=true>" +
    options(keys, keys[0]) +
    "</select>" +
    button("Edit selected", "go(0)") +
    button("Estimate project", "go(11)") +
    button("Analyze", "useBuilder()") +
    button(
      "SVG",
      "blobDownload('architecture.svg',new Blob([diagram(false)],{type:'image/svg+xml'}))",
    ) +
    button("PNG", "png()") +
    button("↓ ZIP", "bundle()") +
    "</div><div id=canvas>" +
    diagram() +
    "</div><div class=pad><h2>" +
    esc(r.name) +
    " · Deploy after</h2><p>Select prerequisites. Arrows point to dependents. Property references are inferred for generated names. Configure service connections in the builder.</p><div class=row>" +
    items
      .map((a, i) =>
        i == idx
          ? ""
          : button(
              (r.after?.includes(a.uid) ? "✓ " : "+ ") + (i + 1) + " " + a.name,
              "toggleEdge(" + i + ")",
            ),
      )
      .join("") +
    "</div></div></div>";
  let c = $("#canvas");
  c.ondragover = (e) => e.preventDefault();
  c.ondrop = (e) => {
    e.preventDefault();
    addNode(point(e));
  };
  function point(e) {
    let box = c.firstChild.getBoundingClientRect();
    return [
      Math.max(4, Math.round(e.clientX - box.left - 94)),
      Math.max(4, Math.round(e.clientY - box.top - 32)),
    ];
  }
  c.onpointerdown = (e) => {
    let g = e.target.closest("g");
    if (!g) return;
    idx = +g.dataset.node;
    c.setPointerCapture(e.pointerId);
    c.onpointermove = (e) => {
      let p = (items[idx].pos = point(e));
      g.setAttribute("transform", "translate(" + p.join(" ") + ")");
    };
    c.onpointerup = c.onpointercancel = () => {
      c.onpointermove = null;
      designer();
    };
  };
}
function toggleEdge(i) {
  let a = (items[idx].after ??= []),
    u = items[i].uid;
  if (a.includes(u)) a.splice(a.indexOf(u), 1);
  else {
    a.push(u);
    try {
      verifyGraph();
    } catch (e) {
      a.pop();
      toast(e.message);
    }
  }
  designer();
}
function addNode(pos) {
  let r = fresh($("#nodeType").value);
  if (items.some((x) => x.name == r.name)) r.name += items.length + 1;
  r.pos = pos;
  idx = items.push(r) - 1;
  designer();
}
function png() {
  let img = new Image();
  img.onload = () => {
    let c = document.createElement("canvas");
    c.width = img.width * 2;
    c.height = img.height * 2;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => blobDownload("architecture.png", b));
  };
  img.src =
    "data:image/svg+xml;charset=utf-8," + encodeURIComponent(diagram(false));
}
