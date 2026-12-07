import { render, screen, within } from "@testing-library/react";
import { MistakeCategoryTrends } from "~/journal/MistakeCategoryTrends";

describe("MistakeCategoryTrends", () => {
  it("lists each mistake category with its count and trend, most frequent first", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 2,
          recentEntryCount: 2,
          olderCorrectionsPerEntry: 1.5,
          recentCorrectionsPerEntry: 1,
          categories: [
            { category: "VERB_TENSE", count: 3, trend: "STEADY" },
            { category: "GENDER", count: 1, trend: "GONE_LATELY" },
          ],
        }}
      />,
    );

    const rows = screen.getAllByRole("listitem");
    expect(within(rows[0]).getByText("Verb tense")).toBeInTheDocument();
    expect(within(rows[0]).getByText("3 times")).toBeInTheDocument();
    expect(within(rows[0]).getByText("steady")).toBeInTheDocument();
    expect(within(rows[1]).getByText("Gender")).toBeInTheDocument();
    expect(within(rows[1]).getByText("1 time")).toBeInTheDocument();
    expect(within(rows[1]).getByText("gone lately")).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Your teacher" })).toHaveTextContent(
      "Verb tense keeps tripping you up.",
    );
  });

  it("sums up corrections per entry and names the categories that dropped off or grew", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 2,
          recentEntryCount: 3,
          olderCorrectionsPerEntry: 2.5,
          recentCorrectionsPerEntry: 1.25,
          categories: [
            { category: "VERB_TENSE", count: 4, trend: "FEWER_LATELY" },
            { category: "GENDER", count: 3, trend: "MORE_LATELY" },
            { category: "ARTICLE", count: 2, trend: "GONE_LATELY" },
            { category: "SPELLING", count: 2, trend: "GONE_LATELY" },
            { category: "PREPOSITION", count: 1, trend: "STEADY" },
          ],
        }}
      />,
    );

    expect(
      screen.getByText(
        "Your older 2 entries average 2.5 corrections each, and your recent 3 entries average 1.3.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Gone lately:").parentElement).toHaveTextContent(
      "Gone lately: Article, Spelling",
    );
    expect(screen.getByText("Fewer lately:").parentElement).toHaveTextContent(
      "Fewer lately: Verb tense",
    );
    expect(screen.getByText("More lately:").parentElement).toHaveTextContent("More lately: Gender");
  });

  it("uses the singular verb for a half of one entry", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 1,
          recentEntryCount: 2,
          olderCorrectionsPerEntry: 2,
          recentCorrectionsPerEntry: 0.5,
          categories: [{ category: "ARTICLE", count: 3, trend: "FEWER_LATELY" }],
        }}
      />,
    );

    expect(
      screen.getByText(
        "Your older 1 entry averages 2.0 corrections each, and your recent 2 entries average 0.5.",
      ),
    ).toBeInTheDocument();
  });

  it("names the most frequent category that is not dropping off as the one tripping you up", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 2,
          recentEntryCount: 2,
          olderCorrectionsPerEntry: 3,
          recentCorrectionsPerEntry: 1,
          categories: [
            { category: "VERB_TENSE", count: 4, trend: "GONE_LATELY" },
            { category: "ARTICLE", count: 3, trend: "FEWER_LATELY" },
            { category: "GENDER", count: 1, trend: "MORE_LATELY" },
          ],
        }}
      />,
    );

    expect(screen.getByRole("complementary", { name: "Your teacher" })).toHaveTextContent(
      "Gender keeps tripping you up.",
    );
  });

  it("has the teacher say nothing when every category is dropping off", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 1,
          recentEntryCount: 1,
          olderCorrectionsPerEntry: 2,
          recentCorrectionsPerEntry: 0,
          categories: [{ category: "VERB_TENSE", count: 2, trend: "GONE_LATELY" }],
        }}
      />,
    );

    expect(screen.queryByRole("complementary", { name: "Your teacher" })).not.toBeInTheDocument();
  });

  it("shows counts with no trend while only one entry is analyzed", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 0,
          recentEntryCount: 1,
          olderCorrectionsPerEntry: null,
          recentCorrectionsPerEntry: 2,
          categories: [{ category: "ARTICLE", count: 2, trend: null }],
        }}
      />,
    );

    expect(screen.getByText("2 times")).toBeInTheDocument();
    expect(screen.queryByText(/lately|steady/)).not.toBeInTheDocument();
    expect(screen.getByText("Trends show up once two entries are analyzed.")).toBeInTheDocument();
  });

  it("says so when no entry has a correction yet", () => {
    render(
      <MistakeCategoryTrends
        categoryTrends={{
          olderEntryCount: 0,
          recentEntryCount: 0,
          olderCorrectionsPerEntry: null,
          recentCorrectionsPerEntry: null,
          categories: [],
        }}
      />,
    );

    expect(
      screen.getByText(
        "No corrections yet. Write an entry and its mistake categories show up here.",
      ),
    ).toBeInTheDocument();
  });
});
