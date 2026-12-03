import { useState } from "react";
import { useCampaigns } from "./api/hooks";
import CampaignPicker from "./components/CampaignPicker";
import InboundForm from "./components/InboundForm";
import MessageDetail from "./components/MessageDetail";
import ReviewQueue from "./components/ReviewQueue";
import "./App.css";

function App() {
  const { data, isLoading, error } = useCampaigns();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<number | null>(null);

  if (isLoading) return <p role="status">Loading…</p>;
  if (error) return <p role="alert">Error: {error.message}</p>;

  const campaigns = data?.items ?? [];
  if (campaigns.length === 0) return <p>No campaigns yet</p>;

  // Until staff pick a campaign, show the first one.
  const campaignId = selectedId ?? campaigns[0].id;

  function changeCampaign(id: number) {
    setSelectedId(id);
    setSelectedMessageId(null); // the selected message belongs to the old campaign
  }

  return (
    <main className="page">
      <header className="page-header">
        <h1>Donor Outreach</h1>
        <CampaignPicker campaigns={campaigns} value={campaignId} onChange={changeCampaign} />
      </header>

      <InboundForm campaignId={campaignId} />

      <div className="review-layout">
        <ReviewQueue
          campaignId={campaignId}
          selectedMessageId={selectedMessageId}
          onSelect={setSelectedMessageId}
        />
        <MessageDetail campaignId={campaignId} messageId={selectedMessageId} />
      </div>
    </main>
  );
}

export default App;
