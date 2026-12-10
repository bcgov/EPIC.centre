import { useLockPageScroll } from "./useLockPageScroll";

const Page = ({ active }: { active: boolean }) => {
  useLockPageScroll(active);
  return <p>page</p>;
};

const pageOverflow = () => cy.document().its("documentElement.style.overflow");

describe("useLockPageScroll (MAP-119)", () => {
  afterEach(() => {
    cy.document().then((doc) => {
      doc.documentElement.style.overflow = "";
    });
  });

  it("stops the page scrolling while active, and lets it go after", () => {
    cy.mount(<Page active />).then(({ rerender }) => {
      pageOverflow().should("eq", "hidden");
      rerender(<Page active={false} />);
    });
    pageOverflow().should("eq", "");
  });

  it("puts back the overflow the page already had", () => {
    cy.document().then((doc) => {
      doc.documentElement.style.overflow = "scroll";
    });
    cy.mount(<Page active />).then(({ rerender }) => {
      pageOverflow().should("eq", "hidden");
      rerender(<Page active={false} />);
    });
    pageOverflow().should("eq", "scroll");
  });

  it("starts the page at the top", () => {
    cy.window().then((win) => cy.spy(win, "scrollTo").as("scrollTo"));
    cy.mount(<Page active />);
    cy.get("@scrollTo").should("have.been.calledWith", 0, 0);
  });

  it("leaves other pages alone", () => {
    cy.mount(<Page active={false} />);
    pageOverflow().should("eq", "");
  });
});
