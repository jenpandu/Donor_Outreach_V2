import type { Campaign } from "../api/types";

interface CampaignPickerProps {
  campaigns: Campaign[];
  value: number;
  onChange: (campaignId: number) => void;
}

function CampaignPicker({ campaigns, value, onChange }: CampaignPickerProps) {
  return (
    <label>
      Campaign{" "}
      <select value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {campaigns.map((campaign) => (
          <option key={campaign.id} value={campaign.id}>
            {campaign.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default CampaignPicker;
