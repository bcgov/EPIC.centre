import { ThemeProvider } from "@mui/material";
import { useState } from "react";
import { theme } from "@/styles/theme";
import { CentreTab, CentreTabs } from "./CentreTab";

const LABELS = ["New Access Requests", "All Users", "Access Log"];

const Tabs = () => {
  const [value, setValue] = useState(0);
  return (
    <ThemeProvider theme={theme}>
      <CentreTabs value={value} onChange={(_event, next) => setValue(next)}>
        {LABELS.map((label) => (
          <CentreTab key={label} label={label} />
        ))}
      </CentreTabs>
    </ThemeProvider>
  );
};

// A wrapped label has a line box per line, each at its own height
const lineCount = (element: HTMLElement) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
};

const widths = () =>
  cy.get('[role="tab"]').then(($tabs) => $tabs.toArray().map((tab) => tab.getBoundingClientRect().width));

describe("CentreTabs", () => {
  it("keeps each label on one line, at the same width selected or not", () => {
    cy.mount(<Tabs />);
    // Widths change once the theme's font has loaded, so measure after that
    cy.get('[role="tab"]').should("be.visible");
    cy.document().then((doc) => doc.fonts.ready);

    cy.get('[role="tab"]').each(($tab) => {
      expect(lineCount($tab[0]), $tab.text()).to.equal(1);
    });
    widths().then((before) => {
      cy.contains('[role="tab"]', "Access Log").click().should("have.attr", "aria-selected", "true");
      cy.get('[role="tab"]').each(($tab) => {
        expect(lineCount($tab[0]), $tab.text()).to.equal(1);
      });
      widths().should("deep.equal", before);
    });
  });
});
