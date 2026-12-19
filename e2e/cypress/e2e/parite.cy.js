/**
 * Differential test (spec K7): two different systems must give the same answer within the tolerance.
 *   Oracle : Python + onnxruntime (tests/parite.py -> tests/parite.json)
 *   System : the app's browser runtime (onnxruntime-web, the same model.onnx)
 */
const ref = require("../../../tests/parite.json");

const observed = [];

describe("K7 parity: browser vs Python oracle", () => {
  after(() => {
    // evidence file: what the browser actually returned and how far it was from the oracle
    cy.writeFile("tests/parite_sonuc.json", { tolerans: ref.tolerans, en_buyuk_fark: Math.max(...observed.map((o) => o.fark)), olcumler: observed });
  });

  it("reference file is complete", () => {
    expect(ref.ornekler).to.have.length(5);
    expect(ref.tolerans).to.equal(1e-4);
  });

  ref.ornekler.forEach((o, i) => {
    it(`input ${i + 1} (${o.ad}): |p_browser - p_python| < ${ref.tolerans}`, () => {
      cy.visit("/parite.html?v=" + o.girdi.join(","));
      cy.get("[data-cy=p]", { timeout: 15000 }).invoke("text").then((text) => {
        const p = parseFloat(text);
        const diff = Math.abs(p - o.p_python);
        cy.log(`browser ${p} · python ${o.p_python} · diff ${diff.toExponential(2)}`);
        observed.push({ ad: o.ad, p_tarayici: p, p_python: o.p_python, fark: diff });
        expect(diff, "difference").to.be.lessThan(ref.tolerans);
      });
    });
  });

  it("the reference file belongs to the model that the app serves", () => {
    cy.request("/model/config.json").its("body.model_sha256").should("equal", ref.model_sha256);
  });
});
