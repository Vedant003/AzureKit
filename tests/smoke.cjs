const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  let browser = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
  });
  try {
    let p = await browser.newPage(),
      errors = [];
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e);
    });
    await p.goto(
      require("node:url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    console.log(await p.title());
    p.setDefaultTimeout(5000);
    await p
      .locator("nav")
      .getByText("Bicep Generator", { exact: true })
      .click();
    assert.equal(await p.locator("h1").innerText(), "Bicep Generator");
    assert.match(
      await p.locator("pre").innerText(),
      /module stack '.\/template.json'/,
    );
    const downloadBicep = p.waitForEvent("download");
    await p.getByText("Bicep ZIP", { exact: true }).click();
    const bicepFile = await downloadBicep;
    assert.equal(bicepFile.suggestedFilename(), "azurekit-bicep.zip");
    const bicepZip = await require("../vendor/zip.js").loadAsync(
      require("node:fs").readFileSync(await bicepFile.path()),
    );
    assert.deepEqual(Object.keys(bicepZip.files).sort(), [
      "Review.txt",
      "main.bicep",
      "parameters.json",
      "template.json",
    ]);
    if (process.env.EXAMPLE)
      await bicepFile.saveAs(process.env.EXAMPLE + "/bicep.zip");
    await p.keyboard.press("Control+k");
    await p.locator("#q").fill("Bicep Generator");
    await p.locator("#results button").click();
    assert.equal(await p.locator("h1").innerText(), "Bicep Generator");
    await p
      .locator("nav")
      .getByText("Terraform Generator", { exact: true })
      .click();
    assert.equal(await p.locator("h1").innerText(), "Terraform Generator");
    assert.match(
      await p.locator("pre").innerText(),
      /azurerm_resource_group_template_deployment/,
    );
    const dl = p.waitForEvent("download");
    await p.getByText("Terraform ZIP", { exact: true }).click();
    const archive = await dl;
    const tf = await require("../vendor/zip.js").loadAsync(
      require("node:fs").readFileSync(await archive.path()),
    );
    assert.deepEqual(Object.keys(tf.files).sort(), [
      "Review.txt",
      "main.tf",
      "parameters.json",
      "template.json",
    ]);
    await p.keyboard.press("Control+k");
    await p.locator("#q").fill("Terraform Generator");
    await p.locator("#results button").click();
    assert.equal(await p.locator("h1").innerText(), "Terraform Generator");
    await p.evaluate(() => {
      for (let i = 0; i < titles.length; i++) {
        go(i);
        if (!document.querySelector("#work").innerText) throw Error(titles[i]);
      }
      for (let i = 0; i < blueprints.length; i++) {
        blueprint(i);
        go(0);
        if (!files["main.tf"] && i != 2)
          throw Error(i + " " + JSON.stringify(files));
      }
      for (let i = 0; i < 4; i++) {
        starter(i);
        exportsForProject();
      }
      for (let t of keys) {
        if ([keys[11], keys[12]].includes(t)) continue;
        items = [fresh(t)];
        exportsForProject();
      }
    });
    console.log(
      await p.evaluate(() => {
        let a = [];
        for (let i = 9; i <= 20; i++) {
          go(i);
          a.push([i, Object.values(files)[0].slice(0, 45)]);
        }
        return a;
      }),
    );
    await p.evaluate(() => {
      go(0);
      resetPage();
    });
    let downloaded = p.waitForEvent("download");
    await p.getByText("↓ ZIP", { exact: true }).click();
    let zip = await downloaded;
    assert.equal(zip.suggestedFilename(), "azurekit.zip");
    let contents = await require("../vendor/zip.js").loadAsync(
      require("node:fs").readFileSync(await zip.path()),
    );
    for (let name of [
      "architecture.svg",
      "template.json",
      "main.tf",
      "main.bicep",
      "deploy.sh",
      "deploy.ps1",
    ])
      assert(contents.file(name));
    let out = await p.evaluate(() => exportsForProject());
    for (let f of ["main.tf", "main.bicep", "template.json", "parameters.json"])
      if (process.env.EXAMPLE)
        require("node:fs").writeFileSync(process.env.EXAMPLE + "/" + f, out[f]);
    assert.notEqual(out["prod.parameters.json"], out["dev.parameters.json"]);
    await p.locator("#save").click();
    await p.getByText("Save item", { exact: true }).click();
    await p.evaluate(() => go(5));
    await p.getByText("Open", { exact: true }).click();
    assert.equal(await p.locator("h1").innerText(), "ARM Template Builder");
    await p.evaluate(() => {
      go(9);
      state().Subnets = "a 10.0.0.0/24\nb 10.0.0.0/26";
      update();
      if (!files["Input required"]?.includes("Overlap"))
        throw Error("Overlap check");
      go(11);
      state()["USD per hour"] = "0.1";
      update();
      if (!files["Result.txt"].includes("$73.00")) throw Error("Cost");
      go(1);
      cmd = 6;
      commands();
      addStep();
      if (!files["steps.ps1"] || !files["steps.sh"]) throw Error("Steps");
      go(4);
      raw = JSON.stringify({
        resources: [{ name: "example", properties: { password: "literal" } }],
      });
      update();
      if (!result.includes("High")) throw Error("Secret check");
      go(7);
      addNode();
      toggleEdge(0);
      idx = 0;
      toggleEdge(1);
      verifyGraph();
    });
    await p.evaluate(() => {
      starter(0);
      let out = exportsForProject();
      importDialog();
      $("#paste").value = out["template.json"];
      $("#params").value = out["parameters.json"];
      importProject();
      if (!edges()[1].includes(0)) throw Error("Imported dependency");
      if (
        JSON.parse(exportsForProject()["template.json"]).resources.length != 2
      )
        throw Error("Import failed");
      go(10);
      keepRule();
      state().Name = "new";
      state().Priority = "100";
      update();
      if (!files["Input required"]) throw Error("Duplicate NSG priority");
      go(15);
      state().Document = '{"a": 2}';
      update();
      if (!files["document.yaml"].includes("a: 2"))
        throw Error("JSON conversion");
      go(0);
      resetPage();
    });
    await p.evaluate(() => go(7));
    const clickTool = (name) =>
      p
        .locator(".designTools")
        .getByRole("button", { name, exact: true })
        .click();
    await p.locator('[data-type="Linux virtual machine"]').click();
    const vmNode = p.locator('[data-node="1"]');
    const box = await vmNode.boundingBox();
    await p.mouse.move(box.x + 30, box.y + 25);
    await p.mouse.down();
    await p.mouse.move(box.x + 30, box.y + 115, { steps: 5 });
    await p.mouse.up();
    assert((await vmNode.boundingBox()).y > box.y + 60);
    await clickTool("Traffic");
    await p.locator('[data-node="0"]').click();
    await p.getByLabel("Traffic label").fill("HTTPS");
    await p.getByLabel("Monthly estimate").fill("45");
    await p.getByLabel("Planning notes").fill("Web tier");
    await clickTool("Dependency");
    await p.locator('[data-node="0"]').click();
    assert.deepEqual(await p.evaluate(() => edges()), [[1], []]);
    await clickTool("Undo");
    assert.deepEqual(await p.evaluate(() => edges()), [[], []]);
    await clickTool("Redo");
    await clickTool("Auto layout");
    await p.locator(".designTabs").getByText("Plan").click();
    assert.match(await p.locator(".details").innerText(), /45\.00/);
    assert.match(await p.locator(".details").innerText(), /Stage 2/);
    const planEvent = p.waitForEvent("download");
    await p.getByText("Download plan with notes").click();
    const plan = JSON.parse(
      require("node:fs").readFileSync(await (await planEvent).path(), "utf8"),
    );
    assert.equal(plan.estimatedMonthlyUSD, 45);
    assert.equal(plan.inventory[1].notes, "Web tier");
    await p.getByText("Focus", { exact: true }).click();
    await p.keyboard.press("Escape");
    assert(await p.locator("#save").isVisible());
    await p.locator("#save").click();
    await p.getByText("Save item", { exact: true }).click();
    await p.evaluate(() => {
      go(0);
      resetPage();
      go(5);
      openItem(0);
    });
    assert.equal(await p.evaluate(() => items[1].notes), "Web tier");
    assert.equal(await p.evaluate(() => plannedFlows()[0].label), "HTTPS");
    await clickTool("Fit");
    if (process.env.EXAMPLE)
      await p.screenshot({ path: process.env.EXAMPLE + "/designer.png" });
    for (const format of ["SVG", "PNG"]) {
      const event = p.waitForEvent("download", { timeout: 6000 });
      await p.locator(".designHead").getByText(format, { exact: true }).click();
      const file = await event;
      if (process.env.EXAMPLE)
        await file.saveAs(
          process.env.EXAMPLE + "/architecture." + format.toLowerCase(),
        );
      if (format === "SVG") {
        const svg = require("node:fs").readFileSync(await file.path(), "utf8");
        assert.equal(svg.match(/<image /g).length, 2);
        assert(svg.includes("HTTPS") && !svg.includes("Web tier"));
      }
    }
    await p.evaluate(() => {
      go(0);
      resetPage();
    });

    await p.evaluate(() => go(7));
    await p
      .locator('[data-type="Managed disk"]')
      .dragTo(p.locator("#canvas"), { targetPosition: { x: 360, y: 160 } });
    assert.equal(await p.evaluate(() => items[idx].type), "Managed disk");
    for (let width of [390, 1280]) {
      await p.setViewportSize({ width, height: 850 });
      assert.deepEqual(
        await p.evaluate(() =>
          titles.filter((t, i) => {
            go(i);
            return document.documentElement.scrollWidth > innerWidth;
          }),
        ),
        [],
      );
    }
    await p.evaluate(() => go(6));
    if (process.env.EXAMPLE)
      await p.screenshot({ path: process.env.EXAMPLE + "/dashboard.png" });
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
