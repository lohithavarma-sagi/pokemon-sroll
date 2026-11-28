import RecentDiscoveries from "../features/dashboard/RecentDiscoveries";
import WorldStage from "../features/dashboard/WorldStage";
import "../features/dashboard/dashboard.css";
import { useGame } from "../hooks/useGame";

export default function Dashboard() {
  const { game } = useGame();

  return (
    <div className="hq">
      <WorldStage game={game} />
      <RecentDiscoveries collection={game.collection} />
    </div>
  );
}
