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
