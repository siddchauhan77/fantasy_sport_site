import RankingBoard from "@/components/RankingBoard";

export const metadata = {
  title: "MLB Rankings — FantasyEdge",
  description: "Tier-based MLB fantasy rankings with customizable scoring",
};

export default async function MLBPage({
  searchParams,
}: {
  searchParams: Promise<{ position?: string }>;
}) {
  const params = await searchParams;
  const initialPosition = params.position ?? "SP";
  return <RankingBoard sport="mlb" initialPosition={initialPosition} />;
}
