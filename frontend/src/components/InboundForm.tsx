import { useRef, useState } from "react";
import { useSubmitInbound } from "../api/hooks";

function InboundForm({ campaignId }: { campaignId: number }) {
  const [donorName, setDonorName] = useState("");
  const [text, setText] = useState("");
  const { mutate, data, error, isPending } = useSubmitInbound(campaignId);

  // isPending only updates on the next render, so a fast double-click could save twice.
  const isSubmitting = useRef(false);

  function submit() {
    if (isSubmitting.current) return;
    isSubmitting.current = true;

    mutate(
      // Trimmed so that a blank-looking value fails the backend's min-length check.
      { donor_name: donorName.trim(), original_text: text.trim() },
      {
        onSuccess: () => {
          setDonorName("");
          setText("");
        },
        onSettled: () => {
          isSubmitting.current = false;
        },
      },
    );
  }

  return (
    <section aria-labelledby="inbound-heading">
      <h2 id="inbound-heading">Log a donor reply</h2>
      <form
        className="inbound-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset disabled={isPending}>
          <label htmlFor="donor-name">Donor name</label>
          <input
            id="donor-name"
            value={donorName}
            onChange={(e) => setDonorName(e.target.value)}
            maxLength={100}
            required
          />

          <label htmlFor="donor-message">Message, in the donor's own language</label>
          <textarea
            id="donor-message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            required
          />

          <button type="submit">{isPending ? "Saving…" : "Save reply"}</button>
        </fieldset>
      </form>

      <div role="status">
        {isPending && <p>Translating and drafting a reply. This can take several seconds.</p>}
        {data?.campaign_id === campaignId && (
          <p>
            {data.draft_reply
              ? `Saved. ${data.donor_name}'s message is in the review queue.`
              : `Saved, but no reply was drafted for ${data.donor_name}'s message. You can write one by hand.`}
          </p>
        )}
      </div>
      {error && (
        <p className="error" role="alert">
          Couldn't save the reply: {error.message}
        </p>
      )}
    </section>
  );
}

export default InboundForm;
