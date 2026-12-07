import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { categoryLabels } from "~/journal/categoryLabels";
import { entriesLabel } from "~/journal/countLabels";
import type { CategoryTrendDirection, CategoryTrends } from "~/journal/operations";
import { TeacherReaction } from "~/journal/TeacherReaction";
import { palette } from "~/palette";

const trendLabels: Record<CategoryTrendDirection, string> = {
  FEWER_LATELY: "fewer lately",
  MORE_LATELY: "more lately",
  STEADY: "steady",
  GONE_LATELY: "gone lately",
};

const trendColors: Record<CategoryTrendDirection, string> = {
  FEWER_LATELY: palette.fix,
  MORE_LATELY: palette.error,
  STEADY: palette.ink,
  GONE_LATELY: palette.fix,
};

const improvementSummaryTrends: { trend: CategoryTrendDirection; label: string }[] = [
  { trend: "GONE_LATELY", label: "Gone lately" },
  { trend: "FEWER_LATELY", label: "Fewer lately" },
  { trend: "MORE_LATELY", label: "More lately" },
];

const improvingTrends: CategoryTrendDirection[] = ["GONE_LATELY", "FEWER_LATELY"];

function timesLabel(count: number) {
  return count === 1 ? "1 time" : `${count} times`;
}

function averagesLabel(entryCount: number) {
  return entryCount === 1 ? "averages" : "average";
}

function comparisonNote(categoryTrends: CategoryTrends) {
  const { olderCorrectionsPerEntry, recentCorrectionsPerEntry } = categoryTrends;
  if (olderCorrectionsPerEntry === null || recentCorrectionsPerEntry === null) {
    return "Trends show up once two entries are analyzed.";
  }
  const { olderEntryCount, recentEntryCount } = categoryTrends;
  return `Your older ${entriesLabel(olderEntryCount)} ${averagesLabel(olderEntryCount)} ${olderCorrectionsPerEntry.toFixed(1)} corrections each, and your recent ${entriesLabel(recentEntryCount)} ${averagesLabel(recentEntryCount)} ${recentCorrectionsPerEntry.toFixed(1)}.`;
}

function categoryLabelsWithTrend(categoryTrends: CategoryTrends, trend: CategoryTrendDirection) {
  return categoryTrends.categories
    .filter((categoryTrend) => categoryTrend.trend === trend)
    .map((categoryTrend) => categoryLabels[categoryTrend.category]);
}

function mostFrequentNotDroppingOff(categoryTrends: CategoryTrends) {
  return categoryTrends.categories.find(
    (categoryTrend) => !categoryTrend.trend || !improvingTrends.includes(categoryTrend.trend),
  );
}

export function MistakeCategoryTrends({ categoryTrends }: { categoryTrends: CategoryTrends }) {
  if (categoryTrends.categories.length === 0) {
    return (
      <Typography>
        No corrections yet. Write an entry and its mistake categories show up here.
      </Typography>
    );
  }

  const notDroppingOff = mostFrequentNotDroppingOff(categoryTrends);

  return (
    <Stack spacing={3}>
      {notDroppingOff && (
        <TeacherReaction
          reaction={`${categoryLabels[notDroppingOff.category]} keeps tripping you up.`}
        />
      )}
      <Stack spacing={1}>
        <Typography>{comparisonNote(categoryTrends)}</Typography>
        {improvementSummaryTrends.map(({ trend, label }) => {
          const labelsWithTrend = categoryLabelsWithTrend(categoryTrends, trend);
          return (
            labelsWithTrend.length > 0 && (
              <Typography key={trend}>
                <span style={{ color: trendColors[trend] }}>{label}:</span>{" "}
                {labelsWithTrend.join(", ")}
              </Typography>
            )
          );
        })}
      </Stack>
      <Stack component="ul" spacing={2} sx={{ listStyle: "none", padding: 0, margin: 0 }}>
        {categoryTrends.categories.map((categoryTrend) => (
          <Paper
            component="li"
            key={categoryTrend.category}
            sx={{ padding: 2, display: "flex", justifyContent: "space-between", gap: 2 }}
          >
            <Typography variant="overline" component="span">
              {categoryLabels[categoryTrend.category]}
            </Typography>
            <Stack direction="row" spacing={2}>
              <Typography component="span">{timesLabel(categoryTrend.count)}</Typography>
              {categoryTrend.trend && (
                <Typography component="span" sx={{ color: trendColors[categoryTrend.trend] }}>
                  {trendLabels[categoryTrend.trend]}
                </Typography>
              )}
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}
