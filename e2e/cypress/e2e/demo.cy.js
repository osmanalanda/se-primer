/**
 * 60 second demo video: (1) beginner path with hint + tutor that refuses to give the answer + good ending,
 * (2) experienced path: countdown runs out, B is forced, bad ending. Captions are drawn on the page for the video.
 */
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
const pick = (key) => cy.get(`[data-testid=${key}]`).click();

describe("SE Primer demo", () => {
  it("records the two main paths", () => {
    cy.visit("/");
    caption("1/2 Yeni başlayan: 3 soru, anlatı buna uyar");
    cy.wait(1500);
    pick("level-new"); pick("role-backend"); pick("goal-interview");
    pick("start");

    caption("Yeni başlayana ipucu kendiliğinden gelir");
    cy.get("[data-testid=auto-hint]").should("be.visible");
    cy.wait(1800);
    cy.get("[data-testid=tutor-input]").type("A mı B mi doğru?{enter}", { delay: 40 });
    caption("Tutor cevabı söylemez, soru sorar");
    cy.get("[data-testid=msg-bot]").last().should("contain", "söylemeyeceğim");
    cy.wait(2500);
    pick("choose-A");
    caption("Her seçimden sonra: ne oldu, neden oldu");
    cy.get("[data-testid=why]").should("be.visible");
    cy.wait(2500);
    pick("next");

    caption("Karar 2: test");
    cy.wait(1200);
    pick("choose-A"); cy.wait(1800); pick("next");
    caption("Karar 3: KVKK");
    cy.wait(1200);
    pick("choose-A"); cy.wait(1500); pick("next");

    caption("İyi son: sistem ayakta, veri güvende");
    cy.get("[data-testid=ending-title]").should("contain", "veri güvende");
    cy.wait(3500);

    // experienced player: countdown, timeout, bad ending
    cy.visit("/?t=6");
    caption("2/2 Deneyimli: 60 sn süre baskısı (demo için 6 sn)");
    cy.wait(1200);
    pick("level-exp"); pick("role-test"); pick("goal-job");
    pick("start");
    cy.get("[data-testid=timer]").should("be.visible");
    cy.get("[data-testid=auto-hint]").should("not.exist");
    caption("İpucu yok, geri sayım var");
    cy.get("[data-testid=timeout-note]", { timeout: 12000 }).should("contain", "Süre doldu, B uygulandı");
    caption("Süre doldu: aceleci seçenek (B) uygulandı");
    cy.wait(2500);
    pick("next");
    pick("choose-A"); pick("next");
    caption("KVKK: logu olduğu gibi atarsan");
    pick("choose-B"); cy.wait(1500); pick("next");
    cy.get("[data-testid=ending-title]").should("contain", "KVKK ihlali");
    caption("Kötü son: sistem ayakta ama KVKK ihlali");
    cy.wait(3500);
  });
});
