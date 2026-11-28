import AdventureHero from "../features/dashboard/AdventureHero";
import CollectionSummary from "../features/dashboard/CollectionSummary";
import ExplorationGoals from "../features/dashboard/ExplorationGoals";
import ExplorePreview from "../features/dashboard/ExplorePreview";
import RecentDiscoveries from "../features/dashboard/RecentDiscoveries";
import ReelPassWallet from "../features/dashboard/ReelPassWallet";
import TrainerCard from "../features/dashboard/TrainerCard";
import "../features/dashboard/dashboard.css";
import { useGame } from "../hooks/useGame";

export default function Dashboard() {
  const { game, isDemo } = useGame();

  return (
    <div className="dashboard">
      <div className="dashboard__hero">
        <AdventureHero game={game} />
      </div>
      <div className="dashboard__side">
        <ReelPassWallet reelPasses={game.reelPasses} isDemo={isDemo} />
        <TrainerCard game={game} />
      </div>
      <div className="dashboard__discoveries">
        <RecentDiscoveries collection={game.collection} />
      </div>
      <div className="dashboard__dex">
        <CollectionSummary collection={game.collection} />
      </div>
      <div className="dashboard__explore">
        <ExplorePreview />
      </div>
      <div className="dashboard__goals">
        <ExplorationGoals game={game} />
      </div>
    </div>
  );
}
