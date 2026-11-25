export interface Campaign {
  id: number;
  name: string;
  goal_amt: number;
  description: string;
  def_lang: string;
  created_at: string;
}

export type Intent = "pledge" | "question" | "unsubscribe" | "complaint" | "thanks";
export type Sentiment = "positive" | "negative" | "neutral" | "mixed";

export interface Message{
    id: number;
    campaign_id: number;
    direction: "outbound" | "inbound";
    donor_name: string;
    original_text: string;
    original_language: string;
    translated_text: string | null;
    target_language: string;
    intent: Intent | null;
    sentiment: Sentiment | null;
    draft_reply: string | null;
    status: "pending_review" | "approved" | "rejected" | null;
    created_at: string;
}

export interface ListEnvelope<T> {
  count: number;
  items: T[];
}

export interface ApproveResult{

    inbound: Message;
    reply: Message;
    memory_saved: boolean;
}

export interface InboundMessageCreate{
    
    donor_name: string;
    original_text: string; 

}
   
export interface ApproveRequest {
  reply_text?: string;
}

