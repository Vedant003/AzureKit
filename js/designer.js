// Designer metadata lives on the project records and stays out of ARM properties.
const diagramIcons = {
  "Linux virtual machine": "Virtual-Machine",
  "Storage account": "Storage-Accounts",
  "Virtual network": "Virtual-Networks",
  "Network security group": "Network-Security-Groups",
  "Public IP address": "Public-IP-Addresses",
  "Route table": "Route-Tables",
  "Key vault": "Key-Vaults",
  "Managed identity": "Entra-Managed-Identities",
  "Managed disk": "Disks",
  "Container registry": "Container-Registries",
  "Log Analytics workspace": "Log-Analytics-Workspaces",
  "App Service plan": "App-Service-Plans",
  "Web app": "App-Services",
  "Azure Functions": "Function-Apps",
  AKS: "Kubernetes-Services",
  "SQL server": "SQL-Server",
  "SQL Database": "SQL-Database",
  "Container Apps environment": "Container-Apps-Environments",
  "Container App": "Worker-Container-App",
  "Network interface": "Network-Interfaces",
  "Private Endpoint": "Private-Endpoints",
  "Load Balancer": "Load-Balancers",
  "Application Gateway": "Application-Gateways",
  "Azure Firewall": "Firewalls",
  Bastion: "Bastions",
  "API Management": "API-Management-Services",
  "Application Insights": "Application-Insights",
  "Azure Backup vault": "Recovery-Services-Vaults",
  "Static Web App": "Static-Apps",
};
function service(r) {
  if (r["Resource JSON"])
    try {
      const x = JSON.parse(r["Resource JSON"]);
      return (
        keys.find(
          (k) =>
            types[k][0] && types[k][0].toLowerCase() === x.type.toLowerCase(),
        ) || r.type
      );
    } catch {}
  return r.type;
}
function serviceImage(type) {
  return architectureIcons[diagramIcons[type]];
}
const planner = { scale: 1, mode: "", history: [], future: [], plan: false };
function resetDesigner() {
  Object.assign(planner, {
    scale: 1,
    mode: "",
    history: [],
    future: [],
    plan: false,
  });
}
function snapshot() {
  return structuredClone({ items, idx });
}
function remember() {
  planner.history.push(snapshot());
  if (planner.history.length > 30) planner.history.shift();
  planner.future = [];
  const undo = $(".designTools [title=Undo]"),
    redo = $(".designTools [title=Redo]");
  if (undo) undo.disabled = false;
  if (redo) redo.disabled = true;
}
function rewind(redo = false) {
  let [from, to] = redo
    ? [planner.future, planner.history]
    : [planner.history, planner.future];
  if (!from.length) return;
  to.push(snapshot());
  ({ items, idx } = from.pop());
  planner.mode = "";
  designer();
}
const nodeW = 212,
  nodeH = 86;
function locationOf(i) {
  return items[i].pos || [36 + (i % 3) * 280, 40 + Math.floor(i / 3) * 144];
}
function emptySlot() {
  for (let slot = 0; ; slot++) {
    let x = 36 + (slot % 3) * 280,
      y = 40 + Math.floor(slot / 3) * 144;
    if (
      !items.some((_, i) => {
        let [a, b] = locationOf(i);
        return Math.abs(a - x) < nodeW + 12 && Math.abs(b - y) < nodeH + 12;
      })
    )
      return [x, y];
  }
}
function phases(graph) {
  let result = [],
    remaining = new Set(items.map((_, i) => i));
  while (remaining.size) {
    const ready = [...remaining].filter((i) =>
      graph[i].every((j) => items[j] && !remaining.has(j)),
    );
    if (!ready.length) return null;
    ready.forEach((i) => remaining.delete(i));
    result.push(ready);
  }
  return result;
}
function arrange() {
  let waves = phases(edges());
  if (!waves) return toast("Resolve missing or circular dependencies first");
  remember();
  if (waves.length === 1) items.forEach((r) => delete r.pos);
  else {
    let count = Math.max(...waves.map((a) => a.length));
    waves.forEach((a, col) =>
      a.forEach(
        (i, row) =>
          (items[i].pos = [
            36 + col * 320,
            40 + 144 * (row + (count - a.length) / 2),
          ]),
      ),
    );
  }
  designer();
  zoom("fit");
}
function plannedFlows() {
  return items.flatMap((r, i) =>
    (r.flows || [])
      .map((f) => ({
        from: i,
        to: items.findIndex((x) => x.uid === f.to),
        label: f.label,
      }))
      .filter((f) => f.to >= 0),
  );
}
function trimLabel(s, n) {
  s = String(s || "");
  return esc(s.length > n ? s.slice(0, n - 1) + "…" : s);
}
function diagram(interactive = true) {
  const graph = edges(),
    positions = items.map((_, i) => locationOf(i));
  const width = Math.max(
      interactive ? 740 : 345,
      ...positions.map(([x]) => x + nodeW + 48),
    ),
    height = Math.max(
      interactive ? 404 : 1,
      ...positions.map(([, y]) => y + nodeH + 58),
    );
  function wire(from, to, label = null) {
    if (!positions[from] || !positions[to]) return "";
    let [x, y] = positions[from],
      [a, b] = positions[to],
      flow = label !== null;
    let dx = a - x,
      dy = b - y,
      side = Math.abs(dx) > Math.abs(dy) * 1.3;
    let sx = side ? (Math.sign(dx) * nodeW) / 2 : 0,
      sy = side ? 0 : (Math.sign(dy) * nodeH) / 2;
    let shift = flow ? 12 : -7;
    let x1 = x + nodeW / 2 + sx + (side ? 0 : shift),
      y1 = y + nodeH / 2 + sy + (side ? shift : 0);
    let x2 = a + nodeW / 2 - sx + (side ? 0 : shift),
      y2 = b + nodeH / 2 - sy + (side ? shift : 0);
    let cx = (x1 + x2) / 2,
      cy = (y1 + y2) / 2;
    let color = flow ? "#087f77" : "#4274d8";
    return (
      `<path d="M${x1} ${y1} C${side ? cx : x1} ${side ? y1 : cy} ${side ? cx : x2} ${side ? y2 : cy} ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="2" ${flow ? 'stroke-dasharray="6 4"' : ""} marker-end="url(#${flow ? "traffic" : "deploy"})"/>` +
      (label
        ? `<text x="${cx}" y="${cy - 6}" text-anchor="middle" font-size="11" font-weight="bold" stroke="#f7faff" stroke-width="4" paint-order="stroke" fill="#076660">${trimLabel(label, 16)}</text>`
        : "")
    );
  }
  let lines =
    graph.map((a, i) => a.map((j) => wire(j, i)).join("")).join("") +
    plannedFlows()
      .map((f) => wire(f.from, f.to, f.label))
      .join("");
  const nodes = items
    .map((r, i) => {
      let type = service(r),
        src = serviceImage(type),
        active = interactive && idx === i;
      let meta =
        r.Size ||
        r.Replication ||
        r.SKU ||
        r["Address space"] ||
        (r["Disk size (GiB)"] && r["Disk size (GiB)"] + " GiB") ||
        region;
      return `<g ${interactive ? 'data-node="' + i + '" tabindex="0" role="button" aria-label="' + esc(r.name) + '"' : ""} transform="translate(${positions[i].join(" ")})">
<title>${esc(type)} · ${esc(r.name)}</title>
<rect y="3" width="212" height="86" rx="12" fill="#dbe6f6" opacity=".6"/>
<rect width="212" height="86" rx="12" fill="white" stroke="${active ? "#245fee" : "#bbcde6"}" stroke-width="${active ? 2 : 1}"/>
${src ? '<image x="13" y="15" width="33" height="33" href="' + src + '"/>' : '<text x="13" y="38" fill="#245fee">{ }</text>'}
<text x="55" y="24" font-size="11" fill="#516884">${trimLabel(type, 25)}</text>
<text x="55" y="44" font-size="14" fill="#122c52" font-weight="bold">${trimLabel(r.name, 19)}</text>
<path d="M12 55H200" stroke="#edf1f9"/>
<text x="14" y="74" font-size="11" fill="#325389">${trimLabel(meta, 24)}</text>
<text x="199" y="74" font-size="11" fill="#58718d" text-anchor="end">${i + 1}</text>
</g>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" font-family="Arial,sans-serif" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${["deploy", "traffic"].map((name, i) => `<marker id="${name}" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto"><path fill="${i ? "#087f77" : "#4274d8"}" d="M0 0L6 3L0 6Z"/></marker>`).join("")}</defs>${lines}${nodes}${interactive ? "" : `<text x="16" y="${height - 14}" font-size="12" fill="#315384">Solid: deployment order · Dashed: planned traffic only</text>`}</svg>`;
}
function zoom(amount) {
  const c = $("#canvas"),
    s = c.firstElementChild;
  let { width, height } = s.viewBox.baseVal;
  planner.scale =
    amount === "fit"
      ? Math.min(1, (c.clientWidth - 6) / width, (c.clientHeight - 6) / height)
      : Math.min(2, Math.max(0.2, planner.scale + amount));
  s.style.width = width * planner.scale + "px";
  s.style.height = height * planner.scale + "px";
  $("#scale").textContent = Math.round(planner.scale * 100) + "%";
}
function addNode(pos, type = $("#nodeType").value) {
  if (!keys.includes(type)) return;
  remember();
  const r = fresh(type),
    base = r.name;
  let i = 2;
  while (items.some((x) => x.name === r.name)) r.name = base + i++;
  r.pos = pos || emptySlot();
  idx = items.push(r) - 1;
  planner.mode = "";
  planner.plan = false;
  designer();
  const c = $("#canvas");
  c.scrollLeft = (r.pos[0] + 106) * planner.scale - c.clientWidth / 2;
  c.scrollTop = (r.pos[1] + 43) * planner.scale - c.clientHeight / 2;
}
function toggleEdge(i) {
  if (i === idx) return;
  const r = items[idx],
    u = items[i].uid;
  if (!r.after?.includes(u) && edges()[idx].includes(i))
    return toast("Edit the source reference in the builder");
  remember();
  const a = (r.after ??= []);
  if (a.includes(u)) a.splice(a.indexOf(u), 1);
  else {
    a.push(u);
    try {
      verifyGraph();
    } catch (e) {
      a.pop();
      planner.history.pop();
      toast(e.message);
    }
  }
  designer();
}
function selectNode(i) {
  let mode = planner.mode;
  planner.mode = "";
  planner.plan = false;
  if (mode && i !== idx) {
    if (mode === "deploy") {
      const source = idx;
      idx = i;
      if (edges()[i].includes(source)) toast("Dependency already present");
      else return toggleEdge(source);
    } else {
      let r = items[idx];
      if (!r.flows?.some((f) => f.to === items[i].uid)) {
        remember();
        (r.flows ??= []).push({ to: items[i].uid, label: "Traffic" });
      }
    }
  } else idx = i;
  designer();
}
function changeMode(mode) {
  planner.mode = planner.mode === mode ? "" : mode;
  planner.plan = false;
  designer();
}
function changeNode(key, value) {
  if (items[idx][key] === value) return;
  items[idx][key] = value;
  redraw();
}
function redraw() {
  $("#canvas").innerHTML = diagram();
  zoom(0);
}
function copyNode() {
  remember();
  let pos = emptySlot();
  try {
    duplicate();
    items[idx].pos = pos;
    delete items[idx].flows;
    designer();
  } catch (e) {
    planner.history.pop();
    toast(e.message);
  }
}
function deleteNode() {
  if (items.length < 2) return toast("Keep at least one resource");
  if (edges().some((a) => a.includes(idx)))
    return toast("Disconnect dependencies first");
  remember();
  const uid = items[idx].uid;
  for (let r of items)
    if (r.flows) r.flows = r.flows.filter((f) => f.to !== uid);
  planner.mode = "";
  removeResource();
}
function downloadPlan() {
  const graph = edges();
  const waves = phases(graph);
  const inventory = items.map((r, i) => ({
    id: i + 1,
    name: r.name,
    service: service(r),
    stage: waves ? waves.findIndex((a) => a.includes(i)) + 1 : null,
    prerequisites: graph[i].map((j) => j + 1),
    notes: r.notes || "",
    monthlyUSD:
      r.monthly?.trim() && Number.isFinite(+r.monthly) && +r.monthly >= 0
        ? +r.monthly
        : null,
  }));
  const traffic = plannedFlows().map(({ from, to, label }) => ({
    from: from + 1,
    to: to + 1,
    label,
  }));
  const summary = {
    group,
    region,
    inventory,
    plannedTraffic: traffic,
    estimatedMonthlyUSD: inventory.reduce((n, r) => n + (r.monthlyUSD || 0), 0),
    unpriced: inventory.filter((r) => r.monthlyUSD === null).length,
  };
  blobDownload(
    "architecture-plan.json",
    new Blob([json(summary)], { type: "application/json" }),
  );
}
function planPanel() {
  let waves = phases(edges()),
    issues = [];
  let total = 0,
    priced = 0;
  items.forEach((r, i) => {
    const warn = (msg) =>
      issues.push(button(i + 1 + " · " + msg, "selectNode(" + i + ")", "pick"));
    if (!r.name.trim()) warn("Missing name");
    if (items.slice(0, i).some((x) => x.name === r.name && x.type === r.type))
      warn("Duplicate name");
    if (r.type === "Linux virtual machine") {
      if (!r["Existing unused NIC resource ID"]) warn("Add NIC resource ID");
      if (!r["SSH public key"]) warn("Add SSH public key");
    }
    for (let key of ["Resource JSON", "Properties JSON"])
      if (r[key] !== undefined) {
        try {
          JSON.parse(r[key]);
          if (/<[^<>]+>|replace-me/.test(r[key]))
            warn("Replace example values");
        } catch {
          warn("Invalid JSON");
        }
      }
    if (r.monthly?.trim() && Number.isFinite(+r.monthly) && +r.monthly >= 0) {
      total += +r.monthly;
      priced++;
    }
  });
  let message = "";
  try {
    makeArm();
  } catch (e) {
    message = esc(e.message);
  }
  return `<h2>Deployment order</h2><p>Based on dependencies only.</p>${waves ? waves.map((ids, i) => "<h3>Stage " + (i + 1) + "</h3>" + ids.map((j) => button(items[j].name, "selectNode(" + j + ")", "pick")).join("")).join("") : "<p>Resolve broken links or cycles.</p>"}
<h3>Monthly budget</h3><strong>$${total.toFixed(2)} USD</strong><p>${priced} of ${items.length} resources estimated manually.</p>
${button("Download plan with notes", "downloadPlan()", "badge")}
<h3>Configuration review</h3>${issues.join("")}<p>${message || "Run the analyzer for additional checks."}</p>${button("Analyze template", "useBuilder()")}`;
}
function inspector() {
  let r = items[idx],
    graph = edges(),
    src = serviceImage(service(r));
  let fields = types[r.type][0]
    ? field("Resource name", r.name, null, "changeNode('name',this.value)")
    : "";
  for (const [key, v] of Object.entries(types[r.type][3])) {
    if (key.endsWith("JSON")) continue;
    fields += field(
      key,
      r[key],
      Array.isArray(v) ? v : null,
      "changeNode('" + key + "',this.value)",
    );
  }
  let incoming = graph[idx]
    .map((i) =>
      items[i]
        ? button(
            (r.after?.includes(items[i].uid) ? "× " : "↗ ") + items[i].name,
            "toggleEdge(" + i + ")",
            "pick",
          )
        : "Missing reference",
    )
    .join("");
  let flows = (r.flows || [])
    .map((f, i) => {
      const target = items.find((a) => a.uid === f.to);
      return `<div class="flowRow"><label>To ${esc(target?.name || "missing target")}<input maxlength="48" aria-label="Traffic label" value="${esc(f.label)}" oninput="items[idx].flows[${i}].label=this.value;redraw()" ></label>${button("×", "remember();items[idx].flows.splice(" + i + ",1);designer()")}</div>`;
    })
    .join("");
  return `<div class="selection">${src ? '<img alt="" width="28" height="28" src="' + src + '">' : ""}<strong>${esc(service(r))}</strong></div>
${fields}${button("Full configuration →", "go(0)", "badge")}
<h3>Deploy after</h3>${incoming || "<p>No prerequisites</p>"}
${items.length > 1 ? '<select aria-label="Add prerequisite" onchange="if(this.value)toggleEdge(+this.value)"><option value="">Add prerequisite…</option>' + items.map((a, i) => (i === idx || graph[idx].includes(i) ? "" : '<option value="' + i + '">' + esc(a.name) + "</option>")).join("") + "</select>" : ""}
<h3>Planned traffic</h3>${flows || "<p>Select Traffic, then a destination.</p>"}
<h3>Planning notes</h3><label>Monthly estimate (USD)<input type="number" min="0" step="0.01" value="${esc(r.monthly || "")}"  oninput="items[idx].monthly=this.value"></label>
<textarea aria-label="Planning notes" placeholder="Purpose, owner or open questions"  oninput="items[idx].notes=this.value">${esc(r.notes || "")}</textarea>
<div class="row">${button("Duplicate", "copyNode()")}${button("Remove", "deleteNode()")}</div>`;
}
function designer() {
  identify();
  const previous = $("#canvas"),
    sx = previous?.scrollLeft || 0,
    sy = previous?.scrollTop || 0;
  for (let r of items)
    if (r["Resource JSON"])
      try {
        let x = JSON.parse(r["Resource JSON"]);
        if (typeof x.name === "string") r.name = x.name;
      } catch {}
  const quick = [
    ["Linux virtual machine", "VM"],
    ["Storage account", "Storage"],
    ["Virtual network", "VNet"],
    ["Managed disk", "Disk"],
    ["Network security group", "NSG"],
    ["SQL Database", "SQL"],
    ["Key vault", "Vault"],
    ["Load Balancer", "Balancer"],
  ];
  const count = edges().reduce((sum, a) => sum + a.length, 0);
  const mode = planner.mode;
  $("#work").innerHTML = `<div class="card designer">
<div class="designHead"><div><strong>${esc(group)}</strong> · ${esc(region)}<p>${items.length} resource${items.length === 1 ? "" : "s"} · ${count} dependenc${count === 1 ? "y" : "ies"} · ${plannedFlows().length} traffic flow${plannedFlows().length === 1 ? "" : "s"}</p></div>
<div class="row">${button(document.body.classList.contains("widePlan") ? "Exit focus" : "Focus", "focusPlan()")}${button("Estimate", "go(11)")}${button("SVG", "blobDownload('architecture.svg',new Blob([diagram(false)],{type:'image/svg+xml'}))")}${button("PNG", "png()")}${button("↓ ZIP", "bundle()", "primary")}</div></div>
<div class="palette">${quick.map(([type, title]) => `<button draggable="true" data-type="${type}" title="Add ${type}" onclick="addNode(null,'${type}')"><img draggable="false" width="25" height="25" src="${serviceImage(type)}" alt="">${title}</button>`).join("")}
<div class="more"><select aria-label="Resource type" id="nodeType">${options(keys, keys[0])}</select>${button("+ Add", "addNode()", "badge")}</div></div>
<div class="designBody"><div class="drawing">
<div class="designTools"><button aria-label="Undo" title="Undo" ${planner.history.length ? "" : "disabled"} onclick="rewind()">↶ Undo</button><button aria-label="Redo" title="Redo" ${planner.future.length ? "" : "disabled"} onclick="rewind(true)">↷ Redo</button>
${button("Auto layout", "arrange()")}${button("Dependency", "changeMode('deploy')", mode === "deploy" ? "primary" : "btn")}${button("Traffic", "changeMode('flow')", mode === "flow" ? "primary" : "btn")}
<div class="zoom">${button("−", "zoom(-.15)", "")}<span id="scale"></span>${button("+", "zoom(.15)", "")}${button("Fit", "zoom('fit')", "")}</div></div>
<div class="guide">${mode ? "From " + esc(items[idx].name) + " → select " + (mode === "deploy" ? "a resource to deploy afterwards." : "a traffic destination.") + button("Cancel", "changeMode('')", "badge") : "Click or drag a service to add it. Select a node to connect or configure it."}</div>
<div id="canvas">${diagram()}</div>
<div class="legend"><span>⟶ Deployment order</span><span>⇢ Planned traffic</span><p>Traffic arrows are annotations. Configure access and network wiring separately.</p></div></div>
<div class="sidePlan"><div class="designTabs">${button("Resource", "planner.plan=false;designer()", planner.plan ? "" : "active")}${button("Plan", "planner.plan=true;designer()", planner.plan ? "active" : "")}</div><div class="details">${planner.plan ? planPanel() : inspector()}</div></div></div></div>`;
  const c = $("#canvas");
  let editing;
  $(".details").addEventListener(
    "input",
    (e) => {
      if (editing !== e.target) remember();
      editing = e.target;
    },
    true,
  );
  $(".details").addEventListener("focusout", () => (editing = null));
  zoom(0);
  c.scrollLeft = sx;
  c.scrollTop = sy;
  document
    .querySelectorAll(".palette [data-type]")
    .forEach(
      (b) =>
        (b.ondragstart = (e) =>
          e.dataTransfer.setData("application/azurekit", b.dataset.type)),
    );
  c.ondragover = (e) => e.preventDefault();
  c.ondrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData("application/azurekit");
    if (!type) return;
    let box = c.firstElementChild.getBoundingClientRect();
    addNode(
      snap(
        (e.clientX - box.left) / planner.scale - nodeW / 2,
        (e.clientY - box.top) / planner.scale - nodeH / 2,
      ),
      type,
    );
  };
  c.onkeydown = (e) => {
    const g = e.target.closest("[data-node]");
    if (g && ["Enter", " "].includes(e.key)) {
      e.preventDefault();
      selectNode(+g.dataset.node);
    }
  };
  c.onpointerdown = (e) => {
    if (e.button !== 0) return;
    let g = e.target.closest("[data-node]"),
      i = g ? +g.dataset.node : null;
    let start = g ? locationOf(i) : [c.scrollLeft, c.scrollTop],
      moved = false;
    c.setPointerCapture(e.pointerId);
    c.onpointermove = (move) => {
      let dx = move.clientX - e.clientX,
        dy = move.clientY - e.clientY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      if (!moved && g) remember();
      moved = true;
      if (!g) {
        c.scrollLeft = start[0] - dx;
        c.scrollTop = start[1] - dy;
        return;
      }
      idx = i;
      planner.mode = "";
      planner.plan = false;
      items[i].pos = snap(
        start[0] + dx / planner.scale,
        start[1] + dy / planner.scale,
      );
      redraw();
    };
    c.onpointerup = c.onpointercancel = (end) => {
      c.onpointermove = c.onpointerup = c.onpointercancel = null;
      if (!moved && g && end.type === "pointerup") selectNode(i);
      else if (g) designer();
    };
  };
}
function snap(x, y) {
  return [x, y].map((a) => Math.max(12, Math.round(a / 12) * 12));
}

function focusPlan() {
  document.body.classList.toggle("widePlan");
  designer();
  zoom("fit");
}
document.addEventListener("keydown", (event) => {
  if (page !== 7 || dialog.open || event.key !== "Escape") return;
  if (planner.mode) changeMode("");
  else if (document.body.classList.contains("widePlan")) focusPlan();
});
