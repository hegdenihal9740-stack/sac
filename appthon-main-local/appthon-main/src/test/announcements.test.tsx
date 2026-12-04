import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnnouncementList } from "@/components/site/Announcements";
import { announcementsQuery } from "@/lib/public-data";

describe("AnnouncementList", () => {
  it("keeps the page usable and reports a malformed API response", () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    queryClient.setQueryData(announcementsQuery.queryKey, { error: "Unexpected HTML response" });

    render(
      <QueryClientProvider client={queryClient}>
        <AnnouncementList />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Appthon API did not return valid announcement data");
  });
});
