import { render, screen } from "@testing-library/react";
import { ArrowUpRight } from "lucide-react";

import { OverviewCard } from "@/components/OverviewCard";

describe("OverviewCard", () => {
  it("renders title and formatted value", () => {
    render(
      <OverviewCard
        title="Total Expenses"
        value="₹12,500"
        icon={ArrowUpRight}
        gradient="bg-gradient-to-br from-rose-500 to-orange-500"
      />,
    );

    expect(screen.getByText("Total Expenses")).toBeInTheDocument();
    expect(screen.getByText("₹12,500")).toBeInTheDocument();
  });
});
