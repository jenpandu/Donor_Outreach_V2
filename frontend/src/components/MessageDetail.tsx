import { useReviewQueue } from "../api/hooks";
import { languageName } from "../language";
import MessageTags from "./MessageTags";

interface MessageDetailProps {
  campaignId: number;
  messageId: number | null;
}

function MessageDetail({ campaignId, messageId }: MessageDetailProps) {
  // Same query as ReviewQueue, so React Query serves it from the cache.
  const { data } = useReviewQueue(campaignId);
  const message = data?.items.find((m) => m.id === messageId);

  if (messageId === null) {
    return (
      <section className="detail notice" aria-label="Message details">
        <p>Select a message in the queue to see the full draft reply.</p>
      </section>
    );
  }

  if (!message) {
    // Approved, rejected or removed since it was selected.
    return (
      <section className="detail notice" aria-label="Message details">
        <p>This message is no longer in the review queue.</p>
      </section>
    );
  }

  const isForeign = message.original_language !== message.target_language;

  return (
    <section className="detail" aria-labelledby="detail-heading">
      <div className="queue-item-header">
        <h2 id="detail-heading">{message.donor_name}</h2>
        <time dateTime={message.created_at}>{new Date(message.created_at).toLocaleString()}</time>
      </div>

      <MessageTags message={message} />

      <h3>Original ({languageName(message.original_language)})</h3>
      <p className="detail-text" lang={message.original_language}>
        {message.original_text}
      </p>

      {isForeign && (
        <>
          <h3>Translation ({languageName(message.target_language)})</h3>
          {message.translated_text !== null ? (
            <p className="detail-text">{message.translated_text}</p>
          ) : (
            <p className="detail-text missing">The message couldn't be translated.</p>
          )}
        </>
      )}

      <h3>Draft reply</h3>
      {message.draft_reply ? (
        <p className="detail-text draft" lang={message.original_language}>
          {message.draft_reply}
        </p>
      ) : (
        <p className="detail-text missing">No reply was drafted for this message.</p>
      )}
    </section>
  );
}

export default MessageDetail;
