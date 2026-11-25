import { useState } from "react";
import { useCampaigns } from "./api/hooks";
import InboundForm from "./components/InboundForm";
import ReviewQueue from "./components/ReviewQueue";
import "./App.css";

function App() {
  const { data, isLoading, error } = useCampaigns();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (isLoading) return <p role="status">Loading…</p>;
  if (error) return <p role="alert">Error: {error.message}</p>;

  const campaigns = data?.items ?? [];
  if (campaigns.length === 0) return <p>No campaigns yet</p>;

  // Until staff pick a campaign, show the first one.
  const campaignId = selectedId ?? campaigns[0].id;

  return (
    <main className="page">
      <header className="page-header">
        <h1>Donor Outreach</h1>
        <label>
          Campaign{" "}
          <select value={campaignId} onChange={(e) => setSelectedId(Number(e.target.value))}>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      <InboundForm campaignId={campaignId} />
      <ReviewQueue campaignId={campaignId} />
    </main>
  );
}

export default App;
