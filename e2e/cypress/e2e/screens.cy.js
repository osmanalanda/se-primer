// Captures the three reference-app screens into screens/ (README images). Not the Stitch designs.
describe("screens", () => {
  it("captures giris, sahne, son", () => {
    cy.visit("/");
    cy.get("[data-testid=level-new]").click(); cy.get("[data-testid=role-backend]").click(); cy.get("[data-testid=goal-job]").click();
    cy.screenshot("1-giris", { capture: "viewport", overwrite: true });
    cy.get("[data-testid=start]").click();
    cy.get("[data-testid=tutor-input]").type("A mı B mi doğru?{enter}");
    cy.screenshot("2-sahne", { capture: "viewport", overwrite: true });
    cy.get("[data-testid=choose-A]").click();
    cy.screenshot("3-sonuc", { capture: "viewport", overwrite: true });
    cy.get("[data-testid=next]").click(); cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.get("[data-testid=choose-A]").click(); cy.get("[data-testid=next]").click();
    cy.screenshot("4-son", { capture: "viewport", overwrite: true });
  });
});
