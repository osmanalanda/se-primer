/**
 * Demo video v2.0 (target 60-90 s): the SAME scene, two players, the model decides differently.
 * Player A: 3 s, no hesitation, risky choice on scene 1  -> support mode on scene 2.
 * Player B: 30 s, switches between options, safe choice  -> normal rules on scene 2.
 * Then the parity check against the Python oracle. performance.now is stubbed so "30 seconds" does not have to be waited for.
 */
const ref = require("../../../tests/parite.json");
let now = 0;

function caption(text) {
  cy.window({ log: false }).then((win) => {
    let el = win.document.getElementById("cap");
    if (!el) {
      el = win.document.createElement("div");
      el.id = "cap";
      el.style.cssText = "position:fixed;left:0;right:0;bottom:0;z-index:99;background:#facc15;color:#111;font:700 15px system-ui;padding:10px 14px;text-align:center";
      win.document.body.appendChild(el);
    }
    el.textContent = text;
  });
}
function open(query = "") { now = 0; cy.visit("/" + query, { onBeforeLoad(win) { win.performance.now = () => now; } }); }
const pick = (key) => cy.get(`[data-testid=${key}]`).click();

describe("SE Primer v2.0 demo", () => {
  it("records two players on the same scene and the parity check", () => {
    // ---- Player A ----
    open();
    caption("Oyuncu A: aceleci. 1. karara 3 saniyede, tereddütsüz cevap veriyor");
    cy.wait(1200);
    pick("level-exp"); pick("role-backend"); pick("goal-job"); pick("start");
    cy.get("[data-cy=p-yok]").should("be.visible");
    cy.wait(1500);
    cy.then(() => { now = 3000; });
    pick("choose-B");
    cy.get("[data-testid=what]").should("be.visible");
    cy.wait(1200);
    pick("next");
    cy.get("[data-cy=p]", { timeout: 15000 }).should("be.visible");
    caption("Model: P(riskli) yüksek → DESTEK MODU: ipucu açıldı, süre baskısı kalktı");
    cy.get("[data-cy=destek]").should("be.visible");
    cy.get("[data-cy=destek-ipucu]").should("be.visible");
    cy.get("[data-testid=timer]").should("not.exist");
    cy.wait(6000);
    pick("choose-A");
    caption("Sonuç ekranında ek 'Derin açıklama' kartı");
    cy.get("[data-cy=derin]").should("be.visible");
    cy.wait(5500);

    // ---- Player B ----
    open();
    caption("Oyuncu B: düşünerek karar veriyor. 30 saniye, seçenekler arasında gidip geliyor");
    cy.wait(1200);
    pick("level-exp"); pick("role-backend"); pick("goal-job"); pick("start");
    cy.then(() => { now = 30000; });
    ["A", "B", "A", "B", "A"].forEach((l) => cy.get(`[data-testid=choose-${l}]`).trigger("pointerenter"));
    cy.wait(1500);
    pick("choose-A");
    cy.wait(1200);
    pick("next");
    cy.get("[data-cy=p]", { timeout: 15000 }).should("be.visible");
    caption("Aynı sahne, aynı seviye: model düşük risk görüyor → süre baskısı sürüyor, ipucu yok");
    cy.get("[data-cy=destek]").should("not.exist");
    cy.get("[data-testid=timer]").should("be.visible");
    cy.wait(6500);

    // ---- Differential test: all 5 reference inputs ----
    ref.ornekler.forEach((o, i) => {
      cy.visit("/parite.html?v=" + o.girdi.join(","));
      cy.get("[data-cy=p]", { timeout: 15000 }).invoke("text").then((t) => {
        const diff = Math.abs(parseFloat(t) - o.p_python);
        caption(`Parite ${i + 1}/5 · tarayıcı ${t} · Python (oracle) ${o.p_python.toFixed(8)} · fark ${diff.toExponential(1)} (< 1e-4)`);
        expect(diff).to.be.lessThan(ref.tolerans);
      });
      cy.wait(4500);
    });

    // ---- Data collection mode: model off, nothing personal ----
    open("?topla=1");
    caption("Veri Toplama Modu: model kapalı, yalnızca davranış sayıları ve rastgele kimlik");
    cy.wait(2500);
    pick("level-new"); pick("role-test"); pick("goal-curious"); pick("start");
    ["A", "B", "A"].forEach((l) => { cy.then(() => { now += 6000; }); pick(`choose-${l}`); pick("next"); });
    cy.get("[data-cy=csv-onizleme]").should("be.visible");
    caption("Oyun sonunda indirilecek dosya: ad, e-posta, cihaz kimliği, konum yok");
    cy.wait(9000);
  });
});
