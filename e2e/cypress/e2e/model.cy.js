/**
 * The model changes the game (K6), the app survives without the model (K8), and data collection mode is clean (K8).
 * performance.now is stubbed so a player can "take 30 seconds" without waiting.
 */
const ref = require("../../../tests/parite.json");
const oracle = (name) => ref.ornekler.find((o) => o.ad.startsWith(name)).p_python;

let now = 0;
/** Visit the app with a controllable clock (performance.now) */
function visit(query = "") {
  now = 0;
  cy.visit("/" + query, { onBeforeLoad(win) { win.performance.now = () => now; } });
}
function begin(level = "exp") {
  cy.get(`[data-testid=level-${level}]`).click();
  cy.get("[data-testid=role-backend]").click();
  cy.get("[data-testid=goal-job]").click();
  cy.get("[data-testid=start]").click();
}
const pValue = () => cy.get("[data-cy=p]", { timeout: 15000 }).invoke("text").then(parseFloat);

describe("K6: the same scene, two players, two behaviours", () => {
  it("player A (3 s, no hesitation, risky) gets support mode on scene 2", () => {
    visit(); begin("exp");
    cy.get("[data-testid=p-yok], [data-cy=p-yok]").should("exist");          // scene 1: no history, model not active
    cy.get("[data-testid=timer]").should("be.visible");                       // v1 rule for experienced players
    cy.then(() => { now = 3000; });
    cy.get("[data-testid=choose-B]").click();                                 // risky
    cy.get("[data-testid=next]").click();

    pValue().then((p) => expect(Math.abs(p - oracle("K6 oyuncu A"))).to.be.lessThan(1e-4));
    cy.get("[data-cy=destek]").should("be.visible");
    cy.get("[data-cy=destek-ipucu]").should("be.visible");                    // hint opened by the model
    cy.get("[data-testid=timer]").should("not.exist");                        // time pressure removed
    cy.get("[data-testid=choose-A]").click();
    cy.get("[data-cy=derin]").should("be.visible");                           // deeper explanation
  });

  it("player B (30 s, 4 switches, safe) stays on the normal rules on the same scene", () => {
    visit(); begin("exp");
    cy.then(() => { now = 30000; });
    ["A", "B", "A", "B", "A"].forEach((l) => cy.get(`[data-testid=choose-${l}]`).trigger("pointerenter"));
    cy.get("[data-testid=choose-A]").click();                                 // safe
    cy.get("[data-testid=next]").click();

    pValue().then((p) => expect(Math.abs(p - oracle("K6 oyuncu B"))).to.be.lessThan(1e-4));
    cy.get("[data-cy=destek]").should("not.exist");
    cy.get("[data-testid=timer]").should("be.visible");                       // still under time pressure
    cy.get("[data-cy=destek-ipucu]").should("not.exist");
    cy.get("[data-testid=choose-A]").click();
    cy.get("[data-cy=derin]").should("not.exist");
  });

  it("the displayed probability is shown on scene 3 as well and the game ends normally", () => {
    visit(); begin("new");
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    pValue().should("be.within", 0, 1);
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    pValue().should("be.within", 0, 1);
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-testid=ending-title]").should("contain", "veri güvende");
  });
});

describe("K8: safe fallback", () => {
  it("without the model file the game still works with the v1 rules", () => {
    cy.intercept("GET", "**/model.onnx", { statusCode: 404, body: "gone" });
    visit(); begin("exp");
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-cy=p-hata]", { timeout: 15000 }).should("be.visible");
    cy.get("[data-testid=timer]").should("be.visible");                       // v1 behaviour kept
    cy.get("[data-cy=destek]").should("not.exist");
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-testid=ending-title]").should("contain", "veri güvende");
  });

  it("a model whose contract does not match the app is refused", () => {
    // Stub the contract with a mutated copy of the real one (works for local and Hugging Face URLs alike)
    const cfg = JSON.parse(JSON.stringify(require("../../../model/config.json")));
    cfg.girdi.ozellikler.reverse();
    cy.intercept("GET", "**/config.json", { statusCode: 200, headers: { "access-control-allow-origin": "*" }, body: cfg });
    visit(); begin("new");
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-cy=p-hata]", { timeout: 15000 }).should("be.visible");
  });
});

describe("K8: data collection mode", () => {
  it("model is off, CSV has only behaviour counts and a random id, and downloads", () => {
    visit("?topla=1");
    cy.get("[data-cy=topla]").should("be.visible");
    begin("new");
    cy.get("[data-cy=topla]").should("exist");                                // scene 1
    ["A", "B", "A"].forEach((l, i) => {
      cy.get("[data-cy=destek]").should("not.exist");
      cy.get("[data-cy=p]").should("not.exist");                              // model never runs while collecting
      cy.get("[data-testid=tutor-input]").type("sema degisti mi?{enter}");    // text must NOT be stored, only the count
      cy.then(() => { now += 5000; });
      cy.get(`[data-testid=choose-${l}]`).click(); cy.get("[data-testid=next]").click();
    });
    cy.get("[data-cy=toplama-paneli]").should("be.visible");
    cy.get("[data-cy=csv-onizleme]").invoke("text").then((csv) => {
      const lines = csv.trim().split("\n");
      expect(lines[0]).to.equal("oturum_id,kaynak,sahne_no,seviye,karar_suresi_sn,secim_degistirme,ipucu_sayisi,tutor_mesaj_sayisi,riskli,zaman_asimi");
      expect(lines).to.have.length(4);
      const rows = lines.slice(1).map((l) => l.split(","));
      const id = rows[0][0];
      expect(id).to.match(/^g[0-9a-f]{12}$/);
      rows.forEach((r, i) => {
        expect(r).to.have.length(10);
        expect(r[0]).to.equal(id);
        expect(r[1]).to.equal("gercek");
        expect(r[2]).to.equal(String(i + 1));
        expect(r[4]).to.equal("5.0");
        expect(r[7]).to.equal("1");                                           // one tutor message per scene
      });
      expect(rows.map((r) => r[8])).to.deep.equal(["0", "1", "0"]);
      expect(csv).not.to.contain("sema degisti");                             // the typed text is never in the file
      cy.get("[data-cy=indir]").click();
      cy.readFile(`${Cypress.config("downloadsFolder")}/oturum-${id}.csv`, { timeout: 10000 }).should("equal", csv);
    });
  });
});
