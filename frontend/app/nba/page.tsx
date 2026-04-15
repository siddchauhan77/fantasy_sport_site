import RankingBoard from "@/components/RankingBoard";

export const metadata = {
  title: "NBA Rankings — FantasyEdge",
  description: "Tier-based NBA fantasy rankings with customizable scoring",
};

export default async function NBAPage({
  searchParams,
}: {
  searchParams: Promise<{ position?: string }>;
}) {
  const params = await searchParams;
  const initialPosition = params.position ?? "PG";
  return <RankingBoard sport="nba" initialPosition={initialPosition} />;
}
